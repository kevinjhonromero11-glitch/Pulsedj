import React, { useEffect, useRef, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface MenuBarProps {
  showName: string;
  editMode: boolean;
  showHotkeys: boolean;
  gridColumns: 6 | 8 | 10;
  onNewShow: () => void;
  onImportShow: (file: File) => void;
  onSaveNow: () => void;
  onExportShow: () => void;
  onResetDemo: () => void;
  onToggleEditMode: () => void;
  onAddPad: () => void;
  onOpenBanks: () => void;
  onOpenOptions: () => void;
  onOpenHelp: () => void;
  onGridColumnsChange: (cols: 6 | 8 | 10) => void;
  onToggleHotkeys: () => void;
}

type OpenMenu = 'file' | 'edit' | 'help' | null;

export const MenuBar: React.FC<MenuBarProps> = ({
  showName,
  editMode,
  showHotkeys,
  gridColumns,
  onNewShow,
  onImportShow,
  onSaveNow,
  onExportShow,
  onResetDemo,
  onToggleEditMode,
  onAddPad,
  onOpenBanks,
  onOpenOptions,
  onOpenHelp,
  onGridColumnsChange,
  onToggleHotkeys,
}) => {
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const itemClass =
    'w-full text-left px-3 py-1.5 text-xs text-zinc-200 hover:bg-orange-500 hover:text-zinc-950 font-medium transition-colors flex items-center justify-between gap-4 cursor-pointer';

  return (
    <header
      ref={barRef}
      className="h-10 bg-[#09090B] border-b border-zinc-800 px-3 flex items-center justify-between gap-4 shrink-0 relative z-40"
    >
      {/* Left: Brand Icon + Wordmark + Desktop File/Edit/Help Menus */}
      <div className="flex items-center gap-4 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <img
            src="/assets/aistudio/image_3e299876.png"
            alt="PulsePad DJ Icon"
            className="w-6 h-6 rounded object-contain shrink-0"
            referrerPolicy="no-referrer"
          />
          <span className="font-display text-sm font-extrabold tracking-tight text-white whitespace-nowrap shrink-0">
            PulsePad <span className="text-orange-500">DJ</span>
          </span>
        </div>

        <nav className="flex items-center gap-1" aria-label="Application menu">
          {/* FILE MENU */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'file' ? null : 'file')}
              onMouseEnter={() => openMenu && setOpenMenu('file')}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                openMenu === 'file'
                  ? 'bg-orange-500 text-zinc-950'
                  : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              File
            </button>
            {openMenu === 'file' && (
              <div className="absolute left-0 top-full mt-1 w-52 rounded border border-zinc-700 bg-[#141418] py-1 shadow-2xl z-50">
                <button
                  type="button"
                  className={itemClass}
                  onClick={() => {
                    setOpenMenu(null);
                    onNewShow();
                  }}
                >
                  <span>New Blank Show</span>
                </button>
                <button
                  type="button"
                  className={itemClass}
                  onClick={() => {
                    setOpenMenu(null);
                    fileInputRef.current?.click();
                  }}
                >
                  <span>Load Show (.json)</span>
                </button>
                <div className="my-1 border-t border-zinc-800" />
                <button
                  type="button"
                  className={itemClass}
                  onClick={() => {
                    setOpenMenu(null);
                    onSaveNow();
                  }}
                >
                  <span>Save Show</span>
                  <span className="font-mono text-[10px] opacity-65">Ctrl+S</span>
                </button>
                <button
                  type="button"
                  className={itemClass}
                  onClick={() => {
                    setOpenMenu(null);
                    onExportShow();
                  }}
                >
                  <span>Export Show (.json)</span>
                </button>
                <div className="my-1 border-t border-zinc-800" />
                <button
                  type="button"
                  className={itemClass}
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenOptions();
                  }}
                >
                  <span>Options</span>
                </button>
                <button
                  type="button"
                  className={itemClass}
                  onClick={() => {
                    setOpenMenu(null);
                    onResetDemo();
                  }}
                >
                  <span>Restore Demo Show</span>
                </button>
              </div>
            )}
          </div>

          {/* EDIT MENU */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'edit' ? null : 'edit')}
              onMouseEnter={() => openMenu && setOpenMenu('edit')}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                openMenu === 'edit'
                  ? 'bg-orange-500 text-zinc-950'
                  : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              Edit
            </button>
            {openMenu === 'edit' && (
              <div className="absolute left-0 top-full mt-1 w-52 rounded border border-zinc-700 bg-[#141418] py-1 shadow-2xl z-50">
                <button
                  type="button"
                  className={itemClass}
                  onClick={() => {
                    setOpenMenu(null);
                    onToggleEditMode();
                  }}
                >
                  <span>{editMode ? 'Exit Edit Mode' : 'Edit Pads Mode'}</span>
                </button>
                <button
                  type="button"
                  className={itemClass}
                  onClick={() => {
                    setOpenMenu(null);
                    onAddPad();
                  }}
                >
                  <span>Add Cue Pad</span>
                </button>
                <button
                  type="button"
                  className={itemClass}
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenBanks();
                  }}
                >
                  <span>Manage Event Banks</span>
                </button>
                <div className="my-1 border-t border-zinc-800" />
                <div className="px-3 py-1 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
                  Grid Columns
                </div>
                {([6, 8, 10] as const).map((cols) => (
                  <button
                    key={cols}
                    type="button"
                    className={itemClass}
                    onClick={() => {
                      setOpenMenu(null);
                      onGridColumnsChange(cols);
                    }}
                  >
                    <span>{cols} Columns</span>
                    {gridColumns === cols && <span className="font-mono text-[10px]">✓</span>}
                  </button>
                ))}
                <div className="my-1 border-t border-zinc-800" />
                <button
                  type="button"
                  className={itemClass}
                  onClick={() => {
                    setOpenMenu(null);
                    onToggleHotkeys();
                  }}
                >
                  <span>Show Hotkey Badges</span>
                  {showHotkeys && <span className="font-mono text-[10px]">✓</span>}
                </button>
              </div>
            )}
          </div>

          {/* HELP MENU */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'help' ? null : 'help')}
              onMouseEnter={() => openMenu && setOpenMenu('help')}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                openMenu === 'help'
                  ? 'bg-orange-500 text-zinc-950'
                  : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              Help
            </button>
            {openMenu === 'help' && (
              <div className="absolute left-0 top-full mt-1 w-52 rounded border border-zinc-700 bg-[#141418] py-1 shadow-2xl z-50">
                <button
                  type="button"
                  className={itemClass}
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenHelp();
                  }}
                >
                  <span>Keyboard Shortcuts</span>
                </button>
                <button
                  type="button"
                  className={itemClass}
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenHelp();
                  }}
                >
                  <span>Audio Upload Tips</span>
                </button>
              </div>
            )}
          </div>
        </nav>

        <span className="hidden lg:inline text-xs text-zinc-500 truncate border-l border-zinc-800 pl-3">
          {showName}
        </span>
      </div>

      {/* Right: Edit Pad Action + Add Pad + PWA Install */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onAddPad}
          className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded border border-zinc-700 bg-zinc-900 text-xs font-medium text-zinc-200 hover:border-orange-500 hover:text-orange-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title="Add a new cue pad to the current bank"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Pad
        </button>

        <button
          type="button"
          onClick={onToggleEditMode}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            editMode
              ? 'bg-orange-500 text-zinc-950'
              : 'border border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-orange-500 hover:text-orange-300'
          }`}
          title="Toggle Edit Mode to click any pad to customize color, hotkey, or upload audio"
        >
          <Pencil className="w-3 h-3" />
          {editMode ? 'Editing Pads' : 'Edit Mode'}
        </button>

        <PWAInstallButton />
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImportShow(f);
          e.target.value = '';
        }}
      />
    </header>
  );
};
