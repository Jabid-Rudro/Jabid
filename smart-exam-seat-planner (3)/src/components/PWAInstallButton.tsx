import { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#E5B85A] hover:bg-[#F4CF7B] text-[#090B10] rounded-2xl border border-[#E5B85A] hover:border-[#FDE68A] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#F4CF7B] border border-[#E5B85A]/50 bg-[#E5B85A]/15 hover:bg-[#E5B85A]/25 hover:border-[#F4CF7B]/70 rounded-2xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Install App</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#12151F] border border-zinc-700 p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-base font-bold text-white">
                  Install on iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors cursor-pointer"
                  aria-label="Close install instructions"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2.5 text-sm text-zinc-300">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#E5B85A]/15 text-[#F4CF7B] border border-[#E5B85A]/40 shrink-0">
                    1
                  </span>
                  <span>
                    Tap the <strong className="text-white inline-flex items-center gap-1"><Share className="w-3.5 h-3.5 text-[#E5B85A]" /> Share</strong> button in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#E5B85A]/15 text-[#F4CF7B] border border-[#E5B85A]/40 shrink-0">
                    2
                  </span>
                  <span>
                    Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-xl bg-[#E5B85A] hover:bg-[#F4CF7B] py-2.5 text-xs font-semibold text-[#090B10] transition-colors cursor-pointer"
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
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#12151F] border border-orange-400/50 px-3.5 py-2 text-xs font-medium text-orange-300 shadow-xl no-print"
    >
      <WifiOff className="w-3.5 h-3.5 text-orange-400 shrink-0" />
      <span>Offline Mode — Cached view active</span>
    </div>
  );
}
