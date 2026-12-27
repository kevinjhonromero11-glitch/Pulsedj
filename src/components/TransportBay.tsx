import React from 'react';
import { Pause, Play, Square, Volume2, VolumeX, Repeat } from 'lucide-react';
import {
  CrossfadeCurve,
  DeckId,
  DeckRuntime,
  FADE_DURATION_OPTIONS,
  ShowSettings,
} from '../types/soundboard';
import { WaveformCanvas } from './WaveformCanvas';
import { VUMeter } from './VUMeter';

interface TransportBayProps {
  deckA: DeckRuntime;
  deckB: DeckRuntime;
  crossfade: number;
  settings: ShowSettings;
  isAnyPaused: boolean;
  onCrossfadeChange: (val: number) => void;
  onAutoFadeToDeck: (deck: DeckId) => void;
  onVolumeChange: (vol: number) => void;
  onToggleAlternate: () => void;
  onFadeInChange: (sec: number) => void;
  onFadeOutChange: (sec: number) => void;
  onCurveChange: (curve: CrossfadeCurve) => void;
  onStopAll: () => void;
  onStopDeck: (deck: DeckId) => void;
  onPauseToggle: () => void;
  onSeekDeck: (deck: DeckId, ratio: number) => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const s = Math.floor(sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const TransportBay: React.FC<TransportBayProps> = ({
  deckA,
  deckB,
  crossfade,
  settings,
  isAnyPaused,
  onCrossfadeChange,
  onAutoFadeToDeck,
  onVolumeChange,
  onToggleAlternate,
  onFadeInChange,
  onFadeOutChange,
  onCurveChange,
  onStopAll,
  onStopDeck,
  onPauseToggle,
  onSeekDeck,
}) => {
  const progressA = deckA.duration > 0 ? deckA.currentTime / deckA.duration : 0;
  const progressB = deckB.duration > 0 ? deckB.currentTime / deckB.duration : 0;
  const remainingA = Math.max(0, deckA.duration - deckA.currentTime);
  const remainingB = Math.max(0, deckB.duration - deckB.currentTime);
  const masterActive = (deckA.isPlaying && !deckA.isPaused) || (deckB.isPlaying && !deckB.isPaused);

  const deckMixA = Math.round(((1 - crossfade) / 2) * 100);
  const deckMixB = 100 - deckMixA;

  return (
    <section
      aria-label="Audio decks, waveform visualizer, and transport controls"
      className="bg-[#111114] border-b border-zinc-800 px-3 py-2 shrink-0"
    >
      <div className="flex flex-col xl:flex-row items-stretch gap-2.5">
        {/* LEFT + CENTER: Deck A Waveform | DJ Crossfader | Deck B Waveform */}
        <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-[1fr_210px_1fr] gap-2 items-stretch">
          {/* DECK A */}
          <div className="flex flex-col justify-between bg-[#16161A] border border-zinc-800 rounded px-2.5 py-1.5 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-sm shrink-0 ${
                    deckA.isPlaying && !deckA.isPaused
                      ? 'bg-orange-500 text-zinc-950'
                      : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  A
                </span>
                <span className="text-xs font-semibold text-zinc-100 truncate">
                  {deckA.padId ? deckA.label : 'Standby Deck A'}
                </span>
                {deckA.loop && deckA.padId && (
                  <Repeat className="w-3 h-3 text-orange-400 shrink-0" aria-label="Loop enabled" />
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono tabular-nums text-[11px] text-zinc-300">
                  {deckA.padId ? `-${formatTime(remainingA)}` : '00:00'}
                </span>
                {deckA.padId && (
                  <button
                    type="button"
                    onClick={() => onStopDeck('A')}
                    className="text-zinc-400 hover:text-red-400 transition-colors cursor-pointer"
                    title="Fade out Deck A"
                    aria-label="Stop Deck A"
                  >
                    <Square className="w-3 h-3 fill-current" />
                  </button>
                )}
              </div>
            </div>
            <WaveformCanvas
              source="A"
              accentColor={deckA.padId ? '#F97316' : '#52525B'}
              progressRatio={progressA}
              isPlaying={deckA.isPlaying && !deckA.isPaused}
              height={38}
              onSeek={deckA.padId ? (r) => onSeekDeck('A', r) : undefined}
            />
          </div>

          {/* PRO DJ CROSSFADER BAY */}
          <div className="flex flex-col justify-between bg-[#16161A] border border-zinc-800 rounded px-3 py-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <button
                type="button"
                onClick={() => onAutoFadeToDeck('A')}
                className="font-bold text-orange-400 hover:text-orange-300 transition-colors cursor-pointer whitespace-nowrap"
                title="Auto-fade crossfader to Deck A"
              >
                A {deckMixA}%
              </button>
              <button
                type="button"
                onClick={() => {
                  const order: CrossfadeCurve[] = ['equal-power', 'linear', 'smooth'];
                  const next = order[(order.indexOf(settings.crossfadeCurve) + 1) % order.length];
                  onCurveChange(next);
                }}
                className="text-[10px] text-zinc-400 hover:text-orange-300 uppercase tracking-wider cursor-pointer whitespace-nowrap"
                title="Click to cycle crossfader curve"
              >
                {settings.crossfadeCurve === 'equal-power'
                  ? 'EQ PWR'
                  : settings.crossfadeCurve === 'linear'
                  ? 'LINEAR'
                  : 'SMOOTH'}
              </button>
              <button
                type="button"
                onClick={() => onAutoFadeToDeck('B')}
                className="font-bold text-amber-400 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
                title="Auto-fade crossfader to Deck B"
              >
                {deckMixB}% B
              </button>
            </div>

            <div className="flex items-center gap-2 my-1">
              <input
                type="range"
                min={-1}
                max={1}
                step={0.01}
                value={crossfade}
                onChange={(e) => onCrossfadeChange(parseFloat(e.target.value))}
                className="dj-crossfader w-full"
                aria-label="Deck A to Deck B crossfader"
              />
            </div>

            <div className="h-3 overflow-hidden rounded-[2px]">
              <WaveformCanvas
                source="master"
                mode="bars"
                isPlaying={masterActive}
                height={12}
              />
            </div>
          </div>

          {/* DECK B */}
          <div className="flex flex-col justify-between bg-[#16161A] border border-zinc-800 rounded px-2.5 py-1.5 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-sm shrink-0 ${
                    deckB.isPlaying && !deckB.isPaused
                      ? 'bg-amber-400 text-zinc-950'
                      : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  B
                </span>
                <span className="text-xs font-semibold text-zinc-100 truncate">
                  {deckB.padId ? deckB.label : 'Standby Deck B'}
                </span>
                {deckB.loop && deckB.padId && (
                  <Repeat className="w-3 h-3 text-amber-400 shrink-0" aria-label="Loop enabled" />
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono tabular-nums text-[11px] text-zinc-300">
                  {deckB.padId ? `-${formatTime(remainingB)}` : '00:00'}
                </span>
                {deckB.padId && (
                  <button
                    type="button"
                    onClick={() => onStopDeck('B')}
                    className="text-zinc-400 hover:text-red-400 transition-colors cursor-pointer"
                    title="Fade out Deck B"
                    aria-label="Stop Deck B"
                  >
                    <Square className="w-3 h-3 fill-current" />
                  </button>
                )}
              </div>
            </div>
            <WaveformCanvas
              source="B"
              accentColor={deckB.padId ? '#FBBF24' : '#52525B'}
              progressRatio={progressB}
              isPlaying={deckB.isPlaying && !deckB.isPaused}
              height={38}
              onSeek={deckB.padId ? (r) => onSeekDeck('B', r) : undefined}
            />
          </div>
        </div>

        {/* RIGHT: Classic Reference Transport Controls (Volume, Alternate, Fade In/Out, Stop, Pause) */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 bg-[#16161A] border border-zinc-800 rounded px-3 py-1.5 shrink-0">
          {/* Volume + Alternate */}
          <div className="flex flex-col justify-between gap-1.5 min-w-[138px]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onVolumeChange(settings.masterVolume > 0 ? 0 : 0.85)}
                className="text-zinc-300 hover:text-orange-400 transition-colors cursor-pointer"
                title={settings.masterVolume > 0 ? 'Mute master' : 'Unmute master'}
                aria-label={settings.masterVolume > 0 ? 'Mute' : 'Unmute'}
              >
                {settings.masterVolume === 0 ? (
                  <VolumeX className="w-3.5 h-3.5 text-red-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-orange-400" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={settings.masterVolume}
                onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                className="studio-slider w-24"
                aria-label="Master Volume"
              />
              <span className="font-mono tabular-nums text-[11px] font-semibold text-zinc-200 w-8 text-right">
                {Math.round(settings.masterVolume * 100)}%
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-200 cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={settings.alternateMode}
                  onChange={onToggleAlternate}
                  className="accent-orange-500 w-3.5 h-3.5 rounded cursor-pointer"
                />
                Alternate
              </label>
              <VUMeter />
            </div>
          </div>

          {/* Fade In / Fade Out Dropdowns */}
          <div className="flex flex-col gap-1 border-l border-zinc-800 pl-3">
            <label className="flex items-center justify-between gap-2 text-[11px] text-zinc-300 whitespace-nowrap">
              <span className="font-medium text-zinc-400 w-14">Fade In</span>
              <select
                value={settings.fadeInSec}
                onChange={(e) => onFadeInChange(parseFloat(e.target.value))}
                className="bg-zinc-950 border border-zinc-700 rounded px-1.5 py-0.5 font-mono text-[11px] text-orange-300 focus:border-orange-500 focus:outline-none cursor-pointer"
              >
                {FADE_DURATION_OPTIONS.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec.toFixed(1)} sec
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center justify-between gap-2 text-[11px] text-zinc-300 whitespace-nowrap">
              <span className="font-medium text-zinc-400 w-14">Fade Out</span>
              <select
                value={settings.fadeOutSec}
                onChange={(e) => onFadeOutChange(parseFloat(e.target.value))}
                className="bg-zinc-950 border border-zinc-700 rounded px-1.5 py-0.5 font-mono text-[11px] text-orange-300 focus:border-orange-500 focus:outline-none cursor-pointer"
              >
                {FADE_DURATION_OPTIONS.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec.toFixed(1)} sec
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Hardware Stop & Pause Buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onStopAll}
              className="h-12 px-4 rounded bg-red-600 hover:bg-red-500 active:scale-95 text-white font-display font-bold text-sm tracking-wide shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_6px_rgba(220,38,38,0.45)] transition-all cursor-pointer whitespace-nowrap"
              title="Fade out and stop all active decks (Esc)"
            >
              Stop
            </button>
            <button
              type="button"
              onClick={onPauseToggle}
              className={`h-12 w-12 rounded flex items-center justify-center active:scale-95 font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] transition-all cursor-pointer ${
                isAnyPaused
                  ? 'bg-orange-400 text-zinc-950 ring-2 ring-orange-200'
                  : 'bg-orange-500 hover:bg-orange-400 text-zinc-950'
              }`}
              title={isAnyPaused ? 'Resume playback (Space)' : 'Pause playback (Space)'}
              aria-label={isAnyPaused ? 'Resume' : 'Pause'}
            >
              {isAnyPaused ? (
                <Play className="w-5 h-5 fill-current" />
              ) : (
                <Pause className="w-5 h-5 fill-current" />
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
