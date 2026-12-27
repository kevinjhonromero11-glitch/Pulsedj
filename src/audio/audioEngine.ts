import { CrossfadeCurve, CuePad, DeckId, DeckRuntime } from '../types/soundboard';
import { getAudioBlob } from '../storage/indexedDb';
import { renderSynthBuffer } from './synthPresets';

interface DeckNodes {
  source: AudioBufferSourceNode | null;
  buffer: AudioBuffer | null;
  trackGain: GainNode;
  crossfadeGain: GainNode;
  analyser: AnalyserNode;
  startedAtCtxTime: number;
  pausedOffset: number;
  isPlaying: boolean;
  isPaused: boolean;
  isFadingOut: boolean;
  padId: string | null;
  bankId: string | null;
  label: string;
  bgColor: string;
  sourceType: 'synth' | 'file' | null;
  loop: boolean;
  volume: number;
  fadeTimer: number | null;
}

type StateListener = (state: { A: DeckRuntime; B: DeckRuntime }) => void;

class DJAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterAnalyser: AnalyserNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private decks: Record<DeckId, DeckNodes> | null = null;
  private bufferCache = new Map<string, AudioBuffer>();
  private listeners = new Set<StateListener>();
  private masterVolume = 0.85;
  private crossfadeValue = -1; // -1 = full Deck A, 0 = center, +1 = full Deck B
  private crossfadeCurve: CrossfadeCurve = 'equal-power';
  private crossfadeAnimFrame: number | null = null;
  private nextAlternateDeck: DeckId = 'A';

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -2;
      this.limiter.knee.value = 12;
      this.limiter.ratio.value = 12;
      this.limiter.attack.value = 0.003;
      this.limiter.release.value = 0.12;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume;

      this.masterAnalyser = this.ctx.createAnalyser();
      this.masterAnalyser.fftSize = 2048;
      this.masterAnalyser.smoothingTimeConstant = 0.78;

      this.limiter.connect(this.masterGain);
      this.masterGain.connect(this.masterAnalyser);
      this.masterAnalyser.connect(this.ctx.destination);

      this.decks = {
        A: this.createDeckNodes('A'),
        B: this.createDeckNodes('B'),
      };

      this.applyCrossfadeGains();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private createDeckNodes(_id: DeckId): DeckNodes {
    const ctx = this.ctx!;
    const trackGain = ctx.createGain();
    trackGain.gain.value = 1;

    const crossfadeGain = ctx.createGain();
    crossfadeGain.gain.value = 1;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.74;

    trackGain.connect(crossfadeGain);
    crossfadeGain.connect(analyser);
    analyser.connect(this.limiter!);

    return {
      source: null,
      buffer: null,
      trackGain,
      crossfadeGain,
      analyser,
      startedAtCtxTime: 0,
      pausedOffset: 0,
      isPlaying: false,
      isPaused: false,
      isFadingOut: false,
      padId: null,
      bankId: null,
      label: 'Empty Deck',
      bgColor: '#27272E',
      sourceType: null,
      loop: false,
      volume: 1,
      fadeTimer: null,
    };
  }

  public subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.getDeckSnapshots());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    const snap = this.getDeckSnapshots();
    this.listeners.forEach((l) => l(snap));
  }

  public getDeckSnapshots(): { A: DeckRuntime; B: DeckRuntime } {
    return {
      A: this.buildRuntime('A'),
      B: this.buildRuntime('B'),
    };
  }

  private buildRuntime(deckId: DeckId): DeckRuntime {
    const d = this.decks?.[deckId];
    if (!d) {
      return {
        deckId,
        padId: null,
        bankId: null,
        label: 'Standby',
        bgColor: '#27272E',
        sourceType: null,
        isPlaying: false,
        isPaused: false,
        isFadingOut: false,
        currentTime: 0,
        duration: 0,
        loop: false,
        volume: 1,
      };
    }

    const duration = d.buffer?.duration ?? 0;
    let currentTime = d.pausedOffset;
    if (d.isPlaying && !d.isPaused && this.ctx) {
      const elapsed = Math.max(0, this.ctx.currentTime - d.startedAtCtxTime);
      currentTime = d.loop && duration > 0 ? elapsed % duration : Math.min(elapsed, duration);
    }

    return {
      deckId,
      padId: d.padId,
      bankId: d.bankId,
      label: d.label,
      bgColor: d.bgColor,
      sourceType: d.sourceType,
      isPlaying: d.isPlaying,
      isPaused: d.isPaused,
      isFadingOut: d.isFadingOut,
      currentTime,
      duration,
      loop: d.loop,
      volume: d.volume,
    };
  }

  public setMasterVolume(vol: number) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.02);
    }
  }

  public getCrossfadeValue(): number {
    return this.crossfadeValue;
  }

  public setCrossfade(value: number, curve?: CrossfadeCurve) {
    this.crossfadeValue = Math.max(-1, Math.min(1, value));
    if (curve) this.crossfadeCurve = curve;
    this.applyCrossfadeGains();
  }

  public setCrossfadeCurve(curve: CrossfadeCurve) {
    this.crossfadeCurve = curve;
    this.applyCrossfadeGains();
  }

  private applyCrossfadeGains() {
    if (!this.decks || !this.ctx) return;
    // norm: 0 = full A, 1 = full B
    const norm = (this.crossfadeValue + 1) / 2;
    let gainA = 1;
    let gainB = 1;

    if (this.crossfadeCurve === 'equal-power') {
      gainA = Math.cos(norm * Math.PI * 0.5);
      gainB = Math.sin(norm * Math.PI * 0.5);
    } else if (this.crossfadeCurve === 'linear') {
      gainA = 1 - norm;
      gainB = norm;
    } else {
      // Smooth S-curve
      const s = norm * norm * (3 - 2 * norm);
      gainA = Math.cos(s * Math.PI * 0.5);
      gainB = Math.sin(s * Math.PI * 0.5);
    }

    const now = this.ctx.currentTime;
    this.decks.A.crossfadeGain.gain.setTargetAtTime(gainA, now, 0.015);
    this.decks.B.crossfadeGain.gain.setTargetAtTime(gainB, now, 0.015);
  }

  public animateCrossfadeTo(target: number, durationSec: number, onTick?: (val: number) => void) {
    if (this.crossfadeAnimFrame !== null) {
      cancelAnimationFrame(this.crossfadeAnimFrame);
      this.crossfadeAnimFrame = null;
    }

    const startVal = this.crossfadeValue;
    const clampedTarget = Math.max(-1, Math.min(1, target));
    const ms = Math.max(40, durationSec * 1000);
    const startTs = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTs) / ms);
      const eased = 0.5 - 0.5 * Math.cos(progress * Math.PI);
      const current = startVal + (clampedTarget - startVal) * eased;
      this.setCrossfade(current);
      if (onTick) onTick(current);
      if (progress < 1) {
        this.crossfadeAnimFrame = requestAnimationFrame(step);
      } else {
        this.crossfadeAnimFrame = null;
      }
    };

    this.crossfadeAnimFrame = requestAnimationFrame(step);
  }

  private async resolveBuffer(pad: CuePad): Promise<AudioBuffer> {
    this.ensureContext();
    const cacheKey =
      pad.sourceType === 'file' && pad.audioBlobKey
        ? `file:${pad.audioBlobKey}`
        : `synth:${pad.synthPresetId ?? 'happy_upbeat'}:${pad.id}`;

    const cached = this.bufferCache.get(cacheKey);
    if (cached) return cached;

    if (pad.sourceType === 'file' && pad.audioBlobKey) {
      const blob = await getAudioBlob(pad.audioBlobKey);
      if (blob) {
        const arr = await blob.arrayBuffer();
        const decoded = await this.ctx!.decodeAudioData(arr.slice(0));
        this.bufferCache.set(cacheKey, decoded);
        return decoded;
      }
    }

    const rendered = await renderSynthBuffer(pad.synthPresetId ?? 'happy_upbeat', pad.id);
    this.bufferCache.set(cacheKey, rendered);
    return rendered;
  }

  public invalidateBlobCache(blobKey: string) {
    this.bufferCache.delete(`file:${blobKey}`);
  }

  public async decodeDuration(file: File): Promise<number> {
    this.ensureContext();
    const arr = await file.arrayBuffer();
    const decoded = await this.ctx!.decodeAudioData(arr.slice(0));
    return decoded.duration;
  }

  public async triggerPad(
    pad: CuePad,
    bankId: string,
    options: {
      alternateMode: boolean;
      fadeInSec: number;
      fadeOutSec: number;
      onCrossfadeUpdate?: (val: number) => void;
    }
  ): Promise<{ deckId: DeckId; duration: number }> {
    this.ensureContext();
    const buffer = await this.resolveBuffer(pad);

    // If the same pad is already actively playing and not fading out, toggle stop with fade
    for (const id of ['A', 'B'] as DeckId[]) {
      const existing = this.decks![id];
      if (existing.padId === pad.id && existing.isPlaying && !existing.isFadingOut) {
        this.stopDeck(id, options.fadeOutSec);
        return { deckId: id, duration: buffer.duration };
      }
    }

    let targetDeck: DeckId = 'A';
    let otherDeck: DeckId = 'B';

    if (options.alternateMode) {
      const aBusy = this.decks!.A.isPlaying && !this.decks!.A.isFadingOut;
      const bBusy = this.decks!.B.isPlaying && !this.decks!.B.isFadingOut;
      if (aBusy && !bBusy) {
        targetDeck = 'B';
      } else if (bBusy && !aBusy) {
        targetDeck = 'A';
      } else {
        targetDeck = this.nextAlternateDeck;
      }
      otherDeck = targetDeck === 'A' ? 'B' : 'A';
      this.nextAlternateDeck = otherDeck;

      if (this.decks![otherDeck].isPlaying) {
        this.stopDeck(otherDeck, options.fadeOutSec);
      }
      this.animateCrossfadeTo(targetDeck === 'A' ? -1 : 1, Math.max(0.25, options.fadeInSec), options.onCrossfadeUpdate);
    } else {
      targetDeck = 'A';
      if (this.decks!.A.isPlaying) {
        this.stopDeck('A', Math.min(0.25, options.fadeOutSec));
      }
      if (this.crossfadeValue > -0.95) {
        this.animateCrossfadeTo(-1, 0.25, options.onCrossfadeUpdate);
      }
    }

    this.startOnDeck(targetDeck, pad, bankId, buffer, 0, options.fadeInSec);
    return { deckId: targetDeck, duration: buffer.duration };
  }

  private startOnDeck(
    deckId: DeckId,
    pad: CuePad,
    bankId: string,
    buffer: AudioBuffer,
    offsetSec: number,
    fadeInSec: number
  ) {
    const ctx = this.ctx!;
    const d = this.decks![deckId];

    if (d.fadeTimer !== null) {
      window.clearTimeout(d.fadeTimer);
      d.fadeTimer = null;
    }

    if (d.source) {
      try {
        d.source.onended = null;
        d.source.stop();
        d.source.disconnect();
      } catch {
        // ignore already stopped
      }
      d.source = null;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = pad.loop;
    src.connect(d.trackGain);

    const now = ctx.currentTime;
    const targetGain = Math.max(0, Math.min(1.2, pad.volume));
    d.trackGain.gain.cancelScheduledValues(now);
    if (fadeInSec > 0.02 && offsetSec === 0) {
      d.trackGain.gain.setValueAtTime(0.0001, now);
      d.trackGain.gain.linearRampToValueAtTime(targetGain, now + fadeInSec);
    } else {
      d.trackGain.gain.setValueAtTime(targetGain, now);
    }

    d.source = src;
    d.buffer = buffer;
    d.startedAtCtxTime = now - offsetSec;
    d.pausedOffset = offsetSec;
    d.isPlaying = true;
    d.isPaused = false;
    d.isFadingOut = false;
    d.padId = pad.id;
    d.bankId = bankId;
    d.label = pad.label;
    d.bgColor = pad.bgColor;
    d.sourceType = pad.sourceType;
    d.loop = pad.loop;
    d.volume = pad.volume;

    src.onended = () => {
      if (d.source === src && !d.isPaused) {
        d.source = null;
        d.isPlaying = false;
        d.isFadingOut = false;
        d.pausedOffset = 0;
        this.emit();
      }
    };

    src.start(now, Math.max(0, Math.min(offsetSec, Math.max(0, buffer.duration - 0.01))));
    this.emit();
  }

  public stopDeck(deckId: DeckId, fadeOutSec = 0) {
    if (!this.decks || !this.ctx) return;
    const d = this.decks[deckId];
    if (!d.isPlaying && !d.isPaused) return;

    if (d.fadeTimer !== null) {
      window.clearTimeout(d.fadeTimer);
      d.fadeTimer = null;
    }

    const src = d.source;
    if (!src) {
      d.isPlaying = false;
      d.isPaused = false;
      d.isFadingOut = false;
      d.pausedOffset = 0;
      this.emit();
      return;
    }

    if (fadeOutSec > 0.04 && !d.isPaused) {
      const now = this.ctx.currentTime;
      d.isFadingOut = true;
      d.trackGain.gain.cancelScheduledValues(now);
      d.trackGain.gain.setValueAtTime(Math.max(0.0001, d.trackGain.gain.value), now);
      d.trackGain.gain.linearRampToValueAtTime(0.0001, now + fadeOutSec);
      this.emit();

      d.fadeTimer = window.setTimeout(() => {
        if (d.source === src) {
          try {
            src.onended = null;
            src.stop();
            src.disconnect();
          } catch {
            // ignore
          }
          d.source = null;
          d.isPlaying = false;
          d.isPaused = false;
          d.isFadingOut = false;
          d.pausedOffset = 0;
          d.fadeTimer = null;
          this.emit();
        }
      }, fadeOutSec * 1000 + 30);
    } else {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // ignore
      }
      d.source = null;
      d.isPlaying = false;
      d.isPaused = false;
      d.isFadingOut = false;
      d.pausedOffset = 0;
      this.emit();
    }
  }

  public stopAll(fadeOutSec = 0) {
    this.stopDeck('A', fadeOutSec);
    this.stopDeck('B', fadeOutSec);
  }

  public togglePauseAll(): boolean {
    if (!this.decks || !this.ctx) return false;
    const anyPlaying = (this.decks.A.isPlaying && !this.decks.A.isPaused) || (this.decks.B.isPlaying && !this.decks.B.isPaused);
    const anyPaused = this.decks.A.isPaused || this.decks.B.isPaused;

    if (anyPlaying) {
      (['A', 'B'] as DeckId[]).forEach((id) => {
        const d = this.decks![id];
        if (d.isPlaying && !d.isPaused && d.source && d.buffer) {
          const elapsed = Math.max(0, this.ctx!.currentTime - d.startedAtCtxTime);
          d.pausedOffset = d.loop ? elapsed % d.buffer.duration : Math.min(elapsed, d.buffer.duration);
          try {
            d.source.onended = null;
            d.source.stop();
            d.source.disconnect();
          } catch {
            // ignore
          }
          d.source = null;
          d.isPaused = true;
        }
      });
      this.emit();
      return true;
    } else if (anyPaused) {
      (['A', 'B'] as DeckId[]).forEach((id) => {
        const d = this.decks![id];
        if (d.isPaused && d.buffer && d.padId && d.bankId) {
          this.startOnDeck(
            id,
            {
              id: d.padId,
              label: d.label,
              bgColor: d.bgColor,
              textColor: '#FFFFFF',
              sourceType: d.sourceType ?? 'synth',
              durationSec: d.buffer.duration,
              volume: d.volume,
              loop: d.loop,
            },
            d.bankId,
            d.buffer,
            d.pausedOffset,
            0
          );
        }
      });
      return false;
    }
    return false;
  }

  public seekDeck(deckId: DeckId, ratio: number) {
    if (!this.decks || !this.ctx) return;
    const d = this.decks[deckId];
    if (!d.buffer || !d.padId || !d.bankId) return;
    const offset = Math.max(0, Math.min(d.buffer.duration - 0.05, ratio * d.buffer.duration));
    if (d.isPlaying && !d.isPaused) {
      this.startOnDeck(
        deckId,
        {
          id: d.padId,
          label: d.label,
          bgColor: d.bgColor,
          textColor: '#FFFFFF',
          sourceType: d.sourceType ?? 'synth',
          durationSec: d.buffer.duration,
          volume: d.volume,
          loop: d.loop,
        },
        d.bankId,
        d.buffer,
        offset,
        0
      );
    } else {
      d.pausedOffset = offset;
      this.emit();
    }
  }

  public getAnalyser(target: 'master' | DeckId): AnalyserNode | null {
    if (target === 'master') return this.masterAnalyser;
    return this.decks?.[target]?.analyser ?? null;
  }

  public getPeakLevel(target: 'master' | DeckId): number {
    const analyser = this.getAnalyser(target);
    if (!analyser) return 0;
    const data = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(data);
    let max = 0;
    for (let i = 0; i < data.length; i++) {
      const v = Math.abs((data[i] - 128) / 128);
      if (v > max) max = v;
    }
    return Math.min(1, max * 1.35);
  }
}

export const audioEngine = new DJAudioEngine();
