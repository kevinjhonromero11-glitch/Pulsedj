import React, { useState } from 'react';
import { FileAudio, Pencil, Repeat, UploadCloud } from 'lucide-react';
import { CuePad, DeckId, DeckRuntime } from '../types/soundboard';

interface CuePadGridProps {
  pads: CuePad[];
  gridColumns: 6 | 8 | 10;
  editMode: boolean;
  showHotkeys: boolean;
  deckA: DeckRuntime;
  deckB: DeckRuntime;
  onTriggerPad: (pad: CuePad) => void;
  onEditPad: (pad: CuePad) => void;
  onDropAudioFile: (pad: CuePad, file: File) => void;
  onAddPad: () => void;
}

function formatShortTime(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

export const CuePadGrid: React.FC<CuePadGridProps> = ({
  pads,
  gridColumns,
  editMode,
  showHotkeys,
  deckA,
  deckB,
  onTriggerPad,
  onEditPad,
  onDropAudioFile,
  onAddPad,
}) => {
  const [dragOverPadId, setDragOverPadId] = useState<string | null>(null);

  const gridClass =
    gridColumns === 6
      ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6'
      : gridColumns === 8
      ? 'grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8'
      : 'grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-10';

  if (pads.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
        <UploadCloud className="w-10 h-10 text-orange-500/80 mb-3" />
        <h2 className="font-display text-lg font-bold text-zinc-100">No cue pads in this bank yet</h2>
        <p className="text-sm text-zinc-400 mt-1 max-w-md">
          Add a pad to configure a built-in synth cue or drag and drop your own MP3, WAV, OGG, or M4A audio file.
        </p>
        <button
          type="button"
          onClick={onAddPad}
          className="mt-4 px-4 py-2 rounded bg-orange-500 hover:bg-orange-400 text-zinc-950 font-semibold text-sm cursor-pointer transition-colors"
        >
          Add First Cue Pad
        </button>
      </div>
    );
  }

  return (
    <main className="flex-1 min-h-0 overflow-y-auto p-2 bg-[#09090B]">
      <div
        className={`grid ${gridClass} gap-1.5 min-h-full`}
        style={{
          gridAutoRows: pads.length > 40 ? 'minmax(56px, 1fr)' : 'minmax(76px, 1fr)',
        }}
      >
        {pads.map((pad) => {
          const onDeckA = deckA.padId === pad.id && (deckA.isPlaying || deckA.isPaused);
          const onDeckB = deckB.padId === pad.id && (deckB.isPlaying || deckB.isPaused);
          const activeDeck: DeckId | null = onDeckA ? 'A' : onDeckB ? 'B' : null;
          const activeRuntime = onDeckA ? deckA : onDeckB ? deckB : null;
          const progress =
            activeRuntime && activeRuntime.duration > 0
              ? Math.min(100, (activeRuntime.currentTime / activeRuntime.duration) * 100)
              : 0;
          const isDragOver = dragOverPadId === pad.id;

          return (
            <button
              key={pad.id}
              type="button"
              onClick={() => (editMode ? onEditPad(pad) : onTriggerPad(pad))}
              onContextMenu={(e) => {
                e.preventDefault();
                onEditPad(pad);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverPadId(pad.id);
              }}
              onDragLeave={() => {
                if (dragOverPadId === pad.id) setDragOverPadId(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverPadId(null);
                const file = e.dataTransfer.files?.[0];
                if (file && (file.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac|aac)$/i.test(file.name))) {
                  onDropAudioFile(pad, file);
                }
              }}
              style={{
                backgroundColor: pad.bgColor,
                color: pad.textColor,
              }}
              className={`group relative flex flex-col items-center justify-center rounded-[5px] px-1.5 py-1 text-center select-none overflow-hidden transition-transform duration-75 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
                activeDeck ? 'cue-pad-active z-10' : 'cue-pad-bevel'
              } ${isDragOver ? 'ring-2 ring-orange-400 scale-[1.03]' : ''}`}
              title={`${pad.label}${pad.sourceType === 'file' ? ` — ${pad.fileName}` : ' — Built-in Cue'} · Right-click to edit or drop audio file`}
            >
              {/* Subtle top-left active deck or hotkey tag */}
              {activeDeck ? (
                <span className="absolute top-0.5 left-1 font-mono text-[9px] font-bold px-1 rounded-[2px] bg-orange-500 text-zinc-950 leading-tight shadow">
                  {activeDeck}
                </span>
              ) : showHotkeys && pad.hotkey ? (
                <span className="absolute top-0.5 left-1 font-mono text-[9px] font-bold px-1 rounded-[2px] bg-black/55 text-white leading-tight">
                  {pad.hotkey}
                </span>
              ) : null}

              {/* Top-right indicators (file icon, loop, edit pencil) */}
              <div className="absolute top-0.5 right-1 flex items-center gap-0.5">
                {pad.sourceType === 'file' && (
                  <span className="rounded-[2px] bg-black/50 p-[1px] text-white" title="Local audio file">
                    <FileAudio className="w-2.5 h-2.5" />
                  </span>
                )}
                {pad.loop && (
                  <span className="rounded-[2px] bg-black/45 p-[1px] text-white" title="Looping pad">
                    <Repeat className="w-2.5 h-2.5" />
                  </span>
                )}
                {editMode && (
                  <span className="rounded-[2px] bg-orange-500 p-[2px] text-zinc-950">
                    <Pencil className="w-2.5 h-2.5" />
                  </span>
                )}
              </div>

              {/* Pad Title */}
              <span
                className="font-sans font-extrabold leading-[1.12] tracking-tight break-words line-clamp-2 w-full"
                style={{
                  fontSize: gridColumns === 10 ? 'clamp(0.68rem, 0.9vw, 0.88rem)' : 'clamp(0.76rem, 1.05vw, 0.98rem)',
                  textShadow:
                    pad.textColor === '#FFFFFF' || pad.textColor === '#FEF08A'
                      ? '0 1px 2px rgba(0,0,0,0.45)'
                      : 'none',
                }}
              >
                {pad.label}
              </span>

              {/* Active countdown OR drag-drop prompt */}
              {activeRuntime && (
                <span className="mt-0.5 font-mono tabular-nums text-[10px] font-bold px-1 rounded bg-black/70 text-orange-300 leading-tight">
                  {activeRuntime.isFadingOut
                    ? 'FADING'
                    : activeRuntime.isPaused
                    ? 'PAUSED'
                    : `-${formatShortTime(activeRuntime.duration - activeRuntime.currentTime)}`}
                </span>
              )}

              {/* Bottom edge playback progress bar */}
              {activeDeck && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/55">
                  <div
                    className="h-full bg-orange-500 transition-[width] duration-100 ease-linear"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              )}

              {isDragOver && (
                <div className="absolute inset-0 bg-zinc-950/80 flex items-center justify-center text-[11px] font-bold text-orange-400">
                  Drop Audio
                </div>
              )}
            </button>
          );
        })}
      </div>
    </main>
  );
};
