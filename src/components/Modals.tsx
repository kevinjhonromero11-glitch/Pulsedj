import React, { useRef, useState } from 'react';
import {
  FileAudio,
  Keyboard,
  Play,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
  ArrowUpDown,
  Plus,
} from 'lucide-react';
import {
  CrossfadeCurve,
  CueBank,
  CuePad,
  PAD_COLOR_SWATCHES,
  ShowSettings,
  SynthPresetId,
} from '../types/soundboard';
import { SYNTH_PRESETS } from '../audio/synthPresets';

interface PadInspectorModalProps {
  pad: CuePad;
  onSave: (updated: CuePad, pendingFile?: File | null, removeFile?: boolean) => Promise<void>;
  onDelete: (padId: string) => void;
  onPreview: (pad: CuePad) => void;
  onClose: () => void;
}

export const PadInspectorModal: React.FC<PadInspectorModalProps> = ({
  pad,
  onSave,
  onDelete,
  onPreview,
  onClose,
}) => {
  const [label, setLabel] = useState(pad.label);
  const [bgColor, setBgColor] = useState(pad.bgColor);
  const [textColor, setTextColor] = useState(pad.textColor);
  const [sourceType, setSourceType] = useState<'synth' | 'file'>(pad.sourceType);
  const [synthPresetId, setSynthPresetId] = useState<SynthPresetId>(pad.synthPresetId ?? 'happy_upbeat');
  const [volume, setVolume] = useState(pad.volume);
  const [loop, setLoop] = useState(pad.loop);
  const [hotkey, setHotkey] = useState(pad.hotkey ?? '');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [removeFile, setRemoveFile] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(
        {
          ...pad,
          label: label.trim() || 'Untitled Cue',
          bgColor,
          textColor,
          sourceType: pendingFile ? 'file' : sourceType,
          synthPresetId,
          volume,
          loop,
          hotkey: hotkey.trim().toUpperCase().slice(0, 1) || undefined,
        },
        pendingFile,
        removeFile
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-lg border border-zinc-700 bg-[#121216] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-[#0B0B0E]">
          <h2 className="font-display text-sm font-bold text-white">Edit Cue Pad</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-white p-1 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Preview Chip */}
          <div className="flex items-center gap-3">
            <div
              style={{ backgroundColor: bgColor, color: textColor }}
              className="cue-pad-bevel h-16 w-40 rounded-[5px] px-2 flex items-center justify-center text-center font-extrabold text-sm leading-tight shrink-0"
            >
              {label || 'Untitled Cue'}
            </div>
            <div className="flex-1 space-y-2">
              <label className="block">
                <span className="text-[11px] font-medium text-zinc-400">Pad Label</span>
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  maxLength={40}
                  className="mt-1 w-full rounded border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </label>
            </div>
          </div>

          {/* Color Palette */}
          <div>
            <span className="text-[11px] font-medium text-zinc-400 block mb-1.5">Pad Color</span>
            <div className="grid grid-cols-10 gap-1.5">
              {PAD_COLOR_SWATCHES.map((sw) => {
                const selected = bgColor.toLowerCase() === sw.bg.toLowerCase();
                return (
                  <button
                    key={sw.name}
                    type="button"
                    onClick={() => {
                      setBgColor(sw.bg);
                      setTextColor(sw.text);
                    }}
                    title={sw.name}
                    style={{ backgroundColor: sw.bg }}
                    className={`h-6 rounded-sm border cursor-pointer transition-transform ${
                      selected ? 'border-orange-400 ring-2 ring-orange-500 scale-110' : 'border-white/20 hover:scale-105'
                    }`}
                  />
                );
              })}
            </div>
            <div className="mt-2 flex items-center gap-3 text-xs text-zinc-400">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <span>Fill</span>
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="w-6 h-5 rounded border border-zinc-700 bg-transparent cursor-pointer"
                />
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <span>Text</span>
                <input
                  type="color"
                  value={textColor}
                  onChange={(e) => setTextColor(e.target.value)}
                  className="w-6 h-5 rounded border border-zinc-700 bg-transparent cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Audio Source Switcher */}
          <div className="space-y-2 border-t border-zinc-800 pt-3">
            <span className="text-[11px] font-medium text-zinc-400 block">Audio Source</span>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-zinc-950 rounded border border-zinc-800">
              <button
                type="button"
                onClick={() => {
                  setSourceType('synth');
                  setPendingFile(null);
                  setRemoveFile(true);
                }}
                className={`py-1.5 rounded text-xs font-semibold cursor-pointer transition-colors ${
                  sourceType === 'synth' && !pendingFile
                    ? 'bg-orange-500 text-zinc-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Built-In Synth Cue
              </button>
              <button
                type="button"
                onClick={() => setSourceType('file')}
                className={`py-1.5 rounded text-xs font-semibold cursor-pointer transition-colors ${
                  sourceType === 'file' || pendingFile
                    ? 'bg-orange-500 text-zinc-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Local Audio File
              </button>
            </div>

            {sourceType === 'synth' && !pendingFile ? (
              <select
                value={synthPresetId}
                onChange={(e) => setSynthPresetId(e.target.value as SynthPresetId)}
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-100 focus:border-orange-500 focus:outline-none cursor-pointer"
              >
                {SYNTH_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.name} ({preset.category} · {preset.durationSec}s)
                  </option>
                ))}
              </select>
            ) : (
              <div className="flex items-center gap-2 rounded border border-dashed border-zinc-700 bg-zinc-950 p-3">
                <FileAudio className="w-5 h-5 text-orange-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-zinc-200 truncate">
                    {pendingFile
                      ? pendingFile.name
                      : !removeFile && pad.fileName
                      ? pad.fileName
                      : 'No local audio selected'}
                  </p>
                  <p className="text-[11px] text-zinc-500">MP3, WAV, OGG, M4A · Stored offline in browser</p>
                </div>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-orange-500 hover:bg-orange-400 text-zinc-950 text-xs font-bold cursor-pointer shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Browse
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setPendingFile(f);
                      setRemoveFile(false);
                      setSourceType('file');
                      if (!label.trim() || label === 'New Cue') {
                        setLabel(f.name.replace(/\.[^.]+$/, '').slice(0, 26));
                      }
                    }
                  }}
                />
              </div>
            )}
          </div>

          {/* Volume / Loop / Hotkey */}
          <div className="grid grid-cols-3 gap-3 border-t border-zinc-800 pt-3">
            <label className="col-span-1">
              <span className="text-[11px] font-medium text-zinc-400">
                Gain ({Math.round(volume * 100)}%)
              </span>
              <input
                type="range"
                min={0.1}
                max={1.2}
                step={0.05}
                value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="studio-slider w-full mt-2"
              />
            </label>
            <label className="col-span-1">
              <span className="text-[11px] font-medium text-zinc-400">Hotkey (1 key)</span>
              <input
                type="text"
                value={hotkey}
                onChange={(e) => setHotkey(e.target.value.toUpperCase().slice(0, 1))}
                placeholder="e.g. A"
                className="mt-1 w-full rounded border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-center font-mono text-xs text-orange-300 uppercase focus:border-orange-500 focus:outline-none"
              />
            </label>
            <div className="col-span-1 flex items-end pb-1">
              <label className="flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={loop}
                  onChange={(e) => setLoop(e.target.checked)}
                  className="accent-orange-500 w-4 h-4 rounded cursor-pointer"
                />
                Loop Track
              </label>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-zinc-800 bg-[#0B0B0E]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onDelete(pad.id)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded border border-red-900/70 bg-red-950/40 text-red-400 hover:bg-red-900/50 text-xs font-medium cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
            <button
              type="button"
              onClick={() =>
                onPreview({
                  ...pad,
                  label,
                  bgColor,
                  textColor,
                  sourceType,
                  synthPresetId,
                  volume,
                  loop,
                })
              }
              className="flex items-center gap-1 px-2.5 py-1.5 rounded border border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-orange-500 text-xs font-medium cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Test
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded border border-zinc-700 text-zinc-300 hover:bg-zinc-800 text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 rounded bg-orange-500 hover:bg-orange-400 text-zinc-950 text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Pad'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

interface BankManagerModalProps {
  banks: CueBank[];
  onAddBank: (name: string, row: 1 | 2) => void;
  onRenameBank: (id: string, name: string) => void;
  onToggleBankRow: (id: string) => void;
  onDeleteBank: (id: string) => void;
  onClose: () => void;
}

export const BankManagerModal: React.FC<BankManagerModalProps> = ({
  banks,
  onAddBank,
  onRenameBank,
  onToggleBankRow,
  onDeleteBank,
  onClose,
}) => {
  const [newName, setNewName] = useState('');
  const [newRow, setNewRow] = useState<1 | 2>(1);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-lg rounded-lg border border-zinc-700 bg-[#121216] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-[#0B0B0E]">
          <h2 className="font-display text-sm font-bold text-white">Manage Event Banks</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-white p-1 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 max-h-[65vh] overflow-y-auto">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New bank name (e.g. Corporate Awards)"
              className="flex-1 rounded border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white focus:border-orange-500 focus:outline-none"
            />
            <select
              value={newRow}
              onChange={(e) => setNewRow(Number(e.target.value) as 1 | 2)}
              className="rounded border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-200 cursor-pointer"
            >
              <option value={1}>Row 1</option>
              <option value={2}>Row 2</option>
            </select>
            <button
              type="button"
              onClick={() => {
                if (!newName.trim()) return;
                onAddBank(newName.trim(), newRow);
                setNewName('');
              }}
              className="flex items-center gap-1 px-3 py-1.5 rounded bg-orange-500 hover:bg-orange-400 text-zinc-950 text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>

          <div className="divide-y divide-zinc-800 border border-zinc-800 rounded">
            {banks.map((bank) => (
              <div key={bank.id} className="flex items-center gap-2 px-3 py-2 bg-zinc-950/60">
                <input
                  type="text"
                  value={bank.shortLabel}
                  onChange={(e) => onRenameBank(bank.id, e.target.value)}
                  className="flex-1 bg-transparent border border-transparent hover:border-zinc-700 focus:border-orange-500 focus:bg-zinc-900 rounded px-1.5 py-1 text-xs font-semibold text-zinc-100 focus:outline-none"
                />
                <span className="font-mono text-[10px] text-zinc-500 whitespace-nowrap">
                  {bank.pads.length} pads
                </span>
                <button
                  type="button"
                  onClick={() => onToggleBankRow(bank.id)}
                  className="flex items-center gap-1 px-2 py-1 rounded border border-zinc-700 text-[10px] font-mono text-zinc-300 hover:border-orange-500 cursor-pointer"
                  title="Move between Tab Row 1 and Row 2"
                >
                  <ArrowUpDown className="w-3 h-3" />R{bank.row}
                </button>
                <button
                  type="button"
                  disabled={banks.length <= 1}
                  onClick={() => onDeleteBank(bank.id)}
                  className="p-1 text-zinc-500 hover:text-red-400 disabled:opacity-30 cursor-pointer"
                  title="Delete bank"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end px-4 py-3 border-t border-zinc-800 bg-[#0B0B0E]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-orange-500 hover:bg-orange-400 text-zinc-950 text-xs font-bold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

interface OptionsModalProps {
  settings: ShowSettings;
  onUpdate: (patch: Partial<ShowSettings>) => void;
  onClose: () => void;
}

export const OptionsModal: React.FC<OptionsModalProps> = ({ settings, onUpdate, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-md rounded-lg border border-zinc-700 bg-[#121216] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-[#0B0B0E]">
          <h2 className="font-display text-sm font-bold text-white flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-orange-400" />
            Console Options
          </h2>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-white p-1 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 text-xs">
          <div>
            <span className="block font-medium text-zinc-400 mb-1.5">Pad Grid Density</span>
            <div className="grid grid-cols-3 gap-1.5">
              {([6, 8, 10] as const).map((cols) => (
                <button
                  key={cols}
                  type="button"
                  onClick={() => onUpdate({ gridColumns: cols })}
                  className={`py-2 rounded border font-semibold cursor-pointer transition-colors ${
                    settings.gridColumns === cols
                      ? 'bg-orange-500 border-orange-300 text-zinc-950'
                      : 'bg-zinc-950 border-zinc-700 text-zinc-300 hover:border-orange-500'
                  }`}
                >
                  {cols} Columns
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block font-medium text-zinc-400 mb-1.5">Crossfader Response Curve</span>
            <div className="grid grid-cols-3 gap-1.5">
              {(['equal-power', 'linear', 'smooth'] as CrossfadeCurve[]).map((curve) => (
                <button
                  key={curve}
                  type="button"
                  onClick={() => onUpdate({ crossfadeCurve: curve })}
                  className={`py-2 rounded border font-semibold capitalize cursor-pointer transition-colors ${
                    settings.crossfadeCurve === curve
                      ? 'bg-orange-500 border-orange-300 text-zinc-950'
                      : 'bg-zinc-950 border-zinc-700 text-zinc-300 hover:border-orange-500'
                  }`}
                >
                  {curve.replace('-', ' ')}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between py-2 border-t border-zinc-800 cursor-pointer">
            <span className="text-zinc-200 font-medium">Alternate Decks (Auto Crossfade)</span>
            <input
              type="checkbox"
              checked={settings.alternateMode}
              onChange={(e) => onUpdate({ alternateMode: e.target.checked })}
              className="accent-orange-500 w-4 h-4 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between py-2 border-t border-zinc-800 cursor-pointer">
            <span className="text-zinc-200 font-medium">Show Keyboard Hotkey Badges</span>
            <input
              type="checkbox"
              checked={settings.showHotkeys}
              onChange={(e) => onUpdate({ showHotkeys: e.target.checked })}
              className="accent-orange-500 w-4 h-4 cursor-pointer"
            />
          </label>
        </div>

        <div className="flex justify-end px-4 py-3 border-t border-zinc-800 bg-[#0B0B0E]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-orange-500 hover:bg-orange-400 text-zinc-950 text-xs font-bold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

interface HelpModalProps {
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ onClose }) => {
  const shortcuts = [
    ['Click Pad', 'Fire cue instantly (or toggle fade-out if active)'],
    ['Right-Click Pad', 'Open Pad Inspector to rename, color, or upload audio'],
    ['Drag & Drop File', 'Drop MP3/WAV/OGG/M4A straight onto any pad'],
    ['Space', 'Pause / Resume active decks'],
    ['Escape', 'Fade out and stop all active decks'],
    ['[  /  ]', 'Nudge crossfader toward Deck A / Deck B'],
    ['1–0, Q–P, A–L, Z', 'Trigger bound hotkeys in the active bank'],
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-md rounded-lg border border-zinc-700 bg-[#121216] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-[#0B0B0E]">
          <h2 className="font-display text-sm font-bold text-white flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-orange-400" />
            Operator Guide &amp; Shortcuts
          </h2>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-white p-1 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="divide-y divide-zinc-800 border border-zinc-800 rounded text-xs">
            {shortcuts.map(([key, desc]) => (
              <div key={key} className="flex items-center justify-between gap-3 px-3 py-2 bg-zinc-950/60">
                <span className="font-mono font-semibold text-orange-400 whitespace-nowrap">{key}</span>
                <span className="text-zinc-300 text-right">{desc}</span>
              </div>
            ))}
          </div>

          <p className="text-xs text-zinc-400 leading-relaxed">
            Install PulsePad DJ using the <strong className="text-orange-400">Install App</strong> button in the top bar (or your browser&apos;s address bar install icon) to launch it in a dedicated offline desktop window.
          </p>
        </div>

        <div className="flex justify-end px-4 py-3 border-t border-zinc-800 bg-[#0B0B0E]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-orange-500 hover:bg-orange-400 text-zinc-950 text-xs font-bold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
