import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { audioEngine } from './audio/audioEngine';
import { createDefaultShow } from './data/defaultBanks';
import { deleteAudioBlob, saveAudioBlob } from './storage/indexedDb';
import {
  exportShowAsJson,
  loadShowFromStorage,
  parseImportedShowFile,
  saveShowToStorage,
} from './storage/showStorage';
import {
  CrossfadeCurve,
  CueBank,
  CuePad,
  DeckId,
  DeckRuntime,
  ShowData,
  ShowSettings,
} from './types/soundboard';
import { MenuBar } from './components/MenuBar';
import { TransportBay } from './components/TransportBay';
import { BankTabs } from './components/BankTabs';
import { CuePadGrid } from './components/CuePadGrid';
import { BankManagerModal, HelpModal, OptionsModal, PadInspectorModal } from './components/Modals';
import { OfflineIndicator } from './components/PWAInstallButton';

const INITIAL_DECK = (deckId: DeckId): DeckRuntime => ({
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
});

export default function App() {
  const [show, setShow] = useState<ShowData>(() => loadShowFromStorage());
  const [decks, setDecks] = useState<{ A: DeckRuntime; B: DeckRuntime }>({
    A: INITIAL_DECK('A'),
    B: INITIAL_DECK('B'),
  });
  const [crossfade, setCrossfade] = useState(-1);
  const [editingPad, setEditingPad] = useState<CuePad | null>(null);
  const [showBankManager, setShowBankManager] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const pushToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Persist show state locally on change
  useEffect(() => {
    saveShowToStorage(show);
  }, [show]);

  // Sync volume and crossfade curve with Web Audio engine
  useEffect(() => {
    audioEngine.setMasterVolume(show.settings.masterVolume);
  }, [show.settings.masterVolume]);

  useEffect(() => {
    audioEngine.setCrossfadeCurve(show.settings.crossfadeCurve);
  }, [show.settings.crossfadeCurve]);

  // Subscribe to deck changes + smooth timer polling when playing
  useEffect(() => {
    const unsub = audioEngine.subscribe((snap) => setDecks(snap));
    return unsub;
  }, []);

  useEffect(() => {
    const active =
      (decks.A.isPlaying && !decks.A.isPaused) || (decks.B.isPlaying && !decks.B.isPaused);
    if (!active) return;

    const id = window.setInterval(() => {
      setDecks(audioEngine.getDeckSnapshots());
    }, 100);

    return () => window.clearInterval(id);
  }, [decks.A.isPlaying, decks.A.isPaused, decks.B.isPlaying, decks.B.isPaused]);

  const activeBank: CueBank = useMemo(() => {
    return (
      show.banks.find((b) => b.id === show.settings.activeBankId) ?? show.banks[0]
    );
  }, [show.banks, show.settings.activeBankId]);

  const updateSettings = useCallback((patch: Partial<ShowSettings>) => {
    setShow((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const handleTriggerPad = useCallback(
    async (pad: CuePad) => {
      try {
        await audioEngine.triggerPad(pad, activeBank.id, {
          alternateMode: show.settings.alternateMode,
          fadeInSec: show.settings.fadeInSec,
          fadeOutSec: show.settings.fadeOutSec,
          onCrossfadeUpdate: (val) => setCrossfade(val),
        });
      } catch {
        pushToast(`Unable to play "${pad.label}". Check audio file format.`);
      }
    },
    [activeBank.id, show.settings.alternateMode, show.settings.fadeInSec, show.settings.fadeOutSec, pushToast]
  );

  const handleCrossfadeChange = useCallback((val: number) => {
    setCrossfade(val);
    audioEngine.setCrossfade(val);
  }, []);

  const handleAutoFadeToDeck = useCallback(
    (deck: DeckId) => {
      const target = deck === 'A' ? -1 : 1;
      const dur = Math.max(0.4, show.settings.fadeInSec);
      audioEngine.animateCrossfadeTo(target, dur, (val) => setCrossfade(val));
    },
    [show.settings.fadeInSec]
  );

  const handleStopAll = useCallback(() => {
    audioEngine.stopAll(show.settings.fadeOutSec);
  }, [show.settings.fadeOutSec]);

  const handleStopDeck = useCallback(
    (deck: DeckId) => {
      audioEngine.stopDeck(deck, show.settings.fadeOutSec);
    },
    [show.settings.fadeOutSec]
  );

  const handlePauseToggle = useCallback(() => {
    audioEngine.togglePauseAll();
  }, []);

  const handleSeekDeck = useCallback((deck: DeckId, ratio: number) => {
    audioEngine.seekDeck(deck, ratio);
  }, []);

  // Keyboard shortcuts for live event operators
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveShowToStorage(show);
        pushToast('Show saved locally for offline playback');
        return;
      }

      if (isTyping || editingPad || showBankManager || showOptions || showHelp) return;

      if (e.code === 'Space') {
        e.preventDefault();
        handlePauseToggle();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleStopAll();
      } else if (e.key === '[') {
        handleCrossfadeChange(Math.max(-1, crossfade - 0.15));
      } else if (e.key === ']') {
        handleCrossfadeChange(Math.min(1, crossfade + 0.15));
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const keyUpper = e.key.toUpperCase();
        const match = activeBank.pads.find((p) => p.hotkey?.toUpperCase() === keyUpper);
        if (match) {
          e.preventDefault();
          void handleTriggerPad(match);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeBank.pads,
    crossfade,
    editingPad,
    handleCrossfadeChange,
    handlePauseToggle,
    handleStopAll,
    handleTriggerPad,
    pushToast,
    show,
    showBankManager,
    showHelp,
    showOptions,
  ]);

  const handleSavePad = useCallback(
    async (updated: CuePad, pendingFile?: File | null, removeFile?: boolean) => {
      let nextPad = { ...updated };

      if (pendingFile) {
        const blobKey = `audio-${updated.id}-${Date.now()}`;
        await saveAudioBlob(blobKey, pendingFile);
        if (updated.audioBlobKey) {
          await deleteAudioBlob(updated.audioBlobKey);
          audioEngine.invalidateBlobCache(updated.audioBlobKey);
        }
        let duration = updated.durationSec;
        try {
          duration = await audioEngine.decodeDuration(pendingFile);
        } catch {
          // fallback if browser metadata lags
        }
        nextPad = {
          ...nextPad,
          sourceType: 'file',
          audioBlobKey: blobKey,
          fileName: pendingFile.name,
          durationSec: duration,
        };
      } else if (removeFile && updated.audioBlobKey) {
        await deleteAudioBlob(updated.audioBlobKey);
        audioEngine.invalidateBlobCache(updated.audioBlobKey);
        nextPad = {
          ...nextPad,
          sourceType: 'synth',
          audioBlobKey: undefined,
          fileName: undefined,
        };
      }

      setShow((prev) => ({
        ...prev,
        banks: prev.banks.map((b) =>
          b.id === activeBank.id
            ? {
                ...b,
                pads: b.pads.some((p) => p.id === nextPad.id)
                  ? b.pads.map((p) => (p.id === nextPad.id ? nextPad : p))
                  : [...b.pads, nextPad],
              }
            : b
        ),
      }));
      pushToast(`Saved "${nextPad.label}"`);
    },
    [activeBank.id, pushToast]
  );

  const handleDropAudioFile = useCallback(
    async (pad: CuePad, file: File) => {
      const cleanedLabel = file.name.replace(/\.[^.]+$/, '').slice(0, 26);
      await handleSavePad(
        {
          ...pad,
          label: cleanedLabel || pad.label,
          sourceType: 'file',
        },
        file,
        false
      );
      pushToast(`Loaded "${file.name}" onto pad`);
    },
    [handleSavePad, pushToast]
  );

  const handleDeletePad = useCallback(
    (padId: string) => {
      const target = activeBank.pads.find((p) => p.id === padId);
      if (target?.audioBlobKey) {
        void deleteAudioBlob(target.audioBlobKey);
        audioEngine.invalidateBlobCache(target.audioBlobKey);
      }
      setShow((prev) => ({
        ...prev,
        banks: prev.banks.map((b) =>
          b.id === activeBank.id ? { ...b, pads: b.pads.filter((p) => p.id !== padId) } : b
        ),
      }));
      setEditingPad(null);
      pushToast('Cue pad deleted');
    },
    [activeBank.id, activeBank.pads, pushToast]
  );

  const handleAddPad = useCallback(() => {
    const newPad: CuePad = {
      id: `pad-${Date.now()}`,
      label: 'New Cue',
      bgColor: '#F97316',
      textColor: '#18181B',
      sourceType: 'synth',
      synthPresetId: 'host_intro_stab',
      durationSec: 5,
      volume: 0.85,
      loop: false,
    };
    setEditingPad(newPad);
  }, []);

  const handleAddBank = useCallback(
    (name: string, row: 1 | 2) => {
      const id = `bank-${Date.now()}`;
      const newBank: CueBank = {
        id,
        name: name.toUpperCase(),
        shortLabel: name.toUpperCase().slice(0, 18),
        row,
        pads: [],
      };
      setShow((prev) => ({
        ...prev,
        settings: { ...prev.settings, activeBankId: id },
        banks: [...prev.banks, newBank],
      }));
      pushToast(`Added bank "${newBank.shortLabel}"`);
    },
    [pushToast]
  );

  const handleRenameBank = useCallback((id: string, name: string) => {
    setShow((prev) => ({
      ...prev,
      banks: prev.banks.map((b) =>
        b.id === id ? { ...b, name: name.toUpperCase(), shortLabel: name.toUpperCase() } : b
      ),
    }));
  }, []);

  const handleToggleBankRow = useCallback((id: string) => {
    setShow((prev) => ({
      ...prev,
      banks: prev.banks.map((b) => (b.id === id ? { ...b, row: b.row === 1 ? 2 : 1 } : b)),
    }));
  }, []);

  const handleDeleteBank = useCallback(
    (id: string) => {
      setShow((prev) => {
        if (prev.banks.length <= 1) return prev;
        const remaining = prev.banks.filter((b) => b.id !== id);
        return {
          ...prev,
          settings: {
            ...prev.settings,
            activeBankId: prev.settings.activeBankId === id ? remaining[0].id : prev.settings.activeBankId,
          },
          banks: remaining,
        };
      });
    },
    []
  );

  const handleNewShow = useCallback(() => {
    audioEngine.stopAll(0);
    const id = `bank-${Date.now()}`;
    setShow({
      version: 1,
      showName: 'Untitled Event Show',
      updatedAt: new Date().toISOString(),
      settings: {
        ...show.settings,
        activeBankId: id,
      },
      banks: [
        {
          id,
          name: 'MAIN BANK',
          shortLabel: 'MAIN BANK',
          row: 1,
          pads: [],
        },
      ],
    });
    pushToast('Created new blank show');
  }, [pushToast, show.settings]);

  const handleImportShow = useCallback(
    async (file: File) => {
      try {
        const imported = await parseImportedShowFile(file);
        audioEngine.stopAll(0);
        setShow(imported);
        pushToast(`Loaded show "${imported.showName}"`);
      } catch {
        pushToast('Failed to load show JSON file');
      }
    },
    [pushToast]
  );

  const handleResetDemo = useCallback(() => {
    audioEngine.stopAll(0);
    const fresh = createDefaultShow();
    setShow(fresh);
    pushToast('Restored default PulsePad DJ event show');
  }, [pushToast]);

  const isAnyPaused = decks.A.isPaused || decks.B.isPaused;

  return (
    <div className="h-screen w-screen flex flex-col bg-[#09090B] text-zinc-100 overflow-hidden">
      <MenuBar
        showName={show.showName}
        editMode={show.settings.editMode}
        showHotkeys={show.settings.showHotkeys}
        gridColumns={show.settings.gridColumns}
        onNewShow={handleNewShow}
        onImportShow={handleImportShow}
        onSaveNow={() => {
          saveShowToStorage(show);
          pushToast('Show saved locally');
        }}
        onExportShow={() => {
          exportShowAsJson(show);
          pushToast('Show exported as JSON');
        }}
        onResetDemo={handleResetDemo}
        onToggleEditMode={() => updateSettings({ editMode: !show.settings.editMode })}
        onAddPad={handleAddPad}
        onOpenBanks={() => setShowBankManager(true)}
        onOpenOptions={() => setShowOptions(true)}
        onOpenHelp={() => setShowHelp(true)}
        onGridColumnsChange={(cols) => updateSettings({ gridColumns: cols })}
        onToggleHotkeys={() => updateSettings({ showHotkeys: !show.settings.showHotkeys })}
      />

      <TransportBay
        deckA={decks.A}
        deckB={decks.B}
        crossfade={crossfade}
        settings={show.settings}
        isAnyPaused={isAnyPaused}
        onCrossfadeChange={handleCrossfadeChange}
        onAutoFadeToDeck={handleAutoFadeToDeck}
        onVolumeChange={(v) => updateSettings({ masterVolume: v })}
        onToggleAlternate={() => updateSettings({ alternateMode: !show.settings.alternateMode })}
        onFadeInChange={(sec) => updateSettings({ fadeInSec: sec })}
        onFadeOutChange={(sec) => updateSettings({ fadeOutSec: sec })}
        onCurveChange={(curve: CrossfadeCurve) => updateSettings({ crossfadeCurve: curve })}
        onStopAll={handleStopAll}
        onStopDeck={handleStopDeck}
        onPauseToggle={handlePauseToggle}
        onSeekDeck={handleSeekDeck}
      />

      <BankTabs
        banks={show.banks}
        activeBankId={activeBank.id}
        onSelectBank={(id) => updateSettings({ activeBankId: id })}
        onManageBanks={() => setShowBankManager(true)}
      />

      <CuePadGrid
        pads={activeBank.pads}
        gridColumns={show.settings.gridColumns}
        editMode={show.settings.editMode}
        showHotkeys={show.settings.showHotkeys}
        deckA={decks.A}
        deckB={decks.B}
        onTriggerPad={handleTriggerPad}
        onEditPad={(pad) => setEditingPad(pad)}
        onDropAudioFile={handleDropAudioFile}
        onAddPad={handleAddPad}
      />

      {editingPad && (
        <PadInspectorModal
          pad={editingPad}
          onSave={handleSavePad}
          onDelete={handleDeletePad}
          onPreview={handleTriggerPad}
          onClose={() => setEditingPad(null)}
        />
      )}

      {showBankManager && (
        <BankManagerModal
          banks={show.banks}
          onAddBank={handleAddBank}
          onRenameBank={handleRenameBank}
          onToggleBankRow={handleToggleBankRow}
          onDeleteBank={handleDeleteBank}
          onClose={() => setShowBankManager(false)}
        />
      )}

      {showOptions && (
        <OptionsModal
          settings={show.settings}
          onUpdate={updateSettings}
          onClose={() => setShowOptions(false)}
        />
      )}

      {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}

      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 rounded border border-orange-500/70 bg-zinc-950/95 px-3.5 py-2 text-xs font-semibold text-orange-300 shadow-2xl"
        >
          {toast}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
