import React, { useEffect, useRef, useState } from 'react';
import { Bell, BrainCircuit, Check, Moon, Palette, Search, Settings, ShieldAlert, Sun } from 'lucide-react';
import { extractSolanaCaFromInput } from '../shared/executionConfig';
import { getThemeModeMeta, THEME_MODE_METAS, type ThemeMode } from '../shared/themeConfig';
import type { BriggMode, Horizon } from '../shared/types';
import { PWAInstallButton } from './PWAInstallButton';

interface TopBarProps {
  mode: BriggMode;
  onModeChange: (m: BriggMode) => void;
  horizon: Horizon;
  onHorizonChange: (h: Horizon) => void;
  activeView: 'TERMINAL' | 'MODEL_CENTER';
  onViewChange: (v: 'TERMINAL' | 'MODEL_CENTER') => void;
  onTokenSearch: (queryOrAddress: string) => void;
  unreadAlertsCount: number;
  activeBuyBarCount: number;
  onOpenAlerts: () => void;
  onOpenSettings: () => void;
  dataStatus: string;
  streaming: boolean;
  themeMode?: ThemeMode;
  onCycleThemeMode?: () => void;
}

const HORIZONS: Horizon[] = ['4M', '15M', '1H', '4H', '24H'];

export const TopBar: React.FC<TopBarProps> = ({
  mode,
  onModeChange,
  horizon,
  onHorizonChange,
  activeView,
  onViewChange,
  onTokenSearch,
  unreadAlertsCount,
  activeBuyBarCount,
  onOpenAlerts,
  onOpenSettings,
  dataStatus,
  streaming,
  themeMode = 'dark',
  onCycleThemeMode,
}) => {
  const [searchInput, setSearchInput] = useState('');
  const [detectedCaBadge, setDetectedCaBadge] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastAutoLoadedCaRef = useRef<string>('');
  const badgeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (badgeTimerRef.current) window.clearTimeout(badgeTimerRef.current);
    };
  }, []);

  const triggerCaAutoLoad = (rawValue: string) => {
    const ca = extractSolanaCaFromInput(rawValue);
    if (ca && ca !== lastAutoLoadedCaRef.current) {
      lastAutoLoadedCaRef.current = ca;
      setSearchInput(ca);
      setDetectedCaBadge(true);
      if (badgeTimerRef.current) window.clearTimeout(badgeTimerRef.current);
      badgeTimerRef.current = window.setTimeout(() => setDetectedCaBadge(false), 2200);
      onTokenSearch(ca);
      return true;
    }
    return false;
  };

  const handleInputChange = (val: string) => {
    setSearchInput(val);
    triggerCaAutoLoad(val);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData?.getData('text') || '';
    if (pasted && triggerCaAutoLoad(pasted)) {
      e.preventDefault();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      const ca = extractSolanaCaFromInput(searchInput);
      onTokenSearch(ca || searchInput.trim());
    }
  };

  const totalNotificationCount = unreadAlertsCount + activeBuyBarCount;
  const activeThemeMeta = getThemeModeMeta(themeMode);
  const nextThemeMeta =
    THEME_MODE_METAS[
      (THEME_MODE_METAS.findIndex((m) => m.id === themeMode) + 1) % THEME_MODE_METAS.length
    ];

  return (
    <header className="h-12 border-b border-[#1E2330] bg-[#0C0E14] px-3 flex items-center justify-between gap-3 shrink-0">
      {/* Brand Zone — Padre Terminal Styling */}
      <div data-tutorial-target="top-bar-brand" className="flex items-center gap-4 shrink-0">
        <button
          type="button"
          onClick={() => onViewChange('TERMINAL')}
          className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#7C5CFF] rounded"
        >
          <span className="w-6 h-6 rounded bg-[#7C5CFF]/20 border border-[#7C5CFF]/60 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#C4B5FD]" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M4 17L10 11L14 15L20 7" />
              <path d="M15 7H20V12" />
            </svg>
          </span>
          <div className="flex flex-col leading-none">
            <span className="font-display text-sm font-bold tracking-tight text-slate-100">
              Brigg<span className="text-[#9D7BFF]">.AI</span>
            </span>
          </div>
        </button>

        <nav className="hidden md:flex items-center gap-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => onViewChange('TERMINAL')}
            className={`whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-sm transition-colors ${
              activeView === 'TERMINAL'
                ? 'bg-[#171B26] text-slate-100 border border-[#282F42]'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            Terminal
          </button>
          <button
            type="button"
            data-tutorial-target="top-bar-ml-btn"
            onClick={() => onViewChange('MODEL_CENTER')}
            className={`whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-sm flex items-center gap-1.5 transition-colors ${
              activeView === 'MODEL_CENTER'
                ? 'bg-[#171B26] text-slate-100 border border-[#282F42]'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <BrainCircuit className="w-3.5 h-3.5 text-[#9D7BFF]" />
            ML Center
          </button>
        </nav>
      </div>

      {/* Controls: Search with CA Auto-Detect, Chain, Mode, Horizon */}
      <div className="flex items-center gap-2 flex-1 justify-center max-w-4xl min-w-0">
        <form onSubmit={handleSubmit} data-tutorial-target="top-bar-search" className="relative flex-1 max-w-md min-w-[160px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={searchInput}
            onChange={(e) => handleInputChange(e.target.value)}
            onPaste={handlePaste}
            placeholder="Search token or paste Solana CA... (/)"
            className="w-full bg-[#07080C] border border-[#1E2330] rounded-sm pl-8 pr-20 py-1 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#7C5CFF] font-mono"
          />
          {detectedCaBadge && (
            <span className="absolute right-10 top-1/2 -translate-y-1/2 inline-flex items-center gap-0.5 text-[9px] font-mono font-semibold text-[#00E599] pointer-events-none">
              <Check className="w-2.5 h-2.5" />
              CA
            </span>
          )}
          <button
            type="submit"
            className="absolute right-1 top-1/2 -translate-y-1/2 px-2 py-0.5 text-[10px] font-mono font-semibold bg-[#171B26] hover:bg-[#23293A] text-[#C4B5FD] border border-[#282F42] rounded-sm transition-colors"
          >
            GO
          </button>
        </form>

        <div className="hidden lg:flex items-center text-[11px] font-mono text-slate-400 px-2 py-1 border border-[#1E2330] rounded-sm bg-[#07080C] whitespace-nowrap shrink-0">
          SOL
        </div>

        <div
          data-tutorial-target="top-bar-mode"
          className="flex items-center bg-[#07080C] border border-[#1E2330] rounded-sm p-0.5 shrink-0"
          role="group"
          aria-label="Analytical Mode"
        >
          <button
            type="button"
            onClick={() => onModeChange('SHITCOIN')}
            title="Shitcoin Panel: Newly launched tokens <= 3 days old (verified by ML classifier)"
            className={`px-2 py-0.5 text-[11px] font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
              mode === 'SHITCOIN'
                ? 'bg-[#7C5CFF]/25 text-[#C4B5FD] border border-[#7C5CFF]/50'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <span>Shitcoin</span>
            <span className="hidden xl:inline text-[9px] font-mono text-slate-400">≤3d</span>
          </button>
          <button
            type="button"
            onClick={() => onModeChange('MEMECOIN')}
            title="Memecoin Panel: Established meme coins > 1 month old (verified by ML classifier)"
            className={`px-2 py-0.5 text-[11px] font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
              mode === 'MEMECOIN'
                ? 'bg-[#7C5CFF]/25 text-[#C4B5FD] border border-[#7C5CFF]/50'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <span>Memecoin</span>
            <span className="hidden xl:inline text-[9px] font-mono text-slate-400">&gt;1m</span>
          </button>
        </div>

        <div className="hidden xl:flex items-center bg-[#07080C] border border-[#1E2330] rounded-sm p-0.5 shrink-0" role="group" aria-label="Prediction Horizon">
          {HORIZONS.map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => onHorizonChange(h)}
              className={`px-1.5 py-0.5 text-[11px] font-mono rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                horizon === h
                  ? 'bg-[#1D2230] text-slate-100 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {h}
            </button>
          ))}
        </div>
      </div>

      {/* Compact Right Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        <span
          className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-300 px-2 py-1 border border-[#1E2330] rounded-sm bg-[#07080C] whitespace-nowrap"
          title="Analysis only — V1 never executes autonomous trades or holds keys"
        >
          <ShieldAlert className="w-3 h-3 text-amber-400" />
          <span className={streaming ? 'text-[#00E599]' : 'text-slate-400'}>
            {streaming ? 'LIVE' : 'PAUSED'}
          </span>
          <span className="text-slate-500">·</span>
          <span>{dataStatus}</span>
        </span>

        <PWAInstallButton variant="compact" />

        {onCycleThemeMode && (
          <button
            type="button"
            onClick={onCycleThemeMode}
            className="px-2 py-1 text-xs font-medium text-slate-300 hover:text-white bg-[#12151E] border border-[#1E2330] hover:border-[#2C3448] rounded-sm flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
            title={`Theme: ${activeThemeMeta.label} — Click to switch to ${nextThemeMeta.label}`}
            aria-label={`Switch theme (current ${activeThemeMeta.label})`}
          >
            {activeThemeMeta.isDark ? (
              <Moon className="w-3.5 h-3.5 text-[#9D7BFF]" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            )}
            <span className="hidden 2xl:inline text-[11px] font-mono">{activeThemeMeta.shortLabel}</span>
          </button>
        )}

        <button
          type="button"
          data-tutorial-target="top-bar-alerts-btn"
          onClick={onOpenAlerts}
          className="relative px-2 py-1 text-xs font-medium text-slate-300 hover:text-white bg-[#12151E] border border-[#1E2330] hover:border-[#2C3448] rounded-sm flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
          aria-label="Open Notification Bar and Alerts"
          title="Notification Bar (2m) & Alerts"
        >
          <Bell className={`w-3.5 h-3.5 ${activeBuyBarCount > 0 ? 'text-[#00E599]' : ''}`} />
          <span className="hidden md:inline">Alerts</span>
          {totalNotificationCount > 0 && (
            <span className="font-mono text-[11px] text-[#00E599] tabular-nums">
              ({totalNotificationCount})
            </span>
          )}
        </button>

        <button
          type="button"
          data-tutorial-target="top-bar-settings-btn"
          onClick={onOpenSettings}
          className="px-2 py-1 text-xs font-medium text-slate-300 hover:text-white bg-[#12151E] border border-[#1E2330] hover:border-[#2C3448] rounded-sm flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
          aria-label="Open Settings Bar (Appearance, Layout, Notifications, Telemetry)"
          title="Settings: Appearance, Layout, Signal Engine & Diagnostics"
        >
          <Palette className="w-3.5 h-3.5 text-[#9D7BFF] sm:hidden" />
          <Settings className="w-3.5 h-3.5 text-[#9D7BFF] hidden sm:inline" />
          <span className="hidden lg:inline">Settings</span>
        </button>
      </div>
    </header>
  );
};
