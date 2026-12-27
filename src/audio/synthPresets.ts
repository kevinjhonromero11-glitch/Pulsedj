import { SynthPresetId, SynthPresetMeta } from '../types/soundboard';

export const SYNTH_PRESETS: SynthPresetMeta[] = [
  { id: 'anthem_fanfare', name: 'National Anthem Brass', category: 'Ceremony', durationSec: 12, defaultLoop: false },
  { id: 'opening_prayer', name: 'Opening Prayer Pad', category: 'Ceremony', durationSec: 14, defaultLoop: true },
  { id: 'announcement_chime', name: 'Broadcast Chime', category: 'Ceremony', durationSec: 4, defaultLoop: false },
  { id: 'instrumental_praise', name: 'Instrumental Praise Strings', category: 'Worship / Calm', durationSec: 12, defaultLoop: true },
  { id: 'awarding_noble', name: 'Awarding Noble Fanfare', category: 'Awarding', durationSec: 10, defaultLoop: true },
  { id: 'drum_roll', name: 'Suspense Drum Roll', category: 'Tension', durationSec: 6, defaultLoop: true },
  { id: 'drum_roll_award', name: 'Award Drum Roll + Crash', category: 'Awarding', durationSec: 5.5, defaultLoop: false },
  { id: 'winner_sting', name: 'Winner Reveal Brass', category: 'Awarding', durationSec: 5, defaultLoop: false },
  { id: 'winner_bg', name: 'Winner Celebration Bed', category: 'Awarding', durationSec: 10, defaultLoop: true },
  { id: 'stage_ambient', name: 'Stage Walk-On Ambient', category: 'Stage BG', durationSec: 12, defaultLoop: true },
  { id: 'guest_breeze', name: 'Guest Background Groove', category: 'Stage BG', durationSec: 12, defaultLoop: true },
  { id: 'beat_groove', name: 'Upbeat Club Beat', category: 'Energy BG', durationSec: 8, defaultLoop: true },
  { id: 'dance_pulse', name: 'Dance Floor Pulse', category: 'Energy BG', durationSec: 8, defaultLoop: true },
  { id: 'waka_bounce', name: 'Waka Percussion Groove', category: 'Energy BG', durationSec: 8, defaultLoop: true },
  { id: 'havey_intro', name: 'Havey Comedy Sting', category: 'Comedy / FX', durationSec: 3.5, defaultLoop: false },
  { id: 'joke_rimshot', name: 'Punchline Rimshot', category: 'Comedy / FX', durationSec: 2.5, defaultLoop: false },
  { id: 'qa_tension', name: 'Q&A Suspense Pulse', category: 'Pageant', durationSec: 10, defaultLoop: true },
  { id: 'chacha_groove', name: 'Latin Cha-Cha Beat', category: 'Dance', durationSec: 8, defaultLoop: true },
  { id: 'aura_riser', name: 'Aura Farming Riser', category: 'Party Drops', durationSec: 6, defaultLoop: true },
  { id: 'sad_piano', name: 'Emotional Sad Piano', category: 'Drama', durationSec: 14, defaultLoop: true },
  { id: 'rampa_catwalk', name: 'Rampa / Catwalk House', category: 'Fashion', durationSec: 8, defaultLoop: true },
  { id: 'happy_upbeat', name: 'Happy Upbeat BG', category: 'Host BG', durationSec: 8, defaultLoop: true },
  { id: 'host_intro_stab', name: 'Host Intro Power Stab', category: 'Intros', durationSec: 5, defaultLoop: false },
  { id: 'host_back_bed', name: 'Host Talk-Over Bed', category: 'Intros', durationSec: 12, defaultLoop: true },
  { id: 'judges_intro', name: 'Judges Runway Intro', category: 'Pageant', durationSec: 8, defaultLoop: true },
  { id: 'party_drop', name: 'Festival Bass Drop', category: 'Party Drops', durationSec: 6, defaultLoop: true },
  { id: 'retro_disco', name: '80s/90s Disco Groove', category: 'Retro', durationSec: 8, defaultLoop: true },
  { id: 'wedding_march', name: 'Wedding Processional', category: 'Wedding', durationSec: 12, defaultLoop: true },
  { id: 'birthday_joy', name: 'Birthday Celebration Synth', category: 'Birthday', durationSec: 8, defaultLoop: true },
  { id: 'kids_bounce', name: 'Kids Party Bouncy Synth', category: 'Kids', durationSec: 8, defaultLoop: true },
  { id: 'fashion_house', name: 'Runway Deep House', category: 'Fashion', durationSec: 8, defaultLoop: true },
  { id: 'beach_tropical', name: 'Beach Tropical Pluck', category: 'Summer', durationSec: 8, defaultLoop: true },
  { id: 'christmas_bells', name: 'Holiday Sleigh Chimes', category: 'Seasonal', durationSec: 10, defaultLoop: true },
  { id: 'countdown_beep', name: 'Live Countdown Stinger', category: 'Party Drops', durationSec: 5, defaultLoop: false },
  { id: 'crowd_cheer', name: 'Arena Crowd Applause', category: 'FX', durationSec: 6, defaultLoop: false },
  { id: 'airhorn_drop', name: 'DJ Airhorn Triple Hit', category: 'FX', durationSec: 3.2, defaultLoop: false },
];

export const SYNTH_PRESET_MAP: Record<SynthPresetId, SynthPresetMeta> = SYNTH_PRESETS.reduce(
  (acc, meta) => {
    acc[meta.id] = meta;
    return acc;
  },
  {} as Record<SynthPresetId, SynthPresetMeta>
);

function noteFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function createNoiseBuffer(ctx: BaseAudioContext, seconds = 2): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function scheduleTone(
  ctx: BaseAudioContext,
  dest: AudioNode,
  freq: number,
  start: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.2,
  attack = 0.02,
  release = 0.12
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + attack);
  const holdEnd = Math.max(start + attack, start + duration - release);
  gain.gain.setValueAtTime(volume, holdEnd);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(dest);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function scheduleChord(
  ctx: BaseAudioContext,
  dest: AudioNode,
  midis: number[],
  start: number,
  duration: number,
  type: OscillatorType = 'sawtooth',
  volume = 0.09,
  cutoff = 1600,
  attack = 0.04,
  release = 0.25
) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff, start);
  filter.Q.value = 1.1;
  filter.connect(dest);

  for (const midi of midis) {
    scheduleTone(ctx, filter, noteFreq(midi), start, duration, type, volume, attack, release);
  }
}

function scheduleKick(ctx: BaseAudioContext, dest: AudioNode, start: number, volume = 0.6) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(145, start);
  osc.frequency.exponentialRampToValueAtTime(42, start + 0.11);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
  osc.connect(gain);
  gain.connect(dest);
  osc.start(start);
  osc.stop(start + 0.26);
}

function scheduleHat(
  ctx: BaseAudioContext,
  dest: AudioNode,
  noiseBuf: AudioBuffer,
  start: number,
  volume = 0.1,
  decay = 0.05
) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(6800, start);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + decay);
  src.connect(hp);
  hp.connect(gain);
  gain.connect(dest);
  src.start(start);
  src.stop(start + decay + 0.02);
}

function scheduleSnare(
  ctx: BaseAudioContext,
  dest: AudioNode,
  noiseBuf: AudioBuffer,
  start: number,
  volume = 0.22
) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1850, start);
  bp.Q.value = 0.9;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
  src.connect(bp);
  bp.connect(gain);
  gain.connect(dest);
  src.start(start);
  src.stop(start + 0.16);

  scheduleTone(ctx, dest, 185, start, 0.09, 'triangle', volume * 0.45, 0.003, 0.08);
}

function scheduleCrash(
  ctx: BaseAudioContext,
  dest: AudioNode,
  noiseBuf: AudioBuffer,
  start: number,
  volume = 0.26
) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(4200, start);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.4);
  src.connect(hp);
  hp.connect(gain);
  gain.connect(dest);
  src.start(start);
  src.stop(start + 1.45);
}

function scheduleAirhorn(ctx: BaseAudioContext, dest: AudioNode, start: number, dur = 0.42) {
  const freqs = [392, 493.88, 587.33, 783.99];
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1400, start);
  filter.Q.value = 1.6;
  filter.connect(dest);

  for (const f of freqs) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f * 1.03, start);
    osc.frequency.exponentialRampToValueAtTime(f, start + 0.045);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(0.14, start + 0.02);
    g.gain.setValueAtTime(0.12, start + dur - 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(filter);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export async function renderSynthBuffer(
  presetId: SynthPresetId,
  variantKey = ''
): Promise<AudioBuffer> {
  const meta = SYNTH_PRESET_MAP[presetId] ?? SYNTH_PRESETS[0];
  const sampleRate = 44100;
  const totalFrames = Math.ceil(meta.durationSec * sampleRate);
  const ctx = new OfflineAudioContext(2, totalFrames, sampleRate);
  const master = ctx.createGain();
  master.gain.value = 0.85;
  master.connect(ctx.destination);

  const noiseBuf = createNoiseBuffer(ctx, 2.0);
  const seed = hashSeed(variantKey);
  const shift = ((seed % 5) - 2); // subtle key variation so pads in same family sound distinct

  switch (presetId) {
    case 'anthem_fanfare': {
      const chords = [
        { t: 0.0, d: 2.0, n: [55, 62, 67, 71] },
        { t: 2.0, d: 2.0, n: [60, 64, 67, 72] },
        { t: 4.0, d: 2.0, n: [62, 66, 69, 74] },
        { t: 6.0, d: 2.0, n: [55, 59, 62, 67] },
        { t: 8.0, d: 4.0, n: [55, 62, 67, 71, 79] },
      ];
      for (const c of chords) {
        scheduleChord(ctx, master, c.n.map((x) => x + shift), c.t, c.d, 'sawtooth', 0.08, 1250, 0.14, 0.35);
      }
      const melody = [67, 71, 74, 72, 71, 69, 67, 74, 76, 74, 79];
      melody.forEach((m, idx) => {
        scheduleTone(ctx, master, noteFreq(m + shift), idx * 0.95, 0.88, 'triangle', 0.18, 0.06, 0.18);
      });
      break;
    }

    case 'opening_prayer': {
      const chords = [
        [48, 55, 60, 64, 67],
        [45, 52, 57, 60, 64],
        [41, 48, 53, 57, 60],
        [43, 50, 55, 59, 62],
      ];
      chords.forEach((ch, i) => {
        scheduleChord(ctx, master, ch.map((n) => n + shift), i * 3.5, 3.6, 'sine', 0.09, 900, 0.8, 1.0);
        scheduleChord(ctx, master, ch.map((n) => n + 12 + shift), i * 3.5, 3.5, 'triangle', 0.03, 1400, 0.9, 1.0);
      });
      break;
    }

    case 'announcement_chime': {
      const notes = [67, 72, 76, 79];
      notes.forEach((n, i) => {
        scheduleTone(ctx, master, noteFreq(n + shift), i * 0.34, 1.8, 'sine', 0.22, 0.015, 1.2);
        scheduleTone(ctx, master, noteFreq(n + 12 + shift), i * 0.34, 1.2, 'triangle', 0.06, 0.01, 0.9);
      });
      break;
    }

    case 'instrumental_praise': {
      const prog = [
        [53, 57, 60, 64],
        [55, 59, 62, 67],
        [52, 55, 59, 64],
        [48, 52, 55, 60],
      ];
      prog.forEach((ch, i) => {
        const t = i * 3.0;
        scheduleChord(ctx, master, ch.map((n) => n + shift), t, 3.1, 'triangle', 0.09, 1100, 0.4, 0.7);
        [0, 0.5, 1.0, 1.5, 2.0, 2.5].forEach((off, idx) => {
          const arpNote = ch[idx % ch.length] + 12 + shift;
          scheduleTone(ctx, master, noteFreq(arpNote), t + off, 0.65, 'sine', 0.11, 0.02, 0.35);
        });
      });
      break;
    }

    case 'awarding_noble': {
      const chords = [
        [50, 57, 62, 66],
        [55, 62, 67, 71],
        [52, 59, 64, 67],
        [57, 64, 69, 73],
      ];
      chords.forEach((ch, i) => {
        const t = i * 2.5;
        scheduleChord(ctx, master, ch.map((n) => n + shift), t, 2.55, 'sawtooth', 0.065, 1500, 0.15, 0.4);
        scheduleTone(ctx, master, noteFreq(ch[0] - 12 + shift), t, 2.4, 'triangle', 0.18, 0.08, 0.3);
        scheduleTone(ctx, master, noteFreq(ch[3] + 12 + shift), t + 0.5, 0.8, 'triangle', 0.12, 0.02, 0.3);
      });
      break;
    }

    case 'drum_roll': {
      const step = 0.085;
      for (let t = 0; t < meta.durationSec - 0.1; t += step) {
        const progress = t / meta.durationSec;
        const vol = 0.09 + 0.24 * (0.4 + 0.6 * Math.sin(progress * Math.PI));
        scheduleSnare(ctx, master, noiseBuf, t, vol);
      }
      break;
    }

    case 'drum_roll_award': {
      const end = meta.durationSec - 1.5;
      for (let t = 0; t < end; t += 0.075) {
        const ramp = 0.08 + (t / end) * 0.28;
        scheduleSnare(ctx, master, noiseBuf, t, ramp);
      }
      scheduleCrash(ctx, master, noiseBuf, end, 0.35);
      scheduleChord(ctx, master, [60, 64, 67, 72, 76].map((n) => n + shift), end, 1.5, 'sawtooth', 0.11, 2400, 0.015, 1.1);
      break;
    }

    case 'winner_sting': {
      const notes = [60, 64, 67, 72];
      notes.forEach((n, i) => {
        scheduleChord(ctx, master, [n, n + 7].map((x) => x + shift), i * 0.2, 0.45, 'sawtooth', 0.1, 2200, 0.01, 0.12);
      });
      scheduleCrash(ctx, master, noiseBuf, 0.85, 0.3);
      scheduleChord(ctx, master, [48, 60, 64, 67, 72, 76].map((x) => x + shift), 0.85, 3.8, 'sawtooth', 0.09, 2100, 0.02, 1.4);
      break;
    }

    case 'winner_bg': {
      const beat = 60 / 124;
      for (let i = 0; i < Math.floor(meta.durationSec / beat); i++) {
        const t = i * beat;
        scheduleKick(ctx, master, t, 0.45);
        scheduleHat(ctx, master, noiseBuf, t + beat / 2, 0.09, 0.06);
        if (i % 2 === 1) scheduleSnare(ctx, master, noiseBuf, t, 0.15);
        if (i % 4 === 0) {
          const root = [60, 65, 67, 69][Math.floor(i / 4) % 4] + shift;
          scheduleChord(ctx, master, [root, root + 4, root + 7], t, beat * 3.8, 'sawtooth', 0.065, 1900, 0.03, 0.2);
          scheduleTone(ctx, master, noteFreq(root - 12), t, beat * 1.5, 'sawtooth', 0.14, 0.01, 0.1);
        }
      }
      break;
    }

    case 'stage_ambient':
    case 'guest_breeze': {
      const isGuest = presetId === 'guest_breeze';
      const beat = 60 / (isGuest ? 108 : 96);
      const count = Math.floor(meta.durationSec / beat);
      const prog = isGuest
        ? [[55, 59, 62, 66], [52, 55, 59, 64], [57, 60, 64, 67], [50, 54, 57, 62]]
        : [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]];
      for (let i = 0; i < count; i++) {
        const t = i * beat;
        if (i % 4 === 0) {
          const ch = prog[Math.floor(i / 4) % prog.length];
          scheduleChord(ctx, master, ch.map((n) => n + shift), t, beat * 3.9, 'triangle', 0.08, 1200, 0.12, 0.5);
        }
        if (isGuest && i % 2 === 0) scheduleKick(ctx, master, t, 0.24);
        scheduleHat(ctx, master, noiseBuf, t + beat / 2, 0.055, 0.045);
        const mel = prog[Math.floor(i / 4) % prog.length][i % 4] + 12 + shift;
        scheduleTone(ctx, master, noteFreq(mel), t, beat * 0.7, 'sine', 0.09, 0.02, 0.2);
      }
      break;
    }

    case 'beat_groove':
    case 'dance_pulse':
    case 'waka_bounce':
    case 'party_drop':
    case 'fashion_house':
    case 'rampa_catwalk': {
      const bpm =
        presetId === 'dance_pulse' ? 128 :
        presetId === 'party_drop' ? 130 :
        presetId === 'rampa_catwalk' ? 124 :
        presetId === 'fashion_house' ? 122 :
        presetId === 'waka_bounce' ? 118 : 120;
      const beat = 60 / bpm;
      const totalBeats = Math.floor(meta.durationSec / beat);
      const bassRoots = [36, 36, 41, 43].map((n) => n + shift);
      for (let i = 0; i < totalBeats; i++) {
        const t = i * beat;
        scheduleKick(ctx, master, t, presetId === 'party_drop' ? 0.62 : 0.52);
        scheduleHat(ctx, master, noiseBuf, t + beat / 2, 0.11, 0.055);
        if (presetId === 'waka_bounce') {
          scheduleTone(ctx, master, noteFreq(60 + shift), t + beat * 0.25, 0.09, 'triangle', 0.14, 0.005, 0.06);
          scheduleTone(ctx, master, noteFreq(67 + shift), t + beat * 0.75, 0.09, 'triangle', 0.12, 0.005, 0.06);
        }
        if (i % 2 === 1) scheduleSnare(ctx, master, noiseBuf, t, 0.18);
        const root = bassRoots[Math.floor(i / 4) % bassRoots.length];
        scheduleTone(ctx, master, noteFreq(root), t, beat * 0.45, 'sawtooth', 0.17, 0.008, 0.08);
        scheduleTone(ctx, master, noteFreq(root + 12), t + beat * 0.5, beat * 0.4, 'square', 0.065, 0.008, 0.08);
        if (i % 4 === 0 && (presetId === 'rampa_catwalk' || presetId === 'fashion_house' || presetId === 'dance_pulse')) {
          scheduleChord(ctx, master, [root + 24, root + 27, root + 31], t, beat * 1.6, 'sawtooth', 0.075, 2200, 0.015, 0.3);
        }
      }
      break;
    }

    case 'havey_intro': {
      scheduleTone(ctx, master, noteFreq(64 + shift), 0, 0.15, 'square', 0.14, 0.005, 0.06);
      scheduleTone(ctx, master, noteFreq(67 + shift), 0.16, 0.15, 'square', 0.14, 0.005, 0.06);
      scheduleTone(ctx, master, noteFreq(72 + shift), 0.32, 0.45, 'sawtooth', 0.16, 0.005, 0.25);
      scheduleCrash(ctx, master, noiseBuf, 0.32, 0.2);
      const slideOsc = ctx.createOscillator();
      const slideGain = ctx.createGain();
      slideOsc.type = 'sawtooth';
      slideOsc.frequency.setValueAtTime(520, 0.9);
      slideOsc.frequency.exponentialRampToValueAtTime(140, 1.8);
      slideGain.gain.setValueAtTime(0.09, 0.9);
      slideGain.gain.exponentialRampToValueAtTime(0.0001, 1.85);
      slideOsc.connect(slideGain);
      slideGain.connect(master);
      slideOsc.start(0.9);
      slideOsc.stop(1.9);
      break;
    }

    case 'joke_rimshot': {
      scheduleSnare(ctx, master, noiseBuf, 0.05, 0.34);
      scheduleSnare(ctx, master, noiseBuf, 0.24, 0.32);
      scheduleKick(ctx, master, 0.42, 0.55);
      scheduleCrash(ctx, master, noiseBuf, 0.58, 0.35);
      break;
    }

    case 'qa_tension': {
      const beat = 60 / 98;
      const count = Math.floor(meta.durationSec / beat);
      for (let i = 0; i < count; i++) {
        const t = i * beat;
        scheduleTone(ctx, master, noteFreq(45 + shift), t, beat * 0.65, 'triangle', 0.22, 0.01, 0.18);
        scheduleTone(ctx, master, noteFreq(52 + shift), t + beat * 0.5, beat * 0.35, 'sine', 0.12, 0.01, 0.1);
        if (i % 4 === 0) {
          scheduleChord(ctx, master, [57, 60, 63, 66].map((n) => n + shift), t, beat * 3.8, 'sawtooth', 0.045, 760, 0.25, 0.5);
        }
      }
      break;
    }

    case 'chacha_groove': {
      const beat = 60 / 116;
      const count = Math.floor(meta.durationSec / beat);
      for (let i = 0; i < count; i++) {
        const t = i * beat;
        if (i % 4 === 0 || i % 4 === 2) scheduleKick(ctx, master, t, 0.42);
        scheduleHat(ctx, master, noiseBuf, t, 0.09, 0.04);
        scheduleHat(ctx, master, noiseBuf, t + beat * 0.5, 0.07, 0.04);
        if (i % 4 === 3) {
          scheduleSnare(ctx, master, noiseBuf, t, 0.18);
          scheduleSnare(ctx, master, noiseBuf, t + beat * 0.5, 0.18);
        }
        const notes = [60, 64, 67, 69];
        scheduleTone(ctx, master, noteFreq(notes[i % 4] + shift), t, beat * 0.35, 'triangle', 0.13, 0.01, 0.08);
      }
      break;
    }

    case 'aura_riser': {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, 0);
      osc.frequency.exponentialRampToValueAtTime(660, meta.durationSec);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(300, 0);
      filter.frequency.exponentialRampToValueAtTime(4200, meta.durationSec);
      gain.gain.setValueAtTime(0.06, 0);
      gain.gain.linearRampToValueAtTime(0.18, meta.durationSec - 0.1);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      osc.start(0);
      osc.stop(meta.durationSec);

      for (let t = 0; t < meta.durationSec; t += 0.25) {
        scheduleKick(ctx, master, t, 0.36);
      }
      break;
    }

    case 'sad_piano': {
      const chords = [
        [45, 52, 57, 60],
        [41, 48, 53, 57],
        [48, 55, 60, 64],
        [43, 50, 55, 59],
      ];
      chords.forEach((ch, idx) => {
        const t = idx * 3.4;
        scheduleChord(ctx, master, ch.map((n) => n + shift), t, 3.2, 'sine', 0.11, 800, 0.08, 1.4);
        scheduleTone(ctx, master, noteFreq(ch[3] + 12 + shift), t + 0.6, 1.8, 'triangle', 0.09, 0.04, 1.1);
        scheduleTone(ctx, master, noteFreq(ch[2] + 12 + shift), t + 1.8, 1.6, 'triangle', 0.075, 0.04, 1.0);
      });
      break;
    }

    case 'happy_upbeat':
    case 'host_back_bed':
    case 'retro_disco':
    case 'birthday_joy':
    case 'kids_bounce':
    case 'beach_tropical': {
      const bpm =
        presetId === 'kids_bounce' ? 132 :
        presetId === 'retro_disco' ? 119 :
        presetId === 'beach_tropical' ? 104 :
        presetId === 'host_back_bed' ? 112 : 122;
      const beat = 60 / bpm;
      const totalBeats = Math.floor(meta.durationSec / beat);
      const scale = [60, 62, 64, 67, 69, 72].map((n) => n + shift);
      for (let i = 0; i < totalBeats; i++) {
        const t = i * beat;
        scheduleKick(ctx, master, t, presetId === 'host_back_bed' ? 0.3 : 0.44);
        scheduleHat(ctx, master, noiseBuf, t + beat / 2, 0.08, 0.05);
        if (i % 2 === 1) scheduleSnare(ctx, master, noiseBuf, t, 0.14);
        const melNote = scale[(i + (seed % 3)) % scale.length];
        scheduleTone(
          ctx,
          master,
          noteFreq(melNote),
          t,
          beat * 0.55,
          presetId === 'kids_bounce' ? 'square' : 'triangle',
          presetId === 'kids_bounce' ? 0.085 : 0.13,
          0.01,
          0.16
        );
        if (i % 4 === 0) {
          scheduleTone(ctx, master, noteFreq(melNote - 24), t, beat * 1.6, 'sine', 0.22, 0.02, 0.2);
        }
      }
      break;
    }

    case 'host_intro_stab':
    case 'judges_intro': {
      const beat = 60 / 126;
      scheduleCrash(ctx, master, noiseBuf, 0, 0.28);
      const stabs = [0, 0.75, 1.5, 2.25];
      stabs.forEach((s) => {
        scheduleChord(ctx, master, [48, 55, 60, 64, 67].map((n) => n + shift), s, 0.42, 'sawtooth', 0.11, 2500, 0.01, 0.18);
      });
      const count = Math.floor(meta.durationSec / beat);
      for (let i = 0; i < count; i++) {
        const t = i * beat;
        scheduleKick(ctx, master, t, 0.48);
        scheduleHat(ctx, master, noiseBuf, t + beat * 0.5, 0.09, 0.045);
        if (i % 2 === 1) scheduleSnare(ctx, master, noiseBuf, t, 0.18);
      }
      break;
    }

    case 'wedding_march': {
      const melody = [60, 65, 65, 65, 60, 67, 64, 65, 60, 65, 69, 72];
      melody.forEach((m, i) => {
        const t = i * 0.95;
        scheduleTone(ctx, master, noteFreq(m + shift), t, 0.85, 'triangle', 0.16, 0.08, 0.2);
        scheduleChord(ctx, master, [m - 12, m - 5, m].map((n) => n + shift), t, 0.9, 'sine', 0.06, 950, 0.15, 0.35);
      });
      break;
    }

    case 'christmas_bells': {
      const bellNotes = [76, 76, 76, 76, 76, 76, 76, 79, 72, 74, 76];
      bellNotes.forEach((n, i) => {
        const t = i * 0.65;
        scheduleTone(ctx, master, noteFreq(n + shift), t, 0.9, 'sine', 0.16, 0.008, 0.6);
        scheduleTone(ctx, master, noteFreq(n + 12 + shift), t, 0.55, 'triangle', 0.06, 0.005, 0.4);
      });
      break;
    }

    case 'countdown_beep': {
      [0, 1, 2, 3].forEach((s) => {
        scheduleTone(ctx, master, noteFreq(72), s, 0.22, 'square', 0.14, 0.005, 0.05);
      });
      scheduleTone(ctx, master, noteFreq(84), 4.0, 0.85, 'sawtooth', 0.18, 0.005, 0.45);
      scheduleCrash(ctx, master, noiseBuf, 4.0, 0.3);
      break;
    }

    case 'crowd_cheer': {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1250, 0);
      bp.Q.value = 0.55;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, 0);
      gain.gain.linearRampToValueAtTime(0.32, 0.7);
      gain.gain.setValueAtTime(0.28, 3.8);
      gain.gain.exponentialRampToValueAtTime(0.0001, meta.durationSec);
      src.connect(bp);
      bp.connect(gain);
      gain.connect(master);
      src.start(0);
      src.stop(meta.durationSec);
      break;
    }

    case 'airhorn_drop': {
      scheduleAirhorn(ctx, master, 0.05, 0.32);
      scheduleAirhorn(ctx, master, 0.48, 0.32);
      scheduleAirhorn(ctx, master, 0.92, 1.35);
      scheduleKick(ctx, master, 0.92, 0.65);
      break;
    }
  }

  return await ctx.startRendering();
}
