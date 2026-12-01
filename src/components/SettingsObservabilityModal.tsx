import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  BrainCircuit,
  ChevronDown,
  ChevronRight,
  Compass,
  Database,
  FlaskConical,
  Lock,
  Monitor,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  assessSlippageRisk,
  type ExecutionSettings,
  type OrderType,
  type PriorityTier,
} from '../shared/executionConfig';
import type {
  LayoutPresetId,
  ScannerDockSide,
  WorkspaceDensity,
  WorkspaceLayoutState,
  WorkspaceTabId,
} from '../shared/layoutConfig';
import type { NotificationPrefs } from '../shared/notificationConfig';
import {
  DEFAULT_CHART_AI_OVERLAY_SETTINGS,
  DEFAULT_CHART_INDICATOR_STATES,
  DEFAULT_SCANNER_ENGINE_CONFIG,
  DEFAULT_SIGNAL_ENGINE_THRESHOLDS,
  loadMlViewMode,
  saveMlViewMode,
  type ChartAiOverlaySettings,
  type ChartIndicatorStates,
  type IndicatorDisplayState,
  type LiveSignalSettings,
  type MlViewMode,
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
  Horizon,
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

export type SettingsTabId =
  | 'DISPLAY'
  | 'TRADING'
  | 'AI_ML'
  | 'ALERTS'
  | 'DISCOVERY'
  | 'DATA';

type DisplaySubView = 'THEMES' | 'LAYOUT' | 'CHARTS';
type DataSubView = 'FEEDS' | 'GUIDE' | 'GLOSSARY';

interface SettingsObservabilityModalProps {
  open: boolean;
  onClose: () => void;
  layout: WorkspaceLayoutState;
  onApplyPreset: (preset: Exclude<LayoutPresetId, 'CUSTOM'>) => void;
  onTogglePanel: (panel: 'showScanner' | 'showChart' | 'showLowerPanel' | 'showScorePanel') => void;
  onToggleTab: (tabId: WorkspaceTabId) => void;
  onChangeDensity: (density: WorkspaceDensity) => void;
  onChangeScannerSide: (side: ScannerDockSide) => void;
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
  onOpenAlertsDrawer?: () => void;
  liveSignalSettings: LiveSignalSettings;
  onChangeLiveSignalSettings: (next: LiveSignalSettings) => void;
  signalThresholds: SignalEngineThresholds;
  onChangeSignalThresholds: (next: SignalEngineThresholds) => void;
  indicatorStates: ChartIndicatorStates;
  onChangeIndicatorStates: (next: ChartIndicatorStates) => void;
  aiOverlaySettings: ChartAiOverlaySettings;
  onChangeAiOverlaySettings: (next: ChartAiOverlaySettings) => void;
  scannerConfig: ScannerEngineConfig;
  onChangeScannerConfig: (next: ScannerEngineConfig) => void;
  activePreset: BriggFilterPreset['id'];
  onChangeActivePreset: (presetId: BriggFilterPreset['id']) => void;
  horizon: Horizon;
  onChangeHorizon: (horizon: Horizon) => void;
  autoRefreshSec: 0 | 15 | 30 | 60;
  onChangeAutoRefreshSec: (sec: 0 | 15 | 30 | 60) => void;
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

const AI_OVERLAY_TOGGLES: Array<{
  key: keyof ChartAiOverlaySettings;
  label: string;
  desc: string;
}> = [
  { key: 'liveSignal', label: 'Live Signal Markers', desc: 'Real-time BUY / SELL decision markers on chart' },
  { key: 'aiExplanation', label: 'AI Reason Callouts', desc: 'Concise rationale tooltips for signal shifts' },
  { key: 'pumpDumpLabels', label: 'Pump & Dump Zones', desc: 'Pre-Dump risk & sniper target envelopes' },
  { key: 'supportResistance', label: 'Support & Resistance', desc: 'Structural liquidity shelves' },
  { key: 'mlAnnotations', label: 'ML Annotations', desc: 'Calibrated model inflection notes' },
  { key: 'confidenceLabels', label: 'Confidence Readouts', desc: 'Show confidence percentage next to pins' },
];

const NAV_ITEMS: Array<{
  id: SettingsTabId;
  label: string;
  subtitle: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'DISPLAY',
    label: 'Display',
    subtitle: 'Themes, workspace layout, density & chart indicators',
    icon: <Monitor className="w-3.5 h-3.5 shrink-0" />,
  },
  {
    id: 'TRADING',
    label: 'Trading',
    subtitle: 'Demo execution ticket, slippage tolerances & sizing',
    icon: <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />,
  },
  {
    id: 'AI_ML',
    label: 'AI & ML',
    subtitle: 'Signals, confidence thresholds, horizon & diagnostics',
    icon: <BrainCircuit className="w-3.5 h-3.5 shrink-0" />,
  },
  {
    id: 'ALERTS',
    label: 'Alerts',
    subtitle: 'Toast position, Brigg categories & custom sound effects',
    icon: <Bell className="w-3.5 h-3.5 shrink-0" />,
  },
  {
    id: 'DISCOVERY',
    label: 'Discovery',
    subtitle: 'Token filters, liquidity floors & risk/scam presets',
    icon: <Compass className="w-3.5 h-3.5 shrink-0" />,
  },
  {
    id: 'DATA',
    label: 'Data & Guide',
    subtitle: 'Data sources, refresh rate, video tutorials & glossary',
    icon: <Database className="w-3.5 h-3.5 shrink-0" />,
  },
];

const HORIZONS: Horizon[] = ['4M', '15M', '1H', '4H', '24H'];
const SLIPPAGE_PRESETS = [50, 100, 300, 500, 1000];
const SIZE_PRESETS = [250, 500, 1500, 5000];

export const SettingsObservabilityModal: React.FC<SettingsObservabilityModalProps> = ({
  open,
  onClose,
  layout,
  onApplyPreset,
  onTogglePanel,
  onToggleTab,
  onChangeDensity,
  onChangeScannerSide,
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
  onOpenAlertsDrawer,
  liveSignalSettings,
  onChangeLiveSignalSettings,
  signalThresholds,
  onChangeSignalThresholds,
  indicatorStates,
  onChangeIndicatorStates,
  aiOverlaySettings,
  onChangeAiOverlaySettings,
  scannerConfig,
  onChangeScannerConfig,
  activePreset,
  onChangeActivePreset,
  horizon,
  onChangeHorizon,
  autoRefreshSec,
  onChangeAutoRefreshSec,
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
  const [tab, setTab] = useState<SettingsTabId>('DISPLAY');
  const [displaySubView, setDisplaySubView] = useState<DisplaySubView>('THEMES');
  const [dataSubView, setDataSubView] = useState<DataSubView>('FEEDS');

  const [thresholdsExpanded, setThresholdsExpanded] = useState(false);
  const [diagnosticsExpanded, setDiagnosticsExpanded] = useState(false);
  const [auditLogsExpanded, setAuditLogsExpanded] = useState(false);
  const [mlViewMode, setMlViewMode] = useState<MlViewMode>(() => loadMlViewMode());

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
  const slippageAssessment = assessSlippageRisk(executionSettings.slippageBps);

  const handleMlViewModeChange = (nextMode: MlViewMode) => {
    setMlViewMode(nextMode);
    saveMlViewMode(nextMode);
  };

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
      aria-label="Brigg.AI Terminal Settings"
    >
      <div className="w-full max-w-4xl h-full bg-[#0C0E14] border-l border-[#1E2330] flex flex-col text-xs shadow-2xl">
        {/* Clean Single-Row Console Header */}
        <header className="px-5 py-3 border-b border-[#1E2330] bg-[#08090D] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-sm font-bold text-slate-100 truncate">
              Brigg.AI Terminal Settings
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

        {/* Classic Two-Pane Body: Left Settings Rail + Scannable Main Viewport */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row">
          <nav
            data-tutorial-target="settings-nav"
            aria-label="Brigg settings categories"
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
            {/* 1. DISPLAY: Appearance, Workspace Layout, Charts & Information Density */}
            {tab === 'DISPLAY' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1E2330]">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-100">
                      Display, Layout &amp; Chart Overlays
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Customize terminal themes, panel placement, information density, and chart indicators.
                    </p>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Display subsections"
                    className="inline-flex items-center p-0.5 rounded-sm border border-[#1E2330] bg-[#08090D] font-mono text-[11px] shrink-0"
                  >
                    {(
                      [
                        { id: 'THEMES', label: 'Themes & Density' },
                        { id: 'LAYOUT', label: 'Layout' },
                        { id: 'CHARTS', label: 'Chart Overlays' },
                      ] as const
                    ).map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        role="tab"
                        aria-selected={displaySubView === sub.id}
                        onClick={() => setDisplaySubView(sub.id)}
                        className={`px-2.5 py-1 rounded-sm transition-colors whitespace-nowrap ${
                          displaySubView === sub.id
                            ? 'bg-[#7C5CFF]/20 text-[#C4B5FD] font-semibold'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                </div>

                {displaySubView === 'THEMES' && (
                  <div className="space-y-4">
                    {/* Quick Information Density & Scanner Placement Bar */}
                    <div className="p-3.5 rounded-sm border border-[#1E2330] bg-[#08090D] grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                          Information Density
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
                          {(['COMPACT', 'COMFORTABLE'] as WorkspaceDensity[]).map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => onChangeDensity(d)}
                              className={`px-2.5 py-1.5 rounded-sm border text-center transition-colors ${
                                layout.density === d
                                  ? 'border-[#00E599]/60 bg-[#00E599]/12 text-[#00E599] font-semibold'
                                  : 'border-[#1E2330] bg-[#0C0E14] text-slate-300 hover:border-[#2C3448]'
                              }`}
                            >
                              {d === 'COMPACT' ? 'Compact' : 'Comfortable'}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                          Token Discovery Rail
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
                          {(['LEFT', 'RIGHT'] as ScannerDockSide[]).map((side) => (
                            <button
                              key={side}
                              type="button"
                              onClick={() => onChangeScannerSide(side)}
                              className={`px-2.5 py-1.5 rounded-sm border text-center transition-colors ${
                                layout.scannerSide === side
                                  ? 'border-[#7C5CFF]/60 bg-[#7C5CFF]/20 text-[#C4B5FD] font-semibold'
                                  : 'border-[#1E2330] bg-[#0C0E14] text-slate-300 hover:border-[#2C3448]'
                              }`}
                            >
                              {side === 'LEFT' ? 'Left Side' : 'Right Side'}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <AppearanceSettingsPanel
                      appearance={appearance}
                      onChangeAppearance={onChangeAppearance}
                      onResetAppearance={onResetAppearance}
                      themeColors={themeColors}
                      onChangeThemeColors={onChangeThemeColors}
                      onResetDefaultColors={onResetDefaultColors}
                    />
                  </div>
                )}

                {displaySubView === 'LAYOUT' && (
                  <LayoutSettingsPanel
                    layout={layout}
                    onApplyPreset={onApplyPreset}
                    onTogglePanel={onTogglePanel}
                    onToggleTab={onToggleTab}
                    onChangeDensity={onChangeDensity}
                    onChangeScannerSide={onChangeScannerSide}
                    onResetLayout={onResetLayout}
                  />
                )}

                {displaySubView === 'CHARTS' && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h4 className="font-display font-semibold text-slate-100">
                            Chart Indicators (OFF · COMPACT · EXPANDED)
                          </h4>
                          <p className="text-[11px] text-slate-400">
                            Keep indicators compact so candlestick price action remains crisp.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onChangeIndicatorStates({ ...DEFAULT_CHART_INDICATOR_STATES })}
                          className="px-2.5 py-1 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#7C5CFF]/60 text-[11px] font-mono text-slate-200 inline-flex items-center gap-1 shrink-0"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Default
                        </button>
                      </div>

                      <div className="space-y-1.5">
                        {INDICATOR_GROUPS.map((item) => {
                          const current = indicatorStates[item.key];
                          return (
                            <div
                              key={item.key}
                              className="p-2.5 rounded-sm border border-[#1E2330] bg-[#0C0E14] flex flex-wrap items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono text-[10px] text-[#C4B5FD]">{item.group}</span>
                                  <span aria-hidden="true" className="text-slate-600">·</span>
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

                    <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h4 className="font-display font-semibold text-slate-100">
                            Chart AI Annotations
                          </h4>
                          <p className="text-[11px] text-slate-400">
                            Control which Brigg ML/risk layers appear directly on the price chart.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onChangeAiOverlaySettings({ ...DEFAULT_CHART_AI_OVERLAY_SETTINGS })}
                          className="px-2 py-1 rounded-sm border border-[#1E2330] bg-[#12151E] font-mono text-[10px] text-slate-300"
                        >
                          Enable All
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {AI_OVERLAY_TOGGLES.map((item) => {
                          const enabled = aiOverlaySettings[item.key];
                          return (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() =>
                                onChangeAiOverlaySettings({
                                  ...aiOverlaySettings,
                                  [item.key]: !enabled,
                                })
                              }
                              className={`p-2.5 rounded-sm border text-left transition-colors ${
                                enabled
                                  ? 'border-[#00E599]/40 bg-[#00E599]/8'
                                  : 'border-[#1E2330] bg-[#0C0E14]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-medium text-slate-100">{item.label}</span>
                                <span
                                  className={`font-mono text-[10px] font-semibold ${
                                    enabled ? 'text-[#00E599]' : 'text-slate-500'
                                  }`}
                                >
                                  {enabled ? 'ON' : 'OFF'}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400 mt-0.5">{item.desc}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 2. TRADING: Demo Ticket, Slippage Tolerances, Risk Controls & Position Sizing */}
            {tab === 'TRADING' && (
              <div className="space-y-4">
                <div className="pb-3 border-b border-[#1E2330]">
                  <h3 className="font-display text-sm font-semibold text-slate-100">
                    Trading Simulation, Slippage &amp; Position Sizing
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Configure local Demo Execution Ticket defaults, slippage warnings, and MEV safety guardrails.
                  </p>
                </div>

                {/* Simulation Execution Ticket Visibility */}
                <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <FlaskConical className="w-3.5 h-3.5 text-[#9D7BFF] shrink-0" />
                        <h4 className="font-display font-semibold text-slate-100">
                          Fast Execution Ticket
                        </h4>
                        <span className="font-mono text-[10px] text-[#00E599]">· Demo / Sim Only</span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Brigg is a token intelligence platform. All ticket order sizing and stop/target runs operate locally in Simulation mode without live wallet fills.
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
                          Show Ticket in Right Intelligence Panel
                        </span>
                        <span
                          className={`font-mono text-[10px] font-semibold ${
                            executionSettings.showExecutionTicket ? 'text-[#00E599]' : 'text-slate-400'
                          }`}
                        >
                          {executionSettings.showExecutionTicket ? 'ON' : 'OFF'}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">
                        {executionSettings.showExecutionTicket
                          ? 'Visible for local order sizing, slippage & stop/target simulation.'
                          : 'Hidden so the right sidebar displays pure ML, risk & score intelligence.'}
                      </div>
                    </button>

                    <div className="p-3 rounded-sm border border-[#1E2330] bg-[#0C0E14] flex flex-col justify-between gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-200">Execution Safeguard</span>
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-amber-300">
                          <Lock className="w-3 h-3" />
                          Simulation Locked
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Zero autonomous wallet transactions. All order previews stay strictly client-side.
                      </div>
                    </div>
                  </div>
                </div>

                {/* Position Sizing & Order Defaults */}
                <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-3">
                  <h4 className="font-display font-semibold text-slate-100">
                    Position Sizing &amp; Slippage Tolerances
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 rounded-sm border border-[#1E2330] bg-[#0C0E14] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-slate-200">
                          Default Position Size (USD)
                        </span>
                        <span className="font-mono text-[11px] font-bold text-[#00E599] tabular-nums">
                          ${executionSettings.positionSizeUsd.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                        {SIZE_PRESETS.map((usd) => (
                          <button
                            key={usd}
                            type="button"
                            onClick={() =>
                              onChangeExecutionSettings({ ...executionSettings, positionSizeUsd: usd })
                            }
                            className={`px-2 py-1 rounded-sm border transition-colors ${
                              executionSettings.positionSizeUsd === usd
                                ? 'border-[#00E599]/60 bg-[#00E599]/15 text-[#00E599] font-semibold'
                                : 'border-[#1E2330] bg-[#08090D] text-slate-300'
                            }`}
                          >
                            ${usd.toLocaleString()}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-3 rounded-sm border border-[#1E2330] bg-[#0C0E14] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-slate-200">
                          Slippage Tolerance
                        </span>
                        <span className="font-mono text-[11px] font-bold text-[#C4B5FD] tabular-nums">
                          {(executionSettings.slippageBps / 100).toFixed(2)}%
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                        {SLIPPAGE_PRESETS.map((bps) => (
                          <button
                            key={bps}
                            type="button"
                            onClick={() =>
                              onChangeExecutionSettings({ ...executionSettings, slippageBps: bps })
                            }
                            className={`px-2 py-1 rounded-sm border transition-colors ${
                              executionSettings.slippageBps === bps
                                ? 'border-[#7C5CFF]/60 bg-[#7C5CFF]/20 text-[#C4B5FD] font-semibold'
                                : 'border-[#1E2330] bg-[#08090D] text-slate-300'
                            }`}
                          >
                            {(bps / 100).toFixed(1)}%
                          </button>
                        ))}
                      </div>
                      {slippageAssessment.warning && (
                        <div className="text-[10px] font-mono text-amber-300">
                          {slippageAssessment.warning}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Order Type, Priority & MEV Risk Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[#1E2330]">
                    <div className="p-2.5 rounded-sm border border-[#1E2330] bg-[#0C0E14] space-y-1.5">
                      <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
                        Default Ticket Type
                      </label>
                      <select
                        value={executionSettings.activeOrderType}
                        onChange={(e) =>
                          onChangeExecutionSettings({
                            ...executionSettings,
                            activeOrderType: e.target.value as OrderType,
                          })
                        }
                        className="w-full bg-[#08090D] border border-[#1E2330] rounded-sm px-2 py-1 font-mono text-[11px] text-slate-200"
                      >
                        <option value="MARKET">Market Impact Sim</option>
                        <option value="LIMIT">Limit / TP / SL</option>
                        <option value="BUY_THE_DIP">Dip Entry Level</option>
                        <option value="DCA_TWAP">DCA / TWAP Slices</option>
                      </select>
                    </div>

                    <div className="p-2.5 rounded-sm border border-[#1E2330] bg-[#0C0E14] space-y-1.5">
                      <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
                        Simulated Priority Tier
                      </label>
                      <select
                        value={executionSettings.priorityTier}
                        onChange={(e) =>
                          onChangeExecutionSettings({
                            ...executionSettings,
                            priorityTier: e.target.value as PriorityTier,
                          })
                        }
                        className="w-full bg-[#08090D] border border-[#1E2330] rounded-sm px-2 py-1 font-mono text-[11px] text-slate-200"
                      >
                        <option value="NORMAL">Normal Fee</option>
                        <option value="FAST">Fast Fee</option>
                        <option value="TURBO">Turbo Fee</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onChangeExecutionSettings({
                          ...executionSettings,
                          mevProtection: !executionSettings.mevProtection,
                        })
                      }
                      className={`p-2.5 rounded-sm border text-left transition-colors flex items-center justify-between ${
                        executionSettings.mevProtection
                          ? 'border-[#00E599]/40 bg-[#00E599]/8'
                          : 'border-[#1E2330] bg-[#0C0E14]'
                      }`}
                    >
                      <div>
                        <div className="font-medium text-slate-100">MEV Sandwich Shield</div>
                        <div className="text-[10px] text-slate-400">Anti-sandwich estimate guard</div>
                      </div>
                      <span
                        className={`font-mono text-[10px] font-semibold ${
                          executionSettings.mevProtection ? 'text-[#00E599]' : 'text-slate-500'
                        }`}
                      >
                        {executionSettings.mevProtection ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 3. AI & ML: Signal Preferences, Thresholds, Prediction Horizon, Explainability & Diagnostics */}
            {tab === 'AI_ML' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1E2330]">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-100">
                      AI &amp; ML Signals, Horizons &amp; Explainability
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Production Model: <span className="font-mono text-[#C4B5FD]">{mlModelVersion || 'v1.0'}</span> · Preserves existing ML ensemble &amp; Pre-Dump gates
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

                {/* Prediction Horizon & Explainability Mode */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-2">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      Active Prediction Horizon
                    </div>
                    <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                      {HORIZONS.map((h) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => onChangeHorizon(h)}
                          className={`px-2.5 py-1 rounded-sm border transition-colors ${
                            horizon === h
                              ? 'border-[#00E599]/60 bg-[#00E599]/15 text-[#00E599] font-semibold'
                              : 'border-[#1E2330] bg-[#0C0E14] text-slate-300 hover:border-[#2C3448]'
                          }`}
                        >
                          {h}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-2">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      ML Explainability Narrative
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
                      {(
                        [
                          { id: 'TECHNICAL', label: 'Quantitative / Tech' },
                          { id: 'EXPLAIN_TO_ME', label: 'Plain Language' },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleMlViewModeChange(m.id)}
                          className={`px-2.5 py-1 rounded-sm border transition-colors ${
                            mlViewMode === m.id
                              ? 'border-[#7C5CFF]/60 bg-[#7C5CFF]/20 text-[#C4B5FD] font-semibold'
                              : 'border-[#1E2330] bg-[#0C0E14] text-slate-300'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Live Signal Pipeline & Visibility Controls */}
                <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="font-display font-semibold text-slate-100">
                        Live Signal &amp; Decision Pipeline
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                        Market Data → Feature Extraction → ML Prediction → Risk/Regime Validation → Live Action. Blocks ML BUY signals whenever Pre-Dump risk gates trigger.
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#1E2330]">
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

                {/* Confidence & Pre-Dump Gate Thresholds */}
                <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-3">
                  <button
                    type="button"
                    onClick={() => setThresholdsExpanded((v) => !v)}
                    className="w-full flex items-center justify-between text-left"
                  >
                    <div>
                      <h4 className="font-display font-semibold text-slate-100">
                        Confidence Thresholds &amp; Pre-Dump Gates
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        Adjust minimum ML BUY probability ({signalThresholds.mlBuyMinProbPct}%), Pre-Dump ceilings, and regime blocks.
                      </p>
                    </div>
                    {thresholdsExpanded ? (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
                    )}
                  </button>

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

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px]">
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
                            className="p-2 rounded-sm border border-[#1E2330] bg-[#0C0E14] flex items-center justify-between gap-2"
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

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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

                {/* Collapsible Internal Signal Diagnostics */}
                <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-3">
                  <button
                    type="button"
                    onClick={() => setDiagnosticsExpanded((v) => !v)}
                    className="w-full flex items-center justify-between text-left"
                  >
                    <div>
                      <h4 className="font-display font-semibold text-slate-100">
                        Live Signal Diagnostics · {activeSymbol || 'Active Pair'}
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        Inspect active ML probabilities, Pre-Dump sequence state, and Risk Gate PASS/BLOCK trace.
                      </p>
                    </div>
                    {diagnosticsExpanded ? (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
                    )}
                  </button>

                  {diagnosticsExpanded &&
                    (!diagnosticSignal ? (
                      <div className="pt-2 border-t border-[#1E2330] text-slate-400">
                        Select a token in the terminal to inspect synchronized signal diagnostics.
                      </div>
                    ) : (
                      (() => {
                        const flow = diagnosticSignal.decision_flow;
                        const snap = flow.snapshot_values;
                        return (
                          <div className="space-y-3 pt-3 border-t border-[#1E2330]">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                                Snapshot {new Date(flow.snapshot_timestamp_ms).toLocaleTimeString()} · Regime: {flow.market_regime}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-sm border font-mono text-[10px] font-bold ${
                                  flow.final_signal === 'BUY'
                                    ? 'border-[#00E599]/50 bg-[#00E599]/15 text-[#00E599]'
                                    : flow.final_signal === 'SELL' || flow.final_signal === 'DUMP RISK'
                                    ? 'border-[#FF4D6A]/50 bg-[#FF4D6A]/15 text-[#FF8599]'
                                    : 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                                }`}
                              >
                                {flow.final_signal} [{flow.decision_status}]
                              </span>
                            </div>

                            {flow.blocked_or_changed_reason && (
                              <div className="p-2.5 rounded-sm border border-amber-500/40 bg-amber-500/10 text-amber-200 font-mono text-[10px] flex items-start gap-2">
                                <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                <span>{flow.blocked_or_changed_reason}</span>
                              </div>
                            )}

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[10px] tabular-nums">
                              <div className="p-2 rounded-sm border border-[#1E2330] bg-[#0C0E14]">
                                <span className="text-slate-400 block">ML BUY / SELL</span>
                                <span className="text-slate-100 font-semibold">
                                  {flow.ml_prediction.buy_probability_pct}% / {flow.ml_prediction.sell_probability_pct}%
                                </span>
                              </div>
                              <div className="p-2 rounded-sm border border-[#1E2330] bg-[#0C0E14]">
                                <span className="text-slate-400 block">Pre-Dump Risk</span>
                                <span className="text-amber-300 font-semibold">
                                  {flow.dump_risk.risk_pct}% ({flow.dump_risk.level})
                                </span>
                              </div>
                              <div className="p-2 rounded-sm border border-[#1E2330] bg-[#0C0E14]">
                                <span className="text-slate-400 block">5M Buy Share</span>
                                <span className="text-slate-100 font-semibold">{snap.buy_share_5m_pct}%</span>
                              </div>
                              <div className="p-2 rounded-sm border border-[#1E2330] bg-[#0C0E14]">
                                <span className="text-slate-400 block">RSI(14)</span>
                                <span className="text-slate-100 font-semibold">{snap.rsi14.toFixed(1)}</span>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-mono text-[10px]">
                              {flow.risk_gates.map((g) => (
                                <div
                                  key={g.id}
                                  className={`px-2 py-1.5 rounded-sm border flex items-center justify-between gap-2 ${
                                    g.passed
                                      ? 'border-[#00E599]/30 bg-[#00E599]/5 text-slate-200'
                                      : 'border-[#FF4D6A]/45 bg-[#FF4D6A]/10 text-rose-200'
                                  }`}
                                >
                                  <span className="truncate">{g.label}</span>
                                  <span className={g.passed ? 'text-[#00E599] font-bold' : 'text-[#FF4D6A] font-bold'}>
                                    {g.passed ? 'PASS' : 'BLOCK'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })()
                    ))}
                </div>
              </div>
            )}

            {/* 4. ALERTS: Notifications Settings + Brigg Categories + Sound Effects Studio */}
            {tab === 'ALERTS' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1E2330]">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-100">
                      Notifications, Alert Categories &amp; Sound Effects
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Control 6 screen positions, toast limits, Brigg workflow alert toggles, and custom audio cues per event.
                    </p>
                  </div>
                  {onOpenAlertsDrawer && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAlertsDrawer();
                      }}
                      className="px-2.5 py-1 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#7C5CFF]/60 text-[11px] font-mono text-[#C4B5FD] shrink-0"
                    >
                      Custom Alert Rules →
                    </button>
                  )}
                </div>

                <NotificationSettingsControls
                  prefs={notificationPrefs}
                  onChangePrefs={onChangeNotificationPrefs}
                  activeBarCount={activeBuyBarCount}
                  onClearAll={onClearAllBuyNotifications}
                  showExtendedBriggControls
                />
              </div>
            )}

            {/* 5. DISCOVERY: Token Filters, Liquidity / Volume / MC / Risk Presets */}
            {tab === 'DISCOVERY' && (
              <div className="space-y-4">
                <div className="pb-3 border-b border-[#1E2330]">
                  <h3 className="font-display text-sm font-semibold text-slate-100">
                    Token Discovery &amp; Risk Screening Filters
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Configure candidate pool limits, liquidity floors, staleness gates, and initial risk/scam filter presets.
                  </p>
                </div>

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
                      <div className="p-2 rounded-sm border border-[#1E2330] bg-[#0C0E14]">
                        <div className="text-[10px] text-slate-400 font-sans">Discovered</div>
                        <div className="text-sm font-bold text-slate-100">{scannerFunnel.discovered_count}</div>
                      </div>
                      <div className="p-2 rounded-sm border border-[#1E2330] bg-[#0C0E14]">
                        <div className="text-[10px] text-slate-400 font-sans">Valid</div>
                        <div className="text-sm font-bold text-sky-300">{scannerFunnel.valid_count}</div>
                      </div>
                      <div className="p-2 rounded-sm border border-[#1E2330] bg-[#0C0E14]">
                        <div className="text-[10px] text-slate-400 font-sans">Pass Filters</div>
                        <div className="text-sm font-bold text-[#C4B5FD]">{scannerFunnel.passed_filters_count}</div>
                      </div>
                      <div className="p-2 rounded-sm border border-[#1E2330] bg-[#0C0E14]">
                        <div className="text-[10px] text-slate-400 font-sans">Analyzed</div>
                        <div className="text-sm font-bold text-amber-300">{scannerFunnel.quality_candidates_count}</div>
                      </div>
                      <div className="p-2 rounded-sm border border-[#1E2330] bg-[#0C0E14]">
                        <div className="text-[10px] text-slate-400 font-sans">Top Ranked</div>
                        <div className="text-sm font-bold text-[#00E599]">{scannerFunnel.top_displayed_count}</div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="font-display font-semibold text-slate-100">
                        Pool Limits, Liquidity Floors &amp; Freshness
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        Applied directly to the Brigg discovery pipeline (Discover → Filter → Score → Rank).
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

                {/* Risk, Scam, Market Cap & Age Presets */}
                <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-3">
                  <div>
                    <h4 className="font-display font-semibold text-slate-100">
                      Active Discovery &amp; Risk/Scam Filter Preset ({presets.length})
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      Select an active Market Cap, Age, Concentration, Sniper &amp; Bundle filter envelope.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {presets.map((p) => {
                      const isActive = activePreset === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => onChangeActivePreset(p.id)}
                          className={`p-3 rounded-sm border text-left font-mono text-[11px] space-y-1 tabular-nums transition-colors ${
                            isActive
                              ? 'border-[#00E599]/60 bg-[#00E599]/8'
                              : 'border-[#1E2330] bg-[#0C0E14] hover:border-[#2C3448]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-xs font-semibold text-slate-100">
                              {p.label}
                            </span>
                            {isActive && <span className="text-[10px] text-[#00E599] font-bold">ACTIVE</span>}
                          </div>
                          <div className="text-slate-300">
                            MC: ${p.min_mc_usd.toLocaleString()} – ${p.max_mc_usd.toLocaleString()}
                          </div>
                          <div className="text-slate-300">
                            Liq Min: ${p.min_liquidity_usd.toLocaleString()} · Age: {p.min_age_minutes}m – {p.max_age_minutes}m
                          </div>
                          <div className="text-slate-400">
                            Top10 ≤ {p.max_top10_pct}% · Dev ≤ {p.max_dev_pct}% · Sniper ≤ {p.max_sniper_pct}% · Bundle ≤ {p.max_bundle_pct}%
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 6. DATA & GUIDE: Feeds, Refresh Cadence, App Install, Video Tutorials & Glossary */}
            {tab === 'DATA' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1E2330]">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-100">
                      Data Sources, Refresh &amp; Terminal Guide
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Provider connectivity, scanner refresh frequency, real-UI video tutorials, and terminology.
                    </p>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Data and guide subsections"
                    className="inline-flex items-center p-0.5 rounded-sm border border-[#1E2330] bg-[#08090D] font-mono text-[11px] shrink-0"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={dataSubView === 'FEEDS'}
                      onClick={() => setDataSubView('FEEDS')}
                      className={`px-2.5 py-1 rounded-sm transition-colors whitespace-nowrap ${
                        dataSubView === 'FEEDS'
                          ? 'bg-[#7C5CFF]/20 text-[#C4B5FD] font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Data Feeds
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={dataSubView === 'GUIDE'}
                      onClick={() => setDataSubView('GUIDE')}
                      className={`px-2.5 py-1 rounded-sm transition-colors whitespace-nowrap ${
                        dataSubView === 'GUIDE'
                          ? 'bg-[#7C5CFF]/20 text-[#C4B5FD] font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Tutorials &amp; Guide
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={dataSubView === 'GLOSSARY'}
                      onClick={() => setDataSubView('GLOSSARY')}
                      className={`px-2.5 py-1 rounded-sm transition-colors whitespace-nowrap ${
                        dataSubView === 'GLOSSARY'
                          ? 'bg-[#7C5CFF]/20 text-[#C4B5FD] font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Glossary ({glossaryEntries.length})
                    </button>
                  </div>
                </div>

                {dataSubView === 'FEEDS' && (
                  <div className="space-y-4">
                    {/* Session Summary & Refresh Frequency */}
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

                    <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h4 className="font-display font-semibold text-slate-100">
                          Scanner Update Frequency
                        </h4>
                        <p className="text-[11px] text-slate-400">
                          Control automatic discovery pool polling interval across DexScreener &amp; Solana feeds.
                        </p>
                      </div>
                      <div className="inline-flex items-center p-0.5 rounded-sm border border-[#1E2330] bg-[#0C0E14] font-mono text-[11px]">
                        {([0, 15, 30, 60] as const).map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => onChangeAutoRefreshSec(sec)}
                            className={`px-2.5 py-1 rounded-sm transition-colors ${
                              autoRefreshSec === sec
                                ? 'bg-[#00E599]/18 text-[#00E599] font-semibold'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {sec === 0 ? 'Paused' : `${sec}s`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <PWAInstallButton variant="card" />

                    {obs && (
                      <div className="p-4 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-3">
                        <div>
                          <h4 className="font-display font-semibold text-slate-100">
                            Approved Data Providers &amp; Health
                          </h4>
                          <p className="text-[10px] font-mono text-slate-400 tabular-nums mt-0.5">
                            Database: {obs.database_status} · Avg Latency: {obs.pipeline_metrics.avg_processing_latency_ms} ms
                          </p>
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

                {dataSubView === 'GUIDE' && (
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
                )}

                {dataSubView === 'GLOSSARY' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="font-display font-semibold text-slate-100">
                          Auto-Updating Trading Glossary
                        </h4>
                        <p className="text-[11px] text-slate-400">
                          Automatically learns new terms from live token streams &amp; social trackers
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
                        >
                          <RefreshCw className="w-3 h-3 text-[#00E599]" />
                          Sync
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
                        <input
                          type="text"
                          value={newTerm}
                          onChange={(e) => setNewTerm(e.target.value)}
                          placeholder="Term (e.g., Liquidity Sweep, Jeet, CTO)..."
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
                            Save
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
          </div>
        </div>
      </div>
    </div>
  );
};
