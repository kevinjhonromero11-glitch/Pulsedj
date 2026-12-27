import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex items-center gap-1.5 rounded bg-orange-500 px-3 py-1 text-xs font-semibold text-zinc-950 hover:bg-orange-400 active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
        title="Install PulsePad DJ as a standalone desktop app"
      >
        <Download className="w-3.5 h-3.5" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="flex items-center gap-1.5 rounded border border-orange-500/60 bg-orange-500/10 px-2.5 py-1 text-xs font-semibold text-orange-300 hover:bg-orange-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Install App
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-sm rounded-lg border border-zinc-700 bg-zinc-900 p-5 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-white">Install PulsePad DJ</h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="text-zinc-400 hover:text-white p-1"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-3 text-sm text-zinc-300 leading-relaxed">
                1. Tap the <strong className="text-orange-400">Share</strong> button in Safari.
                <br />
                2. Select <strong className="text-orange-400">Add to Home Screen</strong>.
                <br />
                3. Launch offline directly from your screen.
              </p>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-4 w-full rounded bg-orange-500 py-2 text-xs font-bold text-zinc-950 hover:bg-orange-400 transition-colors cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-3 left-3 z-50 flex items-center gap-2 rounded border border-orange-500/60 bg-zinc-950/95 px-3 py-1.5 text-xs font-medium text-orange-300 shadow-lg">
      <WifiOff className="w-3.5 h-3.5 text-orange-400" />
      Offline Mode — Local cues &amp; audio ready
    </div>
  );
};
