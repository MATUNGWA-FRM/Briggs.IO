import React, { useState } from 'react';
import { AppWindow, Check, Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showBrowserGuide, setShowBrowserGuide] = useState(false);

  if (variant === 'compact') {
    if (isInstalled) return null;

    if (isInstallable) {
      return (
        <button
          type="button"
          onClick={install}
          className="px-2 py-1 text-xs font-medium text-[#00E599] hover:text-white bg-[#12151E] border border-[#00E599]/40 hover:border-[#00E599] rounded-sm flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
          title="Install Brigg.AI as a standalone app window"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Install App</span>
        </button>
      );
    }

    if (isIOS) {
      return (
        <>
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="px-2 py-1 text-xs font-medium text-slate-300 hover:text-white bg-[#12151E] border border-[#1E2330] hover:border-[#2C3448] rounded-sm flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
            title="Add Brigg.AI to Home Screen as a standalone app"
          >
            <Download className="w-3.5 h-3.5 text-[#9D7BFF]" />
            <span className="hidden xl:inline">Install</span>
          </button>

          {showIOSGuide && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Install Brigg.AI on iOS"
            >
              <div className="w-full max-w-sm rounded-sm border border-[#1E2330] bg-[#0C0E14] p-5 space-y-3 text-xs shadow-2xl">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold text-slate-100">
                    Install Brigg.AI Standalone
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowIOSGuide(false)}
                    className="p-1 text-slate-400 hover:text-slate-100"
                    aria-label="Close install instructions"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-slate-300 leading-relaxed">
                  1. Tap <strong className="text-slate-100">Share</strong> in Safari&apos;s toolbar.
                  <br />
                  2. Tap <strong className="text-slate-100">Add to Home Screen</strong> so Brigg.AI launches in a standalone window without browser tabs.
                </p>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="w-full py-1.5 rounded-sm bg-[#7C5CFF] hover:bg-[#6D4AFF] text-white font-medium"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </>
      );
    }

    return null;
  }

  return (
    <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <AppWindow className="w-3.5 h-3.5 text-[#9D7BFF] shrink-0" />
            <h4 className="font-display font-semibold text-slate-100">
              Standalone App Mode (PWA)
            </h4>
          </div>
          <p className="text-[11px] text-slate-400">
            {isInstalled
              ? 'Running in standalone app window without browser tabs or address bar.'
              : 'Install Brigg.AI to your desktop or home screen to launch in a dedicated standalone window.'}
          </p>
        </div>

        {isInstalled ? (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#00E599] shrink-0">
            <Check className="w-3.5 h-3.5" />
            Standalone Active
          </span>
        ) : isInstallable ? (
          <button
            type="button"
            onClick={install}
            className="px-3 py-1.5 rounded-sm bg-[#7C5CFF] hover:bg-[#6D4AFF] text-white font-mono text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Install Standalone App
          </button>
        ) : isIOS ? (
          <button
            type="button"
            onClick={() => setShowIOSGuide((v) => !v)}
            className="px-3 py-1.5 rounded-sm border border-[#7C5CFF]/50 bg-[#7C5CFF]/15 text-[#C4B5FD] font-mono text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0"
          >
            <Share className="w-3.5 h-3.5" />
            iOS Add to Home Screen
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowBrowserGuide((v) => !v)}
            className="px-3 py-1.5 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#7C5CFF]/50 text-slate-200 font-mono text-[11px] inline-flex items-center gap-1.5 shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-[#9D7BFF]" />
            How to Install
          </button>
        )}
      </div>

      {isIOS && showIOSGuide && !isInstalled && (
        <div className="p-2.5 rounded-sm border border-[#1E2330] bg-[#0C0E14] text-[11px] text-slate-300 leading-relaxed">
          Tap <strong className="text-slate-100">Share</strong> in Safari and choose{' '}
          <strong className="text-slate-100">Add to Home Screen</strong> to open Brigg.AI without browser chrome.
        </div>
      )}

      {!isIOS && !isInstallable && showBrowserGuide && !isInstalled && (
        <div className="p-2.5 rounded-sm border border-[#1E2330] bg-[#0C0E14] text-[11px] text-slate-300 leading-relaxed">
          In Chrome or Android, open the app directly in its top-level HTTPS tab (not inside a preview iframe) and tap{' '}
          <strong className="text-slate-100">Install app</strong> / <strong className="text-slate-100">Add to Home screen</strong> in the browser menu.
        </div>
      )}
    </div>
  );
};
