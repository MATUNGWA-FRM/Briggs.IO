import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  BrainCircuit,
  ChevronDown,
  ChevronRight,
  FlaskConical,
  Lock,
  Palette,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type { ExecutionSettings } from '../shared/executionConfig';
import type { LayoutPresetId, WorkspaceLayoutState, WorkspaceTabId } from '../shared/layoutConfig';
import type { NotificationPrefs } from '../shared/notificationConfig';
import {
  DEFAULT_CHART_INDICATOR_STATES,
  DEFAULT_SCANNER_ENGINE_CONFIG,
  DEFAULT_SIGNAL_ENGINE_THRESHOLDS,
  type ChartIndicatorStates,
  type IndicatorDisplayState,
  type LiveSignalSettings,
  type ScannerEngineConfig,
  type SignalEngineThresholds,
} from '../shared/terminalSettings';
import type { TerminologyEntry } from '../shared/terminology';
import {
  getThemeModeMeta,
  type AppearanceSettings,
  type TerminalThemeColors,
} from '../shared/themeConfig';
import type {
  BriggFilterPreset,
  LiveSignalState,
  ScannerFunnelStats,
  SystemObservability,
} from '../shared/types';
import type { TutorialProgressState, TutorialUserPrefs } from '../shared/tutorialCatalog';
import type { VoiceOption } from '../shared/tutorialSpeech';
import { AppearanceSettingsPanel } from './AppearanceSettingsPanel';
import { LayoutSettingsPanel } from './LayoutCustomizer';
import { NotificationSettingsControls } from './NotificationSettingsControls';
import { PWAInstallButton } from './PWAInstallButton';
import { TerminalGuidePanel } from './TerminalGuidePanel';

type SettingsTabId =
  | 'GENERAL'
  | 'SOCIAL_ENGINE'
  | 'INDICATOR'
  | 'ML'
  | 'MANUAL'
  | 'ADVANCED';

type SocialSubView = 'SIGNAL' | 'SCANNER';
type IndicatorSubView = 'INDICATORS' | 'DIAGNOSTICS';
type ManualSubView = 'GUIDE' | 'GLOSSARY';
type AdvancedSubView = 'APPEARANCE' | 'LAYOUT';

interface SettingsObservabilityModalProps {
  open: boolean;
  onClose: () => void;
  layout: WorkspaceLayoutState;
  onApplyPreset: (preset: Exclude<LayoutPresetId, 'CUSTOM'>) => void;
  onTogglePanel: (panel: 'showScanner' | 'showChart' | 'showLowerPanel' | 'showScorePanel') => void;
  onToggleTab: (tabId: WorkspaceTabId) => void;
  onResetLayout: () => void;
  appearance: AppearanceSettings;
  onChangeAppearance: (next: AppearanceSettings) => void;
  onResetAppearance: () => void;
  themeColors: TerminalThemeColors;
  onChangeThemeColors: (next: TerminalThemeColors) => void;
  onResetDefaultColors: () => void;
  glossaryEntries: TerminologyEntry[];
  lastGlossaryAddedCount: number;
  onAddGlossaryTerm: (input: { term: string; definition: string; analytical_caveat?: string }) => void;
  onRemoveGlossaryTerm: (term: string) => void;
  onSyncGlossary: () => void;
  notificationPrefs: NotificationPrefs;
  onChangeNotificationPrefs: (next: NotificationPrefs) => void;
  activeBuyBarCount: number;
  onClearAllBuyNotifications: () => void;
  liveSignalSettings: LiveSignalSettings;
  onChangeLiveSignalSettings: (next: LiveSignalSettings) => void;
  signalThresholds: SignalEngineThresholds;
  onChangeSignalThresholds: (next: SignalEngineThresholds) => void;
  indicatorStates: ChartIndicatorStates;
  onChangeIndicatorStates: (next: ChartIndicatorStates) => void;
  scannerConfig: ScannerEngineConfig;
  onChangeScannerConfig: (next: ScannerEngineConfig) => void;
  scannerFunnel?: ScannerFunnelStats;
  diagnosticSignal?: LiveSignalState | null;
  activeSymbol?: string;
  mlModelVersion?: string;
  onOpenMlCenter?: () => void;
  executionSettings: ExecutionSettings;
  onChangeExecutionSettings: (next: ExecutionSettings) => void;
  stagedOrdersCount?: number;
  onClearStagedOrders?: () => void;
  requestedTab?: SettingsTabId | null;
  tutorialProgress?: TutorialProgressState;
  tutorialPrefs?: TutorialUserPrefs;
  onChangeTutorialPrefs?: (next: TutorialUserPrefs) => void;
  tutorialVoices?: VoiceOption[];
  onStartTutorialChapter?: (chapterId: string, resumeFromSaved?: boolean) => void;
  onResetTutorialProgress?: () => void;
}

const INDICATOR_GROUPS: Array<{
  key: keyof ChartIndicatorStates;
  group: string;
  label: string;
  desc: string;
}> = [
  { key: 'ema', group: 'Trend', label: 'EMA (9 / 21)', desc: 'Fast trend alignment ribbons on price chart' },
  { key: 'vwap', group: 'Trend', label: 'VWAP', desc: 'Volume-weighted session equilibrium anchor' },
  { key: 'bb', group: 'Volatility', label: 'Bollinger Bands', desc: 'Volatility envelope around 20-bar mean' },
  { key: 'rsi', group: 'Momentum', label: 'RSI (14)', desc: 'Compact telemetry strip or expanded oscillator sub-pane' },
  { key: 'macd', group: 'Momentum', label: 'MACD (12/26/9)', desc: 'Compact delta readout or expanded histogram sub-pane' },
  { key: 'vol', group: 'Volume', label: 'Volume', desc: 'Directional candle volume histogram overlay' },
  { key: 'pd', group: 'Flow', label: 'Pump / Dump & Sniper', desc: 'Entry, target, invalidation zones and live flow strip' },
];

const NAV_ITEMS: Array<{
  id: SettingsTabId;
  label: string;
  subtitle: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'GENERAL',
    label: 'General',
    subtitle: 'Alerts, session health & data feeds',
    icon: <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />,
  },
  {
    id: 'SOCIAL_ENGINE',
    label: 'Social Engine',
    subtitle: 'Signal decision gates & discovery scanner',
    icon: <Radio className="w-3.5 h-3.5 shrink-0" />,
  },
  {
    id: 'INDICATOR',
    label: 'Indicator',
    subtitle: 'Chart indicators & internal diagnostics',
    icon: <BarChart3 className="w-3.5 h-3.5 shrink-0" />,
  },
  {
    id: 'ML',
    label: 'ML',
    subtitle: 'Inference boundary & model governance',
    icon: <BrainCircuit className="w-3.5 h-3.5 shrink-0" />,
  },
  {
    id: 'MANUAL',
    label: 'Manual',
    subtitle: 'Terminal guide & auto-updating glossary',
    icon: <BookOpen className="w-3.5 h-3.5 shrink-0" />,
  },
  {
    id: 'ADVANCED',
    label: 'Advanced',
    subtitle: 'Appearance, themes, layout & simulation',
    icon: <Palette className="w-3.5 h-3.5 shrink-0" />,
  },
];

export const SettingsObservabilityModal: React.FC<SettingsObservabilityModalProps> = ({
  open,
  onClose,
  layout,
  onApplyPreset,
  onTogglePanel,
  onToggleTab,
  onResetLayout,
  appearance,
  onChangeAppearance,
  onResetAppearance,
  themeColors,
  onChangeThemeColors,
  onResetDefaultColors,
  glossaryEntries,
  lastGlossaryAddedCount,
  onAddGlossaryTerm,
  onRemoveGlossaryTerm,
  onSyncGlossary,
  notificationPrefs,
  onChangeNotificationPrefs,
  activeBuyBarCount,
  onClearAllBuyNotifications,
  liveSignalSettings,
  onChangeLiveSignalSettings,
  signalThresholds,
  onChangeSignalThresholds,
  indicatorStates,
  onChangeIndicatorStates,
  scannerConfig,
  onChangeScannerConfig,
  scannerFunnel,
  diagnosticSignal,
  activeSymbol,
  mlModelVersion,
  onOpenMlCenter,
  executionSettings,
  onChangeExecutionSettings,
  stagedOrdersCount = 0,
  onClearStagedOrders,
  requestedTab,
  tutorialProgress,
  tutorialPrefs,
  onChangeTutorialPrefs,
  tutorialVoices,
  onStartTutorialChapter,
  onResetTutorialProgress,
}) => {
  const [tab, setTab] = useState<SettingsTabId>('GENERAL');
  const [socialSubView, setSocialSubView] = useState<SocialSubView>('SIGNAL');
  const [indicatorSubView, setIndicatorSubView] = useState<IndicatorSubView>('INDICATORS');
  const [manualSubView, setManualSubView] = useState<ManualSubView>('GUIDE');
  const [advancedSubView, setAdvancedSubView] = useState<AdvancedSubView>('APPEARANCE');

  const [thresholdsExpanded, setThresholdsExpanded] = useState(false);
  const [heuristicsExpanded, setHeuristicsExpanded] = useState(false);
  const [auditLogsExpanded, setAuditLogsExpanded] = useState(false);

  const [obs, setObs] = useState<SystemObservability | null>(null);
  const [presets, setPresets] = useState<BriggFilterPreset[]>([]);
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [addWordOpen, setAddWordOpen] = useState(false);
  const [newTerm, setNewTerm] = useState('');
  const [newDef, setNewDef] = useState('');
  const [newCaveat, setNewCaveat] = useState('');

  useEffect(() => {
    if (requestedTab) {
      setTab(requestedTab);
    }
  }, [requestedTab]);

  useEffect(() => {
    if (!open) return;
    fetch('/api/observability').then((r) => r.json()).then(setObs).catch(() => {});
    fetch('/api/presets').then((r) => r.json()).then((d) => setPresets(d.presets || [])).catch(() => {});
  }, [open]);

  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    if (!q) return glossaryEntries;
    return glossaryEntries.filter(
      (entry) =>
        entry.term.toLowerCase().includes(q) ||
        entry.definition.toLowerCase().includes(q) ||
        entry.analytical_caveat.toLowerCase().includes(q)
    );
  }, [glossaryEntries, glossaryQuery]);

  if (!open) return null;

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === tab) ?? NAV_ITEMS[0];
  const activeThemeMeta = getThemeModeMeta(appearance.theme);

  const handleAddGlossarySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTerm.trim() || !newDef.trim()) return;
    onAddGlossaryTerm({
      term: newTerm.trim(),
      definition: newDef.trim(),
      analytical_caveat: newCaveat.trim() || undefined,
    });
    setNewTerm('');
    setNewDef('');
    setNewCaveat('');
    setAddWordOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-label="Brigg.AI Settings & Diagnostic Console"
    >
      <div className="w-full max-w-4xl h-full bg-[#0C0E14] border-l border-[#1E2330] flex flex-col text-xs shadow-2xl">
        {/* Clean Single-Row Console Header */}
        <header className="px-5 py-3.5 border-b border-[#1E2330] bg-[#08090D] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-sm font-bold text-slate-100 truncate">
              Brigg.AI Settings &amp; Diagnostic Console
            </h2>
            <p className="text-[11px] text-slate-400 truncate mt-0.5">
              {activeNavMeta.label} · {activeNavMeta.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1.5 rounded-sm border border-[#1E2330] bg-[#12151E] text-slate-400 hover:text-slate-100 hover:border-[#282F42] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Classic Two-Pane Body: Left Settings Sidebar + Clean Main Viewport */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row">
          {/* Classic Left Sidebar Navigation (Single-tier on desktop & horizontal strip on mobile) */}
          <nav
            data-tutorial-target="settings-nav"
            aria-label="Settings sections"
            className="sm:w-48 shrink-0 border-b sm:border-b-0 sm:border-r border-[#1E2330] bg-[#08090D] p-2.5 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-y-auto"
          >
            {NAV_ITEMS.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`px-3 py-2 rounded-sm border text-left inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#7C5CFF]/15 text-[#C4B5FD] border-[#7C5CFF]/50 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-[#12151E]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Main Settings Content Viewport */}
          <div data-tutorial-target="settings-body" className="flex-1 min-w-0 overflow-y-auto p-5 space-y-5">
            {/* 1. GENERAL TAB */}
            {tab === 'GENERAL' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1E2330]">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-100">
                      General &amp; Workspace Overview
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Active terminal summary, live alert pop-up behavior, and connected data providers.
                    </p>
                  </div>
                </div>

                {/* Clean Session Summary Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
                  <div className="p-3 rounded-sm border border-[#1E2330] bg-[#08090D]">
                    <div className="text-[10px] text-slate-400 font-sans">Active Token</div>
                    <div className="text-sm font-bold text-slate-100 mt-0.5 truncate">
                      {activeSymbol || '—'}
                    </div>
                  </div>
                  <div className="p-3 rounded-sm border border-[#1E2330] bg-[#08090D]">
                    <div className="text-[10px] text-slate-400 font-sans">System Health</div>
                    <div className="text-sm font-bold text-[#00E599] mt-0.5">
                      {obs?.status || 'NOMINAL'}
                    </div>
                  </div>
                  <div className="p-3 rounded-sm border border-[#1E2330] bg-[#08090D]">
                    <div className="text-[10px] text-slate-400 font-sans">Production ML</div>
                    <div className="text-sm font-bold text-[#C4B5FD] mt-0.5">
                      {obs?.production_model_version || mlModelVersion || 'v1.0'}
                    </div>
                  </div>
                  <div className="p-3 rounded-sm border border-[#1E2330] bg-[#08090D]">
                    <div className="text-[10px] text-slate-400 font-sans">Active Theme</div>
                    <div className="text-sm font-bold text-slate-100 mt-0.5 truncate">
                      {activeThemeMeta.shortLabel}
                    </div>
                  </div>
                </div>

                {/* Live Alert Pop-ups & Notification Retention */}
                <div className="space-y-2.5">
                  <NotificationSettingsControls
                    prefs={notificationPrefs}
                    onChangePrefs={onChangeNotificationPrefs}
                    activeBarCount={activeBuyBarCount}
                    onClearAll={onClearAllBuyNotifications}
                  />
                  <div className="px-3 py-2 rounded-sm border border-[#1E2330] bg-[#08090D] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span>
                      On-screen pop-up displays for <strong className="font-mono text-[#00E599]">2.5s</strong>; alert bar retains entries for <strong className="font-mono text-[#C4B5FD]">2m</strong>.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTab('ADVANCED');
                        setAdvancedSubView('APPEARANCE');
                      }}
                      className="font-mono text-[10px] text-[#C4B5FD] hover:underline whitespace-nowrap shrink-0"
                    >
                      Customize Theme, Layout &amp; Simulation →
                    </button>
                  </div>
                </div>

                {/* Standalone App Installation (PWA) */}
                <PWAInstallButton variant="card" />

                {/* Data Providers & Audit Trail */}
                {obs && (
                  <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="font-display font-semibold text-slate-100">
                          Approved Data Providers
                        </h4>
                        <p className="text-[10px] font-mono text-slate-400 tabular-nums mt-0.5">
                          Database: {obs.database_status} · Avg Latency: {obs.pipeline_metrics.avg_processing_latency_ms} ms
                        </p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left font-mono text-[11px] tabular-nums">
                        <thead className="text-slate-400 border-b border-[#1E2330]">
                          <tr>
                            <th className="py-1.5 pr-3 font-medium">Provider</th>
                            <th className="py-1.5 pr-3 font-medium">Category</th>
                            <th className="py-1.5 pr-3 font-medium">Mode</th>
                            <th className="py-1.5 pr-3 text-right font-medium">Latency</th>
                            <th className="py-1.5 text-right font-medium">Success</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1E2330]/60">
                          {obs.providers.map((p) => (
                            <tr key={p.provider}>
                              <td className="py-1.5 pr-3 uppercase text-slate-200">{p.provider}</td>
                              <td className="py-1.5 pr-3 text-slate-400">{p.category}</td>
                              <td className={`py-1.5 pr-3 ${p.mode === 'LIVE_API' ? 'text-[#00E599]' : 'text-amber-400'}`}>
                                {p.mode}
                              </td>
                              <td className="py-1.5 pr-3 text-right text-slate-300">{p.last_latency_ms} ms</td>
                              <td className="py-1.5 text-right text-slate-300">{p.success_rate_pct}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="pt-2 border-t border-[#1E2330]">
                      <button
                        type="button"
                        onClick={() => setAuditLogsExpanded((v) => !v)}
                        className="w-full flex items-center justify-between text-left text-[11px] font-mono text-slate-300 hover:text-slate-100"
                      >
                        <span>Security &amp; ML Audit Logs ({obs.recent_audit_logs.length})</span>
                        {auditLogsExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </button>

                      {auditLogsExpanded && (
                        <div className="mt-2.5 space-y-1 font-mono text-[11px] max-h-40 overflow-y-auto pt-2 border-t border-[#1E2330]/60">
                          {obs.recent_audit_logs.map((l) => (
                            <div key={l.id} className="text-slate-300 border-b border-[#1E2330]/50 pb-1">
                              <span className="text-slate-500">{l.timestamp.slice(11, 19)}</span> ·{' '}
                              <span className="text-[#C4B5FD]">{l.action}</span> · {l.detail}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 2. SOCIAL ENGINE TAB (Signal Decision Pipeline + Scanner & Discovery) */}
            {tab === 'SOCIAL_ENGINE' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1E2330]">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-100">
                      Social Engine &amp; Discovery
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Live signal risk gates, social sentiment visibility, and multi-token discovery pool.
                    </p>
                  </div>

                  {/* Single inline segmented switch */}
                  <div
                    role="tablist"
                    aria-label="Social Engine subsections"
                    className="inline-flex items-center p-0.5 rounded-sm border border-[#1E2330] bg-[#08090D] font-mono text-[11px] shrink-0"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={socialSubView === 'SIGNAL'}
                      onClick={() => setSocialSubView('SIGNAL')}
                      className={`px-3 py-1 rounded-sm transition-colors whitespace-nowrap ${
                        socialSubView === 'SIGNAL'
                          ? 'bg-[#7C5CFF]/20 text-[#C4B5FD] font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Signal &amp; Risk Gates
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={socialSubView === 'SCANNER'}
                      onClick={() => setSocialSubView('SCANNER')}
                      className={`px-3 py-1 rounded-sm transition-colors whitespace-nowrap ${
                        socialSubView === 'SCANNER'
                          ? 'bg-[#7C5CFF]/20 text-[#C4B5FD] font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Scanner &amp; Discovery
                    </button>
                  </div>
                </div>

                {socialSubView === 'SIGNAL' ? (
                  <div className="space-y-4">
                    {/* Essential Signal Display Controls */}
                    <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="font-display font-semibold text-slate-100">
                            Live Signal &amp; Decision Pipeline
                          </h4>
                          <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                            Market Data → Feature Extraction → ML Prediction → Risk/Regime Validation → Live Action. Blocks ML BUY calls whenever Pre-Dump or risk gates trigger.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeLiveSignalSettings({
                              ...liveSignalSettings,
                              enabled: !liveSignalSettings.enabled,
                            })
                          }
                          className={`px-3 py-1 rounded-sm border font-mono text-[11px] font-semibold shrink-0 transition-colors ${
                            liveSignalSettings.enabled
                              ? 'border-[#00E599]/60 bg-[#00E599]/15 text-[#00E599]'
                              : 'border-[#1E2330] bg-[#12151E] text-slate-400'
                          }`}
                        >
                          {liveSignalSettings.enabled ? 'ON' : 'OFF'}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-[#1E2330]">
                        {(
                          [
                            {
                              key: 'showOnActionPanel',
                              label: 'Show Signal on Action Panel',
                              hint: 'Live Decision, Pre-Dump Risk & Entry/Stop/Target levels',
                            },
                            {
                              key: 'showOnChart',
                              label: 'Show Signal on Chart',
                              hint: 'Compact signal readout & markers on chart',
                            },
                            {
                              key: 'showConfidence',
                              label: 'Show Signal Confidence',
                              hint: 'Calibrated directional confidence percentage',
                            },
                            {
                              key: 'showExplanation',
                              label: 'Show Signal Explanation',
                              hint: 'Synchronized bullish & bearish reason factors',
                            },
                          ] as const
                        ).map((item) => {
                          const checked = liveSignalSettings[item.key];
                          return (
                            <button
                              key={item.key}
                              type="button"
                              disabled={!liveSignalSettings.enabled}
                              onClick={() =>
                                onChangeLiveSignalSettings({
                                  ...liveSignalSettings,
                                  [item.key]: !checked,
                                })
                              }
                              className={`p-2.5 rounded-sm border text-left transition-colors disabled:opacity-45 ${
                                checked && liveSignalSettings.enabled
                                  ? 'border-[#7C5CFF]/50 bg-[#7C5CFF]/10'
                                  : 'border-[#1E2330] bg-[#0C0E14]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-medium text-slate-100">{item.label}</span>
                                <span
                                  className={`font-mono text-[10px] font-semibold ${
                                    checked ? 'text-[#00E599]' : 'text-slate-500'
                                  }`}
                                >
                                  {checked ? 'ON' : 'OFF'}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400 mt-0.5">{item.hint}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Collapsible Risk & Pre-Dump Fine-Tuning */}
                    <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setThresholdsExpanded((v) => !v)}
                          className="flex-1 flex items-center justify-between text-left"
                        >
                          <div>
                            <h4 className="font-display font-semibold text-slate-100">
                              Risk Validation &amp; Pre-Dump Thresholds
                            </h4>
                            <p className="text-[11px] text-slate-400">
                              Fine-tune BUY risk gates, Pre-Dump severity levels, and SELL confirmation rules.
                            </p>
                          </div>
                          {thresholdsExpanded ? (
                            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
                          )}
                        </button>
                      </div>

                      {thresholdsExpanded && (
                        <div className="space-y-3 pt-3 border-t border-[#1E2330]">
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => onChangeSignalThresholds({ ...DEFAULT_SIGNAL_ENGINE_THRESHOLDS })}
                              className="px-2.5 py-1 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#7C5CFF]/60 text-[11px] font-mono text-slate-200 inline-flex items-center gap-1"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Reset Thresholds
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono text-[11px]">
                            {(
                              [
                                { key: 'mlBuyMinProbPct', label: 'Min ML BUY Prob (%)', min: 45, max: 90 },
                                { key: 'maxDumpRiskForBuyPct', label: 'Max Dump Risk for BUY (%)', min: 25, max: 85 },
                                { key: 'earlyDumpThresholdPct', label: 'Early Dump Risk (%)', min: 20, max: 60 },
                                { key: 'highDumpThresholdPct', label: 'High Dump Risk (%)', min: 45, max: 85 },
                                { key: 'confirmedDumpThresholdPct', label: 'Confirmed Dump (%)', min: 65, max: 98 },
                                { key: 'sellConfirmationMinDumpPct', label: 'Sell Confirm Min Dump (%)', min: 55, max: 95 },
                                { key: 'minBuyShare5mForBuyPct', label: 'Min 5M Buy Share (%)', min: 40, max: 80 },
                                { key: 'maxVolatilityForBuyPct', label: 'Max Volatility Cap (%)', min: 4, max: 30 },
                              ] as const
                            ).map((field) => (
                              <div
                                key={field.key}
                                className="p-2.5 rounded-sm border border-[#1E2330] bg-[#0C0E14] flex items-center justify-between gap-2"
                              >
                                <label className="text-slate-300 font-sans text-[11px]">{field.label}</label>
                                <input
                                  type="number"
                                  min={field.min}
                                  max={field.max}
                                  value={signalThresholds[field.key]}
                                  onChange={(e) =>
                                    onChangeSignalThresholds({
                                      ...signalThresholds,
                                      [field.key]: Math.max(
                                        field.min,
                                        Math.min(field.max, Number(e.target.value) || field.min)
                                      ),
                                    })
                                  }
                                  className="w-20 bg-[#08090D] border border-[#1E2330] rounded-sm px-2 py-1 text-right text-slate-100 tabular-nums"
                                />
                              </div>
                            ))}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <button
                              type="button"
                              onClick={() =>
                                onChangeSignalThresholds({
                                  ...signalThresholds,
                                  requireBullishRegimeOrNeutral: !signalThresholds.requireBullishRegimeOrNeutral,
                                })
                              }
                              className="p-2.5 rounded-sm border border-[#1E2330] bg-[#0C0E14] flex items-center justify-between text-left"
                            >
                              <span className="text-slate-200">Block BUY in Bearish Regime</span>
                              <span
                                className={`font-mono text-[10px] font-semibold ${
                                  signalThresholds.requireBullishRegimeOrNeutral ? 'text-[#00E599]' : 'text-slate-500'
                                }`}
                              >
                                {signalThresholds.requireBullishRegimeOrNeutral ? 'ON' : 'OFF'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onChangeSignalThresholds({
                                  ...signalThresholds,
                                  sellConfirmRequiresVwapLoss: !signalThresholds.sellConfirmRequiresVwapLoss,
                                })
                              }
                              className="p-2.5 rounded-sm border border-[#1E2330] bg-[#0C0E14] flex items-center justify-between text-left"
                            >
                              <span className="text-slate-200">SELL Requires VWAP/Support Break</span>
                              <span
                                className={`font-mono text-[10px] font-semibold ${
                                  signalThresholds.sellConfirmRequiresVwapLoss ? 'text-[#00E599]' : 'text-slate-500'
                                }`}
                              >
                                {signalThresholds.sellConfirmRequiresVwapLoss ? 'ON' : 'OFF'}
                              </span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Scanner Funnel Telemetry */}
                    {scannerFunnel && (
                      <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="font-display font-semibold text-slate-100">
                            Live Discovery Funnel
                          </h4>
                          <span className="text-[10px] font-mono text-slate-400">
                            {scannerFunnel.sources_used.join(' · ')}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono tabular-nums text-[11px]">
                          <div className="p-2.5 rounded-sm border border-[#1E2330] bg-[#0C0E14]">
                            <div className="text-[10px] text-slate-400 font-sans">Discovered</div>
                            <div className="text-sm font-bold text-slate-100">{scannerFunnel.discovered_count}</div>
                          </div>
                          <div className="p-2.5 rounded-sm border border-[#1E2330] bg-[#0C0E14]">
                            <div className="text-[10px] text-slate-400 font-sans">Valid</div>
                            <div className="text-sm font-bold text-sky-300">{scannerFunnel.valid_count}</div>
                          </div>
                          <div className="p-2.5 rounded-sm border border-[#1E2330] bg-[#0C0E14]">
                            <div className="text-[10px] text-slate-400 font-sans">Pass Filters</div>
                            <div className="text-sm font-bold text-[#C4B5FD]">{scannerFunnel.passed_filters_count}</div>
                          </div>
                          <div className="p-2.5 rounded-sm border border-[#1E2330] bg-[#0C0E14]">
                            <div className="text-[10px] text-slate-400 font-sans">Quality Analyzed</div>
                            <div className="text-sm font-bold text-amber-300">{scannerFunnel.quality_candidates_count}</div>
                          </div>
                          <div className="p-2.5 rounded-sm border border-[#1E2330] bg-[#0C0E14]">
                            <div className="text-[10px] text-slate-400 font-sans">Top Ranked</div>
                            <div className="text-sm font-bold text-[#00E599]">{scannerFunnel.top_displayed_count}</div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Multi-Token Discovery Pool Configuration */}
                    <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h4 className="font-display font-semibold text-slate-100">
                            Discovery Pool &amp; Freshness Limits
                          </h4>
                          <p className="text-[11px] text-slate-400">
                            Discover → Validate → Filter → Score → Rank → Analyze across approved Solana feeds.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onChangeScannerConfig({ ...DEFAULT_SCANNER_ENGINE_CONFIG })}
                          className="px-2.5 py-1 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#7C5CFF]/60 text-[11px] font-mono text-slate-200 inline-flex items-center gap-1 shrink-0"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Reset
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono text-[11px]">
                        {(
                          [
                            { key: 'discoveredPoolLimit', label: 'Max Discovered Pool', min: 20, max: 200 },
                            { key: 'qualityCandidatesLimit', label: 'Deep Quality Candidates', min: 10, max: 60 },
                            { key: 'topOpportunitiesLimit', label: 'Top Ranked Displayed', min: 5, max: 30 },
                            { key: 'minLiquidityUsd', label: 'Min Liquidity Floor ($)', min: 500, max: 500_000 },
                            { key: 'maxStaleSeconds', label: 'Max Source Staleness (s)', min: 30, max: 600 },
                          ] as const
                        ).map((field) => (
                          <div
                            key={field.key}
                            className="p-2.5 rounded-sm border border-[#1E2330] bg-[#0C0E14] flex items-center justify-between gap-2"
                          >
                            <label className="text-slate-300 font-sans text-[11px]">{field.label}</label>
                            <input
                              type="number"
                              min={field.min}
                              max={field.max}
                              value={scannerConfig[field.key]}
                              onChange={(e) =>
                                onChangeScannerConfig({
                                  ...scannerConfig,
                                  [field.key]: Math.max(
                                    field.min,
                                    Math.min(field.max, Number(e.target.value) || field.min)
                                  ),
                                })
                              }
                              className="w-24 bg-[#08090D] border border-[#1E2330] rounded-sm px-2 py-1 text-right text-slate-100 tabular-nums"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Collapsible Initial Filter Heuristics Reference */}
                    <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-3">
                      <button
                        type="button"
                        onClick={() => setHeuristicsExpanded((v) => !v)}
                        className="w-full flex items-center justify-between text-left"
                      >
                        <div>
                          <h4 className="font-display font-semibold text-slate-100">
                            Initial Filter Heuristics ({presets.length})
                          </h4>
                          <p className="text-[11px] text-slate-400">
                            Configurable starting priors evaluated against historical outcomes.
                          </p>
                        </div>
                        {heuristicsExpanded ? (
                          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
                        )}
                      </button>

                      {heuristicsExpanded && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-3 border-t border-[#1E2330]">
                          {presets.map((p) => (
                            <div
                              key={p.id}
                              className="p-3 rounded-sm border border-[#1E2330] bg-[#0C0E14] font-mono text-[11px] space-y-1 tabular-nums"
                            >
                              <div className="font-display text-xs font-semibold text-slate-100">{p.label}</div>
                              <div className="text-slate-300">
                                MC: ${p.min_mc_usd.toLocaleString()} – ${p.max_mc_usd.toLocaleString()}
                              </div>
                              <div className="text-slate-300">
                                Liq Min: ${p.min_liquidity_usd.toLocaleString()} · Age: {p.min_age_minutes}m – {p.max_age_minutes}m
                              </div>
                              <div className="text-slate-400">
                                Top10 ≤ {p.max_top10_pct}% · Dev ≤ {p.max_dev_pct}% · Sniper ≤ {p.max_sniper_pct}% · Bundle ≤ {p.max_bundle_pct}%
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 3. INDICATOR TAB (Chart Indicators + Internal Diagnostics) */}
            {tab === 'INDICATOR' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1E2330]">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-100">
                      Indicator &amp; Signal Diagnostics
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Configure 3-state chart overlays and inspect live signal decision validation.
                    </p>
                  </div>

                  {/* Single inline segmented switch */}
                  <div
                    role="tablist"
                    aria-label="Indicator subsections"
                    className="inline-flex items-center p-0.5 rounded-sm border border-[#1E2330] bg-[#08090D] font-mono text-[11px] shrink-0"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={indicatorSubView === 'INDICATORS'}
                      onClick={() => setIndicatorSubView('INDICATORS')}
                      className={`px-3 py-1 rounded-sm transition-colors whitespace-nowrap ${
                        indicatorSubView === 'INDICATORS'
                          ? 'bg-[#7C5CFF]/20 text-[#C4B5FD] font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Chart Indicators
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={indicatorSubView === 'DIAGNOSTICS'}
                      onClick={() => setIndicatorSubView('DIAGNOSTICS')}
                      className={`px-3 py-1 rounded-sm transition-colors whitespace-nowrap ${
                        indicatorSubView === 'DIAGNOSTICS'
                          ? 'bg-[#7C5CFF]/20 text-[#C4B5FD] font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Diagnostics
                    </button>
                  </div>
                </div>

                {indicatorSubView === 'INDICATORS' ? (
                  <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h4 className="font-display font-semibold text-slate-100">
                          Condensed Chart Indicators (OFF · COMPACT · EXPANDED)
                        </h4>
                        <p className="text-[11px] text-slate-400">
                          Default state is COMPACT so price candles remain dominant. Expand oscillators only as needed.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onChangeIndicatorStates({ ...DEFAULT_CHART_INDICATOR_STATES })}
                        className="px-2.5 py-1 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#7C5CFF]/60 text-[11px] font-mono text-slate-200 inline-flex items-center gap-1 shrink-0"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Default Compact
                      </button>
                    </div>

                    <div className="space-y-2">
                      {INDICATOR_GROUPS.map((item) => {
                        const current = indicatorStates[item.key];
                        return (
                          <div
                            key={item.key}
                            className="p-2.5 rounded-sm border border-[#1E2330] bg-[#0C0E14] flex flex-wrap items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[10px] text-[#C4B5FD]">{item.group}</span>
                                <span aria-hidden="true" className="text-slate-500">·</span>
                                <span className="font-medium text-slate-100">{item.label}</span>
                              </div>
                              <div className="text-[10px] text-slate-400 mt-0.5">{item.desc}</div>
                            </div>

                            <div className="flex items-center bg-[#07080C] border border-[#1E2330] rounded-sm p-0.5 font-mono text-[10px] shrink-0">
                              {(['OFF', 'COMPACT', 'EXPANDED'] as IndicatorDisplayState[]).map((mode) => (
                                <button
                                  key={mode}
                                  type="button"
                                  onClick={() =>
                                    onChangeIndicatorStates({
                                      ...indicatorStates,
                                      [item.key]: mode,
                                    })
                                  }
                                  className={`px-2 py-1 rounded-sm transition-colors ${
                                    current === mode
                                      ? mode === 'OFF'
                                        ? 'bg-slate-700/50 text-slate-200 font-semibold'
                                        : mode === 'EXPANDED'
                                        ? 'bg-[#7C5CFF]/30 text-[#C4B5FD] font-semibold'
                                        : 'bg-[#00E599]/20 text-[#00E599] font-semibold'
                                      : 'text-slate-500 hover:text-slate-300'
                                  }`}
                                >
                                  {mode}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : !diagnosticSignal ? (
                  <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] text-slate-400">
                    Select a token in the terminal to inspect its synchronized internal signal diagnostics.
                  </div>
                ) : (() => {
                  const flow = diagnosticSignal.decision_flow;
                  const snap = flow.snapshot_values;
                  return (
                    <div className="space-y-4">
                      <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h4 className="font-display font-semibold text-slate-100">
                              Signal Engine Diagnostic · {activeSymbol || 'Active Pair'}
                            </h4>
                            <p className="text-[10px] font-mono text-slate-400 tabular-nums">
                              Snapshot {new Date(flow.snapshot_timestamp_ms).toLocaleTimeString()} · Regime: {flow.market_regime}
                            </p>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-sm border font-mono text-[11px] font-bold ${
                              flow.final_signal === 'BUY'
                                ? 'border-[#00E599]/50 bg-[#00E599]/15 text-[#00E599]'
                                : flow.final_signal === 'SELL' || flow.final_signal === 'DUMP RISK'
                                ? 'border-[#FF4D6A]/50 bg-[#FF4D6A]/15 text-[#FF8599]'
                                : 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            FINAL: {flow.final_signal} [{flow.decision_status}]
                          </span>
                        </div>

                        {flow.blocked_or_changed_reason && (
                          <div className="p-2.5 rounded-sm border border-amber-500/40 bg-amber-500/10 text-amber-200 font-mono text-[11px] flex items-start gap-2">
                            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                            <div>
                              <div className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
                                Gate Action Reason
                              </div>
                              <div>{flow.blocked_or_changed_reason}</div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-[11px] tabular-nums">
                        <div className="p-3 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-1">
                          <div className="text-[10px] uppercase tracking-wider text-slate-400 font-sans">
                            1. ML Inference Prediction
                          </div>
                          <div className="text-sm font-bold text-slate-100">
                            {flow.ml_prediction.direction} ({flow.ml_prediction.buy_probability_pct}% BUY /{' '}
                            {flow.ml_prediction.sell_probability_pct}% SELL)
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Model Confidence: {flow.ml_prediction.confidence_pct}%
                          </div>
                        </div>

                        <div className="p-3 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-1">
                          <div className="text-[10px] uppercase tracking-wider text-slate-400 font-sans">
                            2. Pre-Dump Risk Assessment
                          </div>
                          <div
                            className={`text-sm font-bold ${
                              flow.dump_risk.level === 'NORMAL'
                                ? 'text-[#00E599]'
                                : flow.dump_risk.level === 'EARLY DUMP RISK'
                                ? 'text-amber-300'
                                : 'text-[#FF4D6A]'
                            }`}
                          >
                            {flow.dump_risk.level} ({flow.dump_risk.risk_pct}%)
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {flow.dump_risk.sequence_count} correlated risk factors active
                          </div>
                        </div>
                      </div>

                      <div className="p-3 rounded-sm border border-[#1E2330] bg-[#08090D] grid grid-cols-3 sm:grid-cols-5 gap-2 font-mono text-[10px] tabular-nums">
                        <div>
                          <span className="text-slate-500 block">5M Δ</span>
                          <span className={snap.price_change_5m >= 0 ? 'text-[#00E599]' : 'text-[#FF4D6A]'}>
                            {snap.price_change_5m >= 0 ? '+' : ''}
                            {snap.price_change_5m.toFixed(2)}%
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">1H Δ</span>
                          <span className={snap.price_change_1h >= 0 ? 'text-[#00E599]' : 'text-[#FF4D6A]'}>
                            {snap.price_change_1h >= 0 ? '+' : ''}
                            {snap.price_change_1h.toFixed(2)}%
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">5M Buy Share</span>
                          <span className="text-slate-200">{snap.buy_share_5m_pct}%</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">RSI(14)</span>
                          <span className="text-slate-200">{snap.rsi14.toFixed(1)}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Liquidity</span>
                          <span className="text-slate-200">${Math.round(snap.liquidity_usd).toLocaleString()}</span>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-2">
                        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                          Risk &amp; Market-Regime Validation Gates
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[10px]">
                          {flow.risk_gates.map((g) => (
                            <div
                              key={g.id}
                              className={`px-2.5 py-2 rounded-sm border flex items-center justify-between gap-2 ${
                                g.passed
                                  ? 'border-[#00E599]/35 bg-[#00E599]/5 text-slate-200'
                                  : 'border-[#FF4D6A]/45 bg-[#FF4D6A]/10 text-rose-200'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="font-semibold truncate">{g.label}</div>
                                <div className="text-slate-400 truncate">{g.detail}</div>
                              </div>
                              <span className={`font-bold shrink-0 ${g.passed ? 'text-[#00E599]' : 'text-[#FF4D6A]'}`}>
                                {g.passed ? 'PASS' : 'BLOCK'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
                        <div className="p-3 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-1">
                          <div className="font-mono text-[10px] uppercase tracking-wider text-[#00E599]">
                            Bullish Factors ({flow.bullish_factors.length})
                          </div>
                          {flow.bullish_factors.length === 0 ? (
                            <div className="text-slate-500">No bullish factors confirmed in current snapshot.</div>
                          ) : (
                            flow.bullish_factors.map((f, i) => (
                              <div key={i} className="text-slate-200">
                                + {f}
                              </div>
                            ))
                          )}
                        </div>

                        <div className="p-3 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-1">
                          <div className="font-mono text-[10px] uppercase tracking-wider text-[#FF4D6A]">
                            Bearish / Dump Factors ({flow.bearish_factors.length})
                          </div>
                          {flow.bearish_factors.length === 0 ? (
                            <div className="text-slate-500">No acute bearish pressure detected.</div>
                          ) : (
                            flow.bearish_factors.map((f, i) => (
                              <div key={i} className="text-slate-200">
                                - {f}
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      <div className="text-[10px] text-slate-500 font-mono">
                        {flow.dump_risk.disclaimer}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* 4. ML TAB */}
            {tab === 'ML' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1E2330]">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-100">
                      ML Inference &amp; Training Governance
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Active Production Model: <span className="font-mono text-[#C4B5FD]">{mlModelVersion || 'v1.0'}</span>
                    </p>
                  </div>
                  {onOpenMlCenter && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenMlCenter();
                      }}
                      className="px-3 py-1.5 rounded-sm border border-[#7C5CFF]/50 bg-[#7C5CFF]/20 hover:bg-[#7C5CFF]/30 text-[#C4B5FD] font-mono text-[11px] font-semibold shrink-0"
                    >
                      Open ML Center
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
                  <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-1.5">
                    <div className="font-mono text-[10px] font-bold text-[#00E599] uppercase tracking-wider">
                      Model Inference
                    </div>
                    <p className="text-slate-300 leading-relaxed">
                      Frozen calibrated production weights evaluate live market snapshots deterministically; predictions pass through Risk &amp; Pre-Dump validation gates before emitting a live action.
                    </p>
                  </div>
                  <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-1.5">
                    <div className="font-mono text-[10px] font-bold text-sky-300 uppercase tracking-wider">
                      Model Training &amp; Calibration
                    </div>
                    <p className="text-slate-300 leading-relaxed">
                      Runs offline on verified T-bounded SQLite historical snapshots with out-of-time Platt scaling, backtesting validation, and rollback safeguards inside ML Center.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* 5. MANUAL TAB */}
            {tab === 'MANUAL' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1E2330]">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-100">
                      Terminal Manual &amp; Glossary
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Operational documentation and auto-updating token terminology.
                    </p>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Manual subsections"
                    className="inline-flex items-center p-0.5 rounded-sm border border-[#1E2330] bg-[#08090D] font-mono text-[11px] shrink-0"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={manualSubView === 'GUIDE'}
                      onClick={() => setManualSubView('GUIDE')}
                      className={`px-3 py-1 rounded-sm transition-colors whitespace-nowrap ${
                        manualSubView === 'GUIDE'
                          ? 'bg-[#7C5CFF]/20 text-[#C4B5FD] font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Terminal Guide (22)
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={manualSubView === 'GLOSSARY'}
                      onClick={() => setManualSubView('GLOSSARY')}
                      className={`px-3 py-1 rounded-sm transition-colors whitespace-nowrap ${
                        manualSubView === 'GLOSSARY'
                          ? 'bg-[#7C5CFF]/20 text-[#C4B5FD] font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Glossary ({glossaryEntries.length})
                    </button>
                  </div>
                </div>

                {manualSubView === 'GUIDE' ? (
                  <TerminalGuidePanel
                    tutorialProgress={tutorialProgress}
                    tutorialPrefs={tutorialPrefs}
                    onChangeTutorialPrefs={onChangeTutorialPrefs}
                    tutorialVoices={tutorialVoices}
                    onStartTutorialChapter={
                      onStartTutorialChapter
                        ? (id, resume) => {
                            onClose();
                            onStartTutorialChapter(id, resume);
                          }
                        : undefined
                    }
                    onResetTutorialProgress={onResetTutorialProgress}
                    notificationChimeId={notificationPrefs.chimeId}
                  />
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="font-display font-semibold text-slate-100">
                          Auto-Updating Trading Glossary
                        </h4>
                        <p className="text-[11px] text-slate-400">
                          Automatically adds newly encountered terms from live streams, signals, and social posts
                          {lastGlossaryAddedCount > 0 && (
                            <span className="ml-1.5 text-[#00E599] font-mono">
                              (+{lastGlossaryAddedCount} newly synced)
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={onSyncGlossary}
                          className="px-2.5 py-1 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#7C5CFF]/60 text-[11px] font-mono text-slate-200 inline-flex items-center gap-1"
                          title="Scan current coin and feed for new terms"
                        >
                          <RefreshCw className="w-3 h-3 text-[#00E599]" />
                          Sync New Words
                        </button>
                        <button
                          type="button"
                          onClick={() => setAddWordOpen((v) => !v)}
                          className="px-2.5 py-1 rounded-sm border border-[#7C5CFF]/60 bg-[#7C5CFF]/20 hover:bg-[#7C5CFF]/30 text-[11px] font-mono text-[#C4B5FD] inline-flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" />
                          Add Word
                        </button>
                      </div>
                    </div>

                    {addWordOpen && (
                      <form
                        onSubmit={handleAddGlossarySubmit}
                        className="p-3.5 rounded-sm border border-[#7C5CFF]/50 bg-[#08090D] space-y-2.5"
                      >
                        <div className="font-mono text-[10px] uppercase tracking-wider text-[#C4B5FD]">
                          Add New Word to Glossary
                        </div>
                        <input
                          type="text"
                          value={newTerm}
                          onChange={(e) => setNewTerm(e.target.value)}
                          placeholder="Word or acronym (e.g., Liquidity Sweep, Jeet, CTO)..."
                          className="w-full bg-[#0C0E14] border border-[#1E2330] rounded-sm px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-[#7C5CFF]"
                          required
                        />
                        <textarea
                          value={newDef}
                          onChange={(e) => setNewDef(e.target.value)}
                          placeholder="Clear definition..."
                          rows={2}
                          className="w-full bg-[#0C0E14] border border-[#1E2330] rounded-sm px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-[#7C5CFF]"
                          required
                        />
                        <input
                          type="text"
                          value={newCaveat}
                          onChange={(e) => setNewCaveat(e.target.value)}
                          placeholder="Analytical caveat (optional)..."
                          className="w-full bg-[#0C0E14] border border-[#1E2330] rounded-sm px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-[#7C5CFF]"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setAddWordOpen(false)}
                            className="px-2.5 py-1 rounded-sm border border-[#1E2330] text-slate-400 hover:text-slate-200"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-3 py-1 rounded-sm bg-[#7C5CFF] hover:bg-[#6D4AFF] text-white font-semibold"
                          >
                            Save Word
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={glossaryQuery}
                        onChange={(e) => setGlossaryQuery(e.target.value)}
                        placeholder="Search glossary words or definitions..."
                        className="w-full bg-[#08090D] border border-[#1E2330] rounded-sm pl-8 pr-3 py-1.5 text-xs font-mono text-slate-200 focus:outline-none focus:border-[#7C5CFF]"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {filteredGlossary.map((entry) => (
                        <div key={entry.term} className="p-3 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="font-display text-sm font-semibold text-[#C4B5FD]">{entry.term}</div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {entry.source === 'AUTO_DETECTED' && (
                                <span className="text-[10px] font-mono text-[#00E599]">AUTO</span>
                              )}
                              {entry.source === 'CUSTOM' && (
                                <span className="text-[10px] font-mono text-[#C4B5FD]">CUSTOM</span>
                              )}
                              {entry.source && entry.source !== 'CORE' && (
                                <button
                                  type="button"
                                  onClick={() => onRemoveGlossaryTerm(entry.term)}
                                  className="text-slate-500 hover:text-[#FF4D6A]"
                                  title="Remove term"
                                  aria-label={`Remove ${entry.term}`}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="text-slate-200 leading-relaxed">{entry.definition}</p>
                          <p className="text-[11px] text-amber-300/90">Caveat: {entry.analytical_caveat}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 6. ADVANCED TAB (Appearance & Themes + Workspace Layout & Simulation Ticket) */}
            {tab === 'ADVANCED' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1E2330]">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-100">
                      Advanced Appearance, Layout &amp; Simulation
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Themes, color swatches, UI scaling, workspace panel toggles, and Demo Execution Ticket preferences.
                    </p>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Advanced subsections"
                    className="inline-flex items-center p-0.5 rounded-sm border border-[#1E2330] bg-[#08090D] font-mono text-[11px] shrink-0"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={advancedSubView === 'APPEARANCE'}
                      onClick={() => setAdvancedSubView('APPEARANCE')}
                      className={`px-3 py-1 rounded-sm transition-colors whitespace-nowrap ${
                        advancedSubView === 'APPEARANCE'
                          ? 'bg-[#7C5CFF]/20 text-[#C4B5FD] font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Appearance &amp; Themes
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={advancedSubView === 'LAYOUT'}
                      onClick={() => setAdvancedSubView('LAYOUT')}
                      className={`px-3 py-1 rounded-sm transition-colors whitespace-nowrap ${
                        advancedSubView === 'LAYOUT'
                          ? 'bg-[#7C5CFF]/20 text-[#C4B5FD] font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Layout &amp; Simulation
                    </button>
                  </div>
                </div>

                {advancedSubView === 'APPEARANCE' ? (
                  <AppearanceSettingsPanel
                    appearance={appearance}
                    onChangeAppearance={onChangeAppearance}
                    onResetAppearance={onResetAppearance}
                    themeColors={themeColors}
                    onChangeThemeColors={onChangeThemeColors}
                    onResetDefaultColors={onResetDefaultColors}
                  />
                ) : (
                  <div className="space-y-5">
                    {/* Nested Trading Simulation Ticket Preferences */}
                    <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <FlaskConical className="w-3.5 h-3.5 text-[#9D7BFF] shrink-0" />
                            <h4 className="font-display font-semibold text-slate-100">
                              Simulation Execution Ticket
                            </h4>
                            <span className="font-mono text-[10px] text-[#00E599]">
                              · Demo Only
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            Show or hide the Fast Execution Ticket inside the right Risk &amp; Score panel. Brigg.AI focuses on token analysis, so all ticket actions run locally in Simulation mode.
                          </p>
                        </div>

                        {stagedOrdersCount > 0 && onClearStagedOrders && (
                          <button
                            type="button"
                            onClick={onClearStagedOrders}
                            className="px-2.5 py-1 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#FF4D6A]/50 text-[11px] font-mono text-slate-300 hover:text-[#FF8599] inline-flex items-center gap-1 shrink-0"
                          >
                            <Trash2 className="w-3 h-3" />
                            Clear Sim Orders ({stagedOrdersCount})
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#1E2330]">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeExecutionSettings({
                              ...executionSettings,
                              showExecutionTicket: !executionSettings.showExecutionTicket,
                            })
                          }
                          aria-pressed={executionSettings.showExecutionTicket}
                          className={`p-3 rounded-sm border text-left transition-colors ${
                            executionSettings.showExecutionTicket
                              ? 'border-[#7C5CFF]/55 bg-[#7C5CFF]/10'
                              : 'border-[#1E2330] bg-[#0C0E14]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-slate-100">
                              Show Execution Ticket in Right Panel
                            </span>
                            <span
                              className={`font-mono text-[10px] font-semibold ${
                                executionSettings.showExecutionTicket
                                  ? 'text-[#00E599]'
                                  : 'text-slate-400'
                              }`}
                            >
                              {executionSettings.showExecutionTicket ? 'ON' : 'OFF'}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-1">
                            {executionSettings.showExecutionTicket
                              ? 'Visible in Simulation Mode for order sizing, slippage & stop/target previews.'
                              : 'Hidden for pure token-analysis focus inside the right Intelligence panel.'}
                          </div>
                        </button>

                        <div
                          aria-label="Execution mode status"
                          className="p-3 rounded-sm border border-[#1E2330] bg-[#0C0E14] flex flex-col justify-between gap-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-slate-200">Execution Mode</span>
                            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-amber-300">
                              <Lock className="w-3 h-3" />
                              Demo / Simulation Only
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Locked to local simulation while Brigg.AI operates as an analysis-only platform (no live wallet or on-chain fills).
                          </div>
                        </div>
                      </div>
                    </div>

                    <LayoutSettingsPanel
                      layout={layout}
                      onApplyPreset={onApplyPreset}
                      onTogglePanel={onTogglePanel}
                      onToggleTab={onToggleTab}
                      onResetLayout={onResetLayout}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
