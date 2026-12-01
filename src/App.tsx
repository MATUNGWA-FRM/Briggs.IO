import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  ExternalLink,
  Maximize2,
  Minimize2,
  PanelLeftOpen,
  PanelRightOpen,
  Plus,
  ShieldCheck,
  ShieldX,
  X,
} from 'lucide-react';
import { AlertsDrawer } from './components/AlertsDrawer';
import { AnalysisOverviewPanel } from './components/AnalysisOverviewPanel';
import { BottomUtilityBar } from './components/BottomUtilityBar';
import { BriggChart } from './components/BriggChart';
import { BubbleMap2D } from './components/BubbleMap2D';
import { BubbleMap3D } from './components/BubbleMap3D';
import {
  BUY_NOTIFICATION_TTL_MS,
  BUY_POPUP_TTL_MS,
  BuyNotificationStack,
  dismissPopupNotificationById,
  pruneExpiredBuyNotifications,
  removeBuyNotificationById,
  type BuyNotificationItem,
} from './components/BuyNotificationStack';
import { ChecklistAndPredictionsPanel } from './components/ChecklistAndPredictionsPanel';
import { ForensicsPanel } from './components/ForensicsPanel';
import { HoldersIntelligencePanel } from './components/HoldersIntelligencePanel';
import { LiquidityVolumePanel } from './components/LiquidityVolumePanel';
import { LiveSocialTracker } from './components/LiveSocialTracker';
import { LiveTradesTape } from './components/LiveTradesTape';
import { ModelUpdateCenter } from './components/ModelUpdateCenter';
import { ScorePanel } from './components/ScorePanel';
import {
  SettingsObservabilityModal,
  type SettingsTabId,
} from './components/SettingsObservabilityModal';
import { SocialNarrativePanel } from './components/SocialNarrativePanel';
import { TokenScanner } from './components/TokenScanner';
import { TopBar } from './components/TopBar';
import { TutorialLibraryModal } from './components/TutorialLibraryModal';
import { TutorialPlayerOverlay } from './components/TutorialPlayerOverlay';
import type { BubbleMapNode, BubbleMapPayload } from './server/graph/bubbleMapBuilder';
import {
  clampNumber,
  LAYOUT_PRESETS,
  loadSavedLayout,
  resetSavedLayout,
  saveLayout,
  WORKSPACE_TABS_META,
  type LayoutPresetId,
  type ScannerDockSide,
  type WorkspaceDensity,
  type WorkspaceLayoutState,
  type WorkspaceTabId,
} from './shared/layoutConfig';
import {
  loadSavedNotificationPrefs,
  saveNotificationPrefs,
  type BriggNotificationCategory,
  type BriggSoundEventKey,
  type NotificationNavTarget,
  type NotificationPrefs,
  type NotificationSeverity,
} from './shared/notificationConfig';
import {
  loadChartMarkerSettings,
  loadExecutionSettings,
  loadStagedSimOrders,
  saveChartMarkerSettings,
  saveExecutionSettings,
  saveStagedSimOrders,
  type ExecutionSettings,
  type StagedOrderItem,
} from './shared/executionConfig';
import {
  applyThemeCssVars,
  getChartPaletteForTheme,
  loadAppearanceSettings,
  loadSavedThemeColors,
  resetAppearanceSettings,
  resetDefaultThemeColors,
  saveAppearanceSettings,
  saveThemeColors,
  THEME_MODE_METAS,
  type AppearanceSettings,
  type TerminalThemeColors,
} from './shared/themeConfig';
import {
  addCustomGlossaryTerm,
  extractGlossaryTermsFromContext,
  loadSavedGlossaryEntries,
  mergeGlossaryEntries,
  removeGlossaryTerm,
  saveGlossaryEntries,
  type TerminologyEntry,
} from './shared/terminology';
import { evaluateLiveSignal } from './shared/liveSignalEngine';
import {
  loadChartAiOverlaySettings,
  loadChartIndicatorStates,
  loadLiveSignalSettings,
  loadScannerEngineConfig,
  loadSignalEngineThresholds,
  saveChartAiOverlaySettings,
  saveChartIndicatorStates,
  saveLiveSignalSettings,
  saveScannerEngineConfig,
  saveSignalEngineThresholds,
  type ChartAiOverlaySettings,
  type ChartIndicatorStates,
  type LiveSignalSettings,
  type ScannerEngineConfig,
  type SignalEngineThresholds,
} from './shared/terminalSettings';
import {
  loadSavedWatchlist,
  removeWatchlistItem,
  saveWatchlist,
  upsertWatchlistItem,
  type WatchlistItem,
} from './shared/watchlistConfig';
import {
  DEFAULT_TUTORIAL_PROGRESS,
  loadTutorialPrefs,
  loadTutorialProgress,
  saveTutorialPrefs,
  saveTutorialProgress,
  type TutorialChapterScript,
  type TutorialProgressState,
  type TutorialUiAction,
  type TutorialUserPrefs,
} from './shared/tutorialCatalog';
import { playBriggEventSound, playPadreNotificationSound } from './shared/tutorialAudio';
import {
  cancelTutorialSpeech,
  getAvailableTutorialVoices,
  isSpeechSupported,
  pickDefaultVoiceURI,
  type VoiceOption,
} from './shared/tutorialSpeech';
import type {
  AlertEvent,
  AlertRule,
  BriggFilterPreset,
  BriggMode,
  ChartMarkerSettings,
  ChartTimeframe,
  DiscoveryViewFilter,
  Horizon,
  HumanOverrideRecord,
  LiveMarketTick,
  LiveSignalState,
  LiveTradeEvent,
  MarketRegimeState,
  RemovedScannerTokenNotice,
  ScannerFunnelStats,
  ScannerTokenSummary,
  SocialMentionEvent,
  TokenFullAnalysis,
} from './shared/types';

interface TokenAnalysisResponse extends TokenFullAnalysis {
  bubble_map: BubbleMapPayload;
}

const DEFAULT_TOKEN = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'; // BONK on Solana

function formatCompactUsd(val: number): string {
  if (val >= 1_000_000_000) return `$${(val / 1_000_000_000).toFixed(2)}B`;
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(1)}K`;
  return `$${Math.round(val).toLocaleString()}`;
}

export default function App() {
  const [mode, setMode] = useState<BriggMode>('SHITCOIN');
  const [horizon, setHorizon] = useState<Horizon>('15M');
  const [timeframe, setTimeframe] = useState<ChartTimeframe>('15M');
  const [activeView, setActiveView] = useState<'TERMINAL' | 'MODEL_CENTER'>('TERMINAL');

  const [layout, setLayout] = useState<WorkspaceLayoutState>(() => loadSavedLayout());
  const [addTabOpen, setAddTabOpen] = useState(false);
  const addTabWrapRef = useRef<HTMLDivElement | null>(null);
  const [resizingAxis, setResizingAxis] = useState<'left' | 'right' | 'chart' | null>(null);
  const dragStateRef = useRef<{
    axis: 'left' | 'right' | 'chart';
    startX: number;
    startY: number;
    startVal: number;
  } | null>(null);

  const [preset, setPreset] = useState<BriggFilterPreset['id']>('GENERAL');
  const [sortBy, setSortBy] = useState('opportunity');
  const [discoveryView, setDiscoveryView] = useState<DiscoveryViewFilter>('PRIMARY');
  const [scannerTokens, setScannerTokens] = useState<ScannerTokenSummary[]>([]);
  const [removedTokens, setRemovedTokens] = useState<RemovedScannerTokenNotice[]>([]);
  const [scannerLoading, setScannerLoading] = useState(true);
  const [autoRefreshSec, setAutoRefreshSec] = useState<0 | 15 | 30 | 60>(30);
  const [countdownSec, setCountdownSec] = useState<number>(30);
  const [newAddresses, setNewAddresses] = useState<Set<string>>(() => new Set());
  const seenAddressesRef = useRef<Set<string>>(new Set());
  const [regime, setRegime] = useState<MarketRegimeState | undefined>(undefined);

  const [selectedAddress, setSelectedAddress] = useState<string>(DEFAULT_TOKEN);
  const [executionSettings, setExecutionSettings] = useState<ExecutionSettings>(() =>
    loadExecutionSettings()
  );
  const positionSizeUsd = executionSettings.positionSizeUsd;
  const setPositionSizeUsd = useCallback((usd: number) => {
    setExecutionSettings((prev) => ({ ...prev, positionSizeUsd: usd }));
  }, []);
  const [stagedOrders, setStagedOrders] = useState<StagedOrderItem[]>(() =>
    loadStagedSimOrders()
  );
  const [chartMarkerSettings, setChartMarkerSettings] = useState<ChartMarkerSettings>(() =>
    loadChartMarkerSettings()
  );
  const [analysis, setAnalysis] = useState<TokenAnalysisResponse | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [streaming, setStreaming] = useState(true);
  const [liveTick, setLiveTick] = useState<LiveMarketTick | null>(null);
  const [recentTrades, setRecentTrades] = useState<LiveTradeEvent[]>([]);
  const [socialFeed, setSocialFeed] = useState<SocialMentionEvent[]>([]);
  const [socialStreaming, setSocialStreaming] = useState(true);
  const [socialLoading, setSocialLoading] = useState(false);
  const [pricePulse, setPricePulse] = useState<'UP' | 'DOWN' | 'FLAT'>('FLAT');
  const prevPriceRef = useRef<number>(0);

  const [liveSignalSettings, setLiveSignalSettings] = useState<LiveSignalSettings>(() =>
    loadLiveSignalSettings()
  );
  const [signalThresholds, setSignalThresholds] = useState<SignalEngineThresholds>(() =>
    loadSignalEngineThresholds()
  );
  const [indicatorStates, setIndicatorStates] = useState<ChartIndicatorStates>(() =>
    loadChartIndicatorStates()
  );
  const [scannerConfig, setScannerConfig] = useState<ScannerEngineConfig>(() =>
    loadScannerEngineConfig()
  );
  const [scannerFunnel, setScannerFunnel] = useState<ScannerFunnelStats | undefined>(undefined);
  const [aiOverlaySettings, setAiOverlaySettings] = useState<ChartAiOverlaySettings>(() =>
    loadChartAiOverlaySettings()
  );
  const [liveSignal, setLiveSignal] = useState<LiveSignalState | null>(null);

  const selectedAddressRef = useRef<string>(selectedAddress);
  const analysisRef = useRef<TokenAnalysisResponse | null>(null);
  const modeRef = useRef<BriggMode>(mode);
  const prevScannerModeRef = useRef<BriggMode | null>(null);
  const liveSignalMetricsRef = useRef<{
    ema9: number;
    ema21: number;
    vwap: number;
    rsi14: number;
    avgGain: number;
    avgLoss: number;
    lastPrice: number;
    support: number;
    resistance: number;
  }>({
    ema9: 0,
    ema21: 0,
    vwap: 0,
    rsi14: 50,
    avgGain: 0.0001,
    avgLoss: 0.0001,
    lastPrice: 0,
    support: 0,
    resistance: 0,
  });

  useEffect(() => {
    selectedAddressRef.current = selectedAddress;
  }, [selectedAddress]);

  useEffect(() => {
    analysisRef.current = analysis;
  }, [analysis]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const [copiedCa, setCopiedCa] = useState(false);
  const [selectedWallet, setSelectedWallet] = useState<BubbleMapNode | null>(null);
  const [recordingPred, setRecordingPred] = useState(false);

  const [alertsOpen, setAlertsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [alertRules, setAlertRules] = useState<AlertRule[]>([]);
  const [alertEvents, setAlertEvents] = useState<AlertEvent[]>([]);
  const [buyNotifications, setBuyNotifications] = useState<BuyNotificationItem[]>([]);
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPrefs>(() =>
    loadSavedNotificationPrefs()
  );
  const [appearance, setAppearance] = useState<AppearanceSettings>(() => loadAppearanceSettings());
  const [themeColors, setThemeColors] = useState<TerminalThemeColors>(() => loadSavedThemeColors());
  const [glossaryEntries, setGlossaryEntries] = useState<TerminologyEntry[]>(() =>
    loadSavedGlossaryEntries()
  );
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(() => loadSavedWatchlist());
  const [lastGlossaryAddedCount, setLastGlossaryAddedCount] = useState<number>(0);
  const [toastNowMs, setToastNowMs] = useState<number>(() => Date.now());
  const lastBuyToastMsRef = useRef<number>(0);
  const lastSignalNoticeRef = useRef<{ addr: string; signal: string }>({ addr: '', signal: '' });
  const notificationPrefsRef = useRef<NotificationPrefs>(notificationPrefs);

  // Real-UI Video Tutorial System State (scripts lazy-loaded on demand)
  const [tutorialLibraryOpen, setTutorialLibraryOpen] = useState(false);
  const [activeTutorialScript, setActiveTutorialScript] = useState<TutorialChapterScript | null>(null);
  const [tutorialLoading, setTutorialLoading] = useState(false);
  const [tutorialInitialSec, setTutorialInitialSec] = useState(0);
  const [tutorialPrefs, setTutorialPrefs] = useState<TutorialUserPrefs>(() => loadTutorialPrefs());
  const [tutorialProgress, setTutorialProgress] = useState<TutorialProgressState>(() =>
    loadTutorialProgress()
  );
  const [availableVoices, setAvailableVoices] = useState<VoiceOption[]>([]);
  const [tutorialRequestedSettingsTab, setTutorialRequestedSettingsTab] =
    useState<SettingsTabId | null>(null);
  const [tutorialScoreExpand, setTutorialScoreExpand] = useState<boolean | null>(null);
  const tutorialSnapshotRef = useRef<{
    activeView: 'TERMINAL' | 'MODEL_CENTER';
    mode: BriggMode;
    activeTab: WorkspaceTabId;
    liveSignalEnabled: boolean;
  } | null>(null);

  // Persist layout, appearance, theme colors, execution presets, chart markers, glossary & preferences to localStorage
  useEffect(() => {
    saveLayout(layout);
  }, [layout]);

  useEffect(() => {
    applyThemeCssVars(themeColors, appearance);
    saveAppearanceSettings(appearance);
    saveThemeColors(themeColors);
  }, [themeColors, appearance]);

  useEffect(() => {
    saveExecutionSettings(executionSettings);
  }, [executionSettings]);

  useEffect(() => {
    saveStagedSimOrders(stagedOrders);
  }, [stagedOrders]);

  useEffect(() => {
    saveChartMarkerSettings(chartMarkerSettings);
  }, [chartMarkerSettings]);

  useEffect(() => {
    saveGlossaryEntries(glossaryEntries);
  }, [glossaryEntries]);

  useEffect(() => {
    saveWatchlist(watchlist);
  }, [watchlist]);

  useEffect(() => {
    notificationPrefsRef.current = notificationPrefs;
    saveNotificationPrefs(notificationPrefs);
  }, [notificationPrefs]);

  const emitBriggNotification = useCallback(
    (input: {
      id: string;
      address: string;
      symbol: string;
      price_usd: number;
      amount_usd: number;
      maker_short: string;
      source: LiveTradeEvent['source'];
      category: BriggNotificationCategory;
      event_key: BriggSoundEventKey;
      severity: NotificationSeverity;
      title: string;
      message: string;
      nav_target?: NotificationNavTarget;
      action_label?: string;
    }) => {
      const prefs = notificationPrefsRef.current;
      const categoryEnabled = prefs.categories?.[input.category] ?? true;
      const now = Date.now();
      setToastNowMs(now);
      const showPopup = prefs.popupsEnabled && categoryEnabled;
      const nextNotice: BuyNotificationItem = {
        ...input,
        created_at_ms: now,
        popup_expires_at_ms: now + (prefs.displayDurationMs || BUY_POPUP_TTL_MS),
        expires_at_ms: now + BUY_NOTIFICATION_TTL_MS,
        popup_dismissed: !showPopup,
      };
      setBuyNotifications((prev) =>
        [nextNotice, ...pruneExpiredBuyNotifications(prev, now)].slice(0, 24)
      );
      if (showPopup && prefs.soundEnabled) {
        playBriggEventSound({ prefs, eventKey: input.event_key });
      }
    },
    []
  );

  useEffect(() => {
    saveLiveSignalSettings(liveSignalSettings);
  }, [liveSignalSettings]);

  useEffect(() => {
    saveSignalEngineThresholds(signalThresholds);
  }, [signalThresholds]);

  useEffect(() => {
    saveChartIndicatorStates(indicatorStates);
  }, [indicatorStates]);

  useEffect(() => {
    saveScannerEngineConfig(scannerConfig);
  }, [scannerConfig]);

  useEffect(() => {
    saveChartAiOverlaySettings(aiOverlaySettings);
  }, [aiOverlaySettings]);

  useEffect(() => {
    saveTutorialPrefs(tutorialPrefs);
  }, [tutorialPrefs]);

  useEffect(() => {
    saveTutorialProgress(tutorialProgress);
  }, [tutorialProgress]);

  // Populate changeable platform voices when available
  useEffect(() => {
    if (!isSpeechSupported()) return;
    const refreshVoices = () => {
      const list = getAvailableTutorialVoices();
      setAvailableVoices(list);
      if (list.length > 0) {
        setTutorialPrefs((prev) =>
          prev.voiceURI ? prev : { ...prev, voiceURI: pickDefaultVoiceURI(list, prev.subtitleLang) }
        );
      }
    };
    refreshVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', refreshVoices);
    };
  }, []);

  // Auto-update Glossary whenever new trading/slang words appear in live analysis or social feeds
  const syncGlossaryFromContext = useCallback(() => {
    const detected = extractGlossaryTermsFromContext({
      analysis,
      socialEvents: socialFeed,
    });
    if (detected.length === 0) return;
    setGlossaryEntries((prev) => {
      const { entries, addedCount } = mergeGlossaryEntries(prev, detected);
      if (addedCount > 0) {
        setLastGlossaryAddedCount(addedCount);
      }
      return entries;
    });
  }, [analysis, socialFeed]);

  useEffect(() => {
    syncGlossaryFromContext();
  }, [syncGlossaryFromContext]);

  // 250ms tick while 2.5s pop-up is active (1s thereafter) for 2-minute notification bar
  useEffect(() => {
    if (buyNotifications.length === 0) return;
    const nowInit = Date.now();
    const hasActivePopup =
      notificationPrefs.popupsEnabled &&
      buyNotifications.some((n) => !n.popup_dismissed && n.popup_expires_at_ms > nowInit);
    const intervalMs = hasActivePopup ? 250 : 1000;
    const timer = setInterval(() => {
      const now = Date.now();
      setToastNowMs(now);
      setBuyNotifications((prev) => pruneExpiredBuyNotifications(prev, now));
    }, intervalMs);
    return () => clearInterval(timer);
  }, [buyNotifications, notificationPrefs.popupsEnabled]);

  // Close inline "+ Add Tab" dropdown on outside click
  useEffect(() => {
    if (!addTabOpen) return;
    const onDown = (e: MouseEvent) => {
      if (addTabWrapRef.current && !addTabWrapRef.current.contains(e.target as Node)) {
        setAddTabOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [addTabOpen]);

  // Global pointer drag listeners for panel splitters
  useEffect(() => {
    if (!resizingAxis) return;
    const onMove = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      if (!ds) return;
      if (ds.axis === 'left') {
        const delta = e.clientX - ds.startX;
        const signedDelta = layout.scannerSide === 'RIGHT' ? -delta : delta;
        const nextW = clampNumber(ds.startVal + signedDelta, 230, 460, 308);
        setLayout((prev) => ({ ...prev, presetId: 'CUSTOM', leftWidth: nextW }));
      } else if (ds.axis === 'right') {
        const nextW = clampNumber(ds.startVal - (e.clientX - ds.startX), 250, 480, 332);
        setLayout((prev) => ({ ...prev, presetId: 'CUSTOM', rightWidth: nextW }));
      } else if (ds.axis === 'chart') {
        const nextH = clampNumber(ds.startVal + (e.clientY - ds.startY), 200, 580, 335);
        setLayout((prev) => ({ ...prev, presetId: 'CUSTOM', chartHeight: nextH }));
      }
    };
    const onUp = () => {
      dragStateRef.current = null;
      setResizingAxis(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [resizingAxis]);

  const startResize = (axis: 'left' | 'right' | 'chart', e: React.PointerEvent) => {
    e.preventDefault();
    const startVal =
      axis === 'left' ? layout.leftWidth : axis === 'right' ? layout.rightWidth : layout.chartHeight;
    dragStateRef.current = {
      axis,
      startX: e.clientX,
      startY: e.clientY,
      startVal,
    };
    setResizingAxis(axis);
  };

  const handleApplyPreset = (presetId: Exclude<LayoutPresetId, 'CUSTOM'>) => {
    const p = LAYOUT_PRESETS[presetId];
    setLayout({ ...p, openTabs: [...p.openTabs] });
  };

  const handleTogglePanel = (panel: 'showScanner' | 'showChart' | 'showLowerPanel' | 'showScorePanel') => {
    setLayout((prev) => ({
      ...prev,
      presetId: 'CUSTOM',
      [panel]: !prev[panel],
    }));
  };

  const handleToggleTab = (tabId: WorkspaceTabId) => {
    setLayout((prev) => {
      const exists = prev.openTabs.includes(tabId);
      if (exists) {
        const nextTabs = prev.openTabs.filter((t) => t !== tabId);
        const nextActive =
          prev.activeTab === tabId ? nextTabs[0] || tabId : prev.activeTab;
        return {
          ...prev,
          presetId: 'CUSTOM',
          openTabs: nextTabs,
          activeTab: nextActive,
        };
      }
      return {
        ...prev,
        presetId: 'CUSTOM',
        showLowerPanel: true,
        openTabs: [...prev.openTabs, tabId],
        activeTab: tabId,
      };
    });
  };

  const handleOpenTab = (tabId: WorkspaceTabId) => {
    setLayout((prev) => ({
      ...prev,
      presetId: 'CUSTOM',
      showLowerPanel: true,
      openTabs: prev.openTabs.includes(tabId) ? prev.openTabs : [...prev.openTabs, tabId],
      activeTab: tabId,
    }));
  };

  const handleRemoveTab = (tabId: WorkspaceTabId) => {
    setLayout((prev) => {
      const nextTabs = prev.openTabs.filter((t) => t !== tabId);
      const nextActive = prev.activeTab === tabId ? nextTabs[0] || tabId : prev.activeTab;
      return {
        ...prev,
        presetId: 'CUSTOM',
        openTabs: nextTabs,
        activeTab: nextActive,
      };
    });
  };

  const handleChangeDensity = (density: WorkspaceDensity) => {
    setLayout((prev) => ({ ...prev, presetId: 'CUSTOM', density }));
  };

  const handleChangeScannerSide = (scannerSide: ScannerDockSide) => {
    setLayout((prev) => ({ ...prev, presetId: 'CUSTOM', scannerSide }));
  };

  const handleResetLayout = () => {
    setLayout(resetSavedLayout());
  };

  const handleResetDefaultColors = () => {
    const defaults = resetDefaultThemeColors();
    setThemeColors(defaults);
  };

  const handleResetAppearance = () => {
    setAppearance(resetAppearanceSettings());
  };

  const handleCycleThemeMode = () => {
    const ids = THEME_MODE_METAS.map((m) => m.id);
    const idx = ids.indexOf(appearance.theme);
    const nextTheme = ids[(idx + 1) % ids.length];
    setAppearance((prev) => ({ ...prev, theme: nextTheme }));
  };

  const loadAlerts = useCallback(async () => {
    try {
      const resp = await fetch('/api/alerts');
      const data = await resp.json();
      setAlertRules(data.rules || []);
      setAlertEvents(data.events || []);
    } catch {
      // ignore transient alert load error
    }
  }, []);

  const loadScanner = useCallback(
    async (searchQuery?: string, forceRefresh = false) => {
      setScannerLoading(true);
      try {
        const params = new URLSearchParams({
          mode,
          horizon,
          preset,
          sortBy,
          discoveryView,
          discoveredLimit: String(scannerConfig.discoveredPoolLimit),
          qualityLimit: String(scannerConfig.qualityCandidatesLimit),
          topLimit: String(scannerConfig.topOpportunitiesLimit),
          minLiquidity: String(scannerConfig.minLiquidityUsd),
          maxStaleSeconds: String(scannerConfig.maxStaleSeconds),
        });
        if (searchQuery) params.set('q', searchQuery);
        if (forceRefresh) params.set('refresh', 'true');
        const resp = await fetch(`/api/scanner?${params.toString()}`);
        const data = await resp.json();
        if (Array.isArray(data.tokens)) {
          const incoming = data.tokens as ScannerTokenSummary[];
          if (seenAddressesRef.current.size > 0) {
            const newlyDiscovered = new Set<string>();
            let firstNewToken: ScannerTokenSummary | null = null;
            for (const tok of incoming) {
              if (!seenAddressesRef.current.has(tok.address)) {
                newlyDiscovered.add(tok.address);
                if (!firstNewToken) firstNewToken = tok;
              }
            }
            if (newlyDiscovered.size > 0) {
              setNewAddresses(newlyDiscovered);
              if (firstNewToken) {
                emitBriggNotification({
                  id: `disc_${firstNewToken.address}_${Date.now()}`,
                  address: firstNewToken.address,
                  symbol: firstNewToken.symbol,
                  price_usd: firstNewToken.price_usd,
                  amount_usd: firstNewToken.liquidity_usd,
                  maker_short: 'Brigg Discovery',
                  source: 'LIVE_DEXSCREENER',
                  category: 'TOKEN_DISCOVERY',
                  event_key: 'NEW_TOKEN_DISCOVERED',
                  severity: 'INFO',
                  title: `DISCOVERED · ${firstNewToken.symbol}`,
                  message:
                    newlyDiscovered.size > 1
                      ? `${newlyDiscovered.size} new quality candidates passed filters (Opp ${firstNewToken.opportunity_score})`
                      : `Opp ${firstNewToken.opportunity_score} · Liq ${formatCompactUsd(firstNewToken.liquidity_usd)}`,
                  nav_target: 'TOKEN',
                  action_label: 'Analyze',
                });
              }
            }
          }
          for (const tok of incoming) {
            seenAddressesRef.current.add(tok.address);
          }

          setScannerTokens(incoming);
          setRemovedTokens(Array.isArray(data.removed_tokens) ? data.removed_tokens : []);
          setRegime(data.regime);
          if (data.funnel) setScannerFunnel(data.funnel);
          const modeChanged = prevScannerModeRef.current !== mode;
          prevScannerModeRef.current = mode;

          if (searchQuery && incoming.length > 0) {
            setSelectedAddress(incoming[0].address);
          } else if (modeChanged && incoming.length > 0) {
            const currentAddr = selectedAddressRef.current;
            const inList = incoming.some((t) => t.address === currentAddr);
            const currentClassifiedMatches =
              analysisRef.current?.forensics?.address === currentAddr &&
              analysisRef.current?.score_panel?.classification?.classified_mode === mode;
            if (!inList && !currentClassifiedMatches) {
              setSelectedAddress(incoming[0].address);
            }
          }
        }
      } catch (err) {
        setErrorBanner(`Scanner unavailable: ${String(err)}`);
      } finally {
        setScannerLoading(false);
        if (autoRefreshSec > 0) {
          setCountdownSec(autoRefreshSec);
        }
      }
    },
    [mode, horizon, preset, sortBy, discoveryView, autoRefreshSec, scannerConfig, emitBriggNotification]
  );

  const loadSocialFeed = useCallback(async (targetAddress = selectedAddress) => {
    setSocialLoading(true);
    try {
      const resp = await fetch(`/api/social/${encodeURIComponent(targetAddress)}`);
      const data = await resp.json();
      if (Array.isArray(data.events)) {
        setSocialFeed(data.events);
      }
    } catch {
      // ignore transient social feed fetch errors
    } finally {
      setSocialLoading(false);
    }
  }, [selectedAddress]);

  const loadTokenAnalysis = useCallback(async () => {
    setAnalysisLoading(true);
    setErrorBanner(null);
    setLiveTick(null);
    setRecentTrades([]);
    setSocialFeed([]);
    prevPriceRef.current = 0;
    try {
      const params = new URLSearchParams({
        mode,
        horizon,
        timeframe,
        positionSizeUsd: String(positionSizeUsd),
      });
      const resp = await fetch(`/api/token/${encodeURIComponent(selectedAddress)}?${params.toString()}`);
      const data = await resp.json();
      if (!resp.ok) {
        setErrorBanner(data.error || 'Failed to analyze token address');
        return;
      }
      setAnalysis(data);
      setLiveSignal(data.score_panel?.live_signal ?? null);
      const candles = data.chart?.candles || [];
      const lastCandle = candles[candles.length - 1];
      const spot = data.forensics?.price_usd || lastCandle?.close || 0;
      const rsiInit = lastCandle?.rsi14 ?? 50;
      liveSignalMetricsRef.current = {
        ema9: lastCandle?.ema9 ?? spot,
        ema21: lastCandle?.ema21 ?? spot,
        vwap: lastCandle?.vwap ?? spot,
        rsi14: rsiInit,
        avgGain: Math.max(spot * 0.002, (rsiInit / 100) * spot * 0.01),
        avgLoss: Math.max(spot * 0.002, ((100 - rsiInit) / 100) * spot * 0.01),
        lastPrice: spot,
        support: data.chart?.support_levels?.[0] ?? spot * 0.94,
        resistance: data.chart?.resistance_levels?.[0] ?? spot * 1.08,
      };
      prevPriceRef.current = spot;
      setSelectedWallet(null);
      loadAlerts();
      loadSocialFeed(selectedAddress);
    } catch (err) {
      setErrorBanner(`Analysis error: ${String(err)}`);
    } finally {
      setAnalysisLoading(false);
    }
  }, [selectedAddress, mode, horizon, timeframe, positionSizeUsd, loadAlerts, loadSocialFeed]);

  useEffect(() => {
    loadScanner();
  }, [loadScanner]);

  // Automatic scanner countdown & reload for newly listed Solana pairs
  useEffect(() => {
    if (autoRefreshSec <= 0 || activeView !== 'TERMINAL') {
      setCountdownSec(autoRefreshSec);
      return;
    }
    setCountdownSec(autoRefreshSec);
    const timer = setInterval(() => {
      setCountdownSec((prev) => {
        if (prev <= 1) {
          void loadScanner(undefined, true);
          return autoRefreshSec;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [autoRefreshSec, activeView, loadScanner]);

  useEffect(() => {
    loadTokenAnalysis();
  }, [loadTokenAnalysis]);

  // Real-Time SSE Candle, Orderflow & Social Tracker Stream (/api/stream/:address)
  useEffect(() => {
    if (!streaming || !selectedAddress || activeView !== 'TERMINAL') return;

    const url = `/api/stream/${encodeURIComponent(selectedAddress)}?timeframe=${encodeURIComponent(timeframe)}`;
    const es = new EventSource(url);

    const onTick = (evt: MessageEvent) => {
      try {
        const tick = JSON.parse(evt.data) as LiveMarketTick;
        setLiveTick(tick);

        if (prevPriceRef.current > 0) {
          if (tick.price_usd > prevPriceRef.current) setPricePulse('UP');
          else if (tick.price_usd < prevPriceRef.current) setPricePulse('DOWN');
        }
        prevPriceRef.current = tick.price_usd;

        const activeAnalysis = analysisRef.current;
        if (activeAnalysis && activeAnalysis.forensics.address === tick.address) {
          const m = liveSignalMetricsRef.current;
          const prevP = m.lastPrice > 0 ? m.lastPrice : tick.price_usd;
          const delta = tick.price_usd - prevP;
          const gain = delta > 0 ? delta : 0;
          const loss = delta < 0 ? -delta : 0;
          const nextAvgGain = (m.avgGain * 13 + gain) / 14;
          const nextAvgLoss = (m.avgLoss * 13 + loss) / 14;
          const rs = nextAvgLoss > 0 ? nextAvgGain / nextAvgLoss : 2;
          const nextRsi = Math.max(12, Math.min(88, 100 - 100 / (1 + rs)));
          const nextEma9 = (m.ema9 > 0 ? m.ema9 : tick.price_usd) * (7 / 9) + tick.price_usd * (2 / 9);
          const nextEma21 = (m.ema21 > 0 ? m.ema21 : tick.price_usd) * (19 / 21) + tick.price_usd * (2 / 21);
          const nextVwap = (m.vwap > 0 ? m.vwap : tick.price_usd) * 0.96 + tick.price_usd * 0.04;
          liveSignalMetricsRef.current = {
            ...m,
            ema9: nextEma9,
            ema21: nextEma21,
            vwap: nextVwap,
            rsi14: nextRsi,
            avgGain: nextAvgGain,
            avgLoss: nextAvgLoss,
            lastPrice: tick.price_usd,
          };
          const win1h = activeAnalysis.volume.windows.find((w) => w.timeframe === '1H');
          const nextSignal = evaluateLiveSignal({
            mode: modeRef.current,
            horizon: activeAnalysis.score_panel.horizon,
            price_usd: tick.price_usd,
            price_change_5m: tick.price_change_5m,
            price_change_1h: tick.price_change_1h,
            buys_5m: tick.buys_5m,
            sells_5m: tick.sells_5m,
            buys_1h: win1h?.buy_count ?? Math.max(tick.buys_5m * 6, 30),
            sells_1h: win1h?.sell_count ?? Math.max(tick.sells_5m * 6, 25),
            liquidity_usd: tick.liquidity_usd,
            liquidity_growth_1h_pct: activeAnalysis.liquidity.liquidity_growth_1h_pct,
            liquidity_change_during_dumps_pct: activeAnalysis.liquidity.liquidity_change_during_dumps_pct,
            liquidity_risk_score: activeAnalysis.liquidity.liquidity_risk_score,
            volume_acceleration_pct: activeAnalysis.volume.volume_acceleration_pct,
            volume_ratio: activeAnalysis.volume.volume_signals?.relative_volume_ratio,
            volume_quality_score: activeAnalysis.volume.volume_quality_score,
            volatility_pct: activeAnalysis.chart.volatility_pct,
            rsi14: nextRsi,
            ema9: nextEma9,
            ema21: nextEma21,
            vwap: nextVwap,
            support_level: m.support,
            resistance_level: m.resistance,
            execution_quality: activeAnalysis.score_panel.execution_quality,
            sniper_pct: activeAnalysis.holders.sniper_analysis.supply_pct,
            bundle_pct: activeAnalysis.holders.bundle_analysis.combined_supply_pct,
            top_10_concentration_pct: activeAnalysis.holders.top_10_concentration_pct,
            distribution_health_score: activeAnalysis.holders.distribution_health_score,
            whale_activity_score: activeAnalysis.holders.whale_activity?.activity_score,
            whale_net_flow: activeAnalysis.holders.whale_activity?.net_flow,
            whale_risk_flag: activeAnalysis.holders.whale_activity?.risk_flag,
            whale_contextual_interpretation: activeAnalysis.holders.whale_activity?.contextual_interpretation,
            social_momentum: activeAnalysis.social.social_momentum_score,
            market_regime_score: activeAnalysis.features.market_regime_encoded,
            market_regime_label: activeAnalysis.score_panel.market_regime,
            wash_trading_risk: activeAnalysis.volume.anomalies.wash_trading_risk,
            bot_activity_score: activeAnalysis.volume.anomalies.bot_activity_score,
            ml_buy_probability_override:
              activeAnalysis.score_panel.live_signal?.decision_flow.ml_prediction.buy_probability_pct,
            brigg_opportunity_score: activeAnalysis.score_panel.opportunity_score,
            holder_data_available:
              activeAnalysis.holders.holder_tiers?.data_available ?? activeAnalysis.holders.holder_count > 0,
            volume_data_available:
              activeAnalysis.volume.volume_signals?.data_available ??
              activeAnalysis.volume.reported_volume_24h_usd > 0,
            liquidity_data_available: tick.liquidity_usd > 0,
            thresholds: signalThresholds,
            trigger_source: 'LIVE_MARKET_TICK',
            timestamp_ms: tick.timestamp_ms,
          });
          setLiveSignal(nextSignal);

          // Notify on meaningful ML / Risk signal state transitions for active pair
          const sigSnap = lastSignalNoticeRef.current;
          if (sigSnap.addr === tick.address && sigSnap.signal !== nextSignal.signal) {
            if (nextSignal.signal === 'BUY') {
              emitBriggNotification({
                id: `ml_buy_${tick.address}_${tick.timestamp_ms}`,
                address: tick.address,
                symbol: tick.symbol,
                price_usd: tick.price_usd,
                amount_usd: tick.liquidity_usd,
                maker_short: `Conf ${nextSignal.confidence_pct}%`,
                source: 'LIVE_DEXSCREENER',
                category: 'ML_AI_SIGNALS',
                event_key: 'STRONG_ML_SIGNAL',
                severity: 'OPPORTUNITY',
                title: `AI BUY SIGNAL · ${tick.symbol}`,
                message: `ML confidence ${nextSignal.confidence_pct}% · Pre-Dump ${nextSignal.pre_dump.risk_pct}%`,
                nav_target: 'ML_CENTER',
                action_label: 'ML View',
              });
            } else if (nextSignal.signal === 'DUMP RISK' || nextSignal.signal === 'SELL') {
              emitBriggNotification({
                id: `risk_sig_${tick.address}_${tick.timestamp_ms}`,
                address: tick.address,
                symbol: tick.symbol,
                price_usd: tick.price_usd,
                amount_usd: tick.liquidity_usd,
                maker_short: `Dump ${nextSignal.pre_dump.risk_pct}%`,
                source: 'LIVE_DEXSCREENER',
                category: nextSignal.pre_dump.risk_pct >= 75 ? 'SCAM_RUG_DETECTION' : 'RISK_WARNINGS',
                event_key: nextSignal.pre_dump.risk_pct >= 75 ? 'SCAM_RUG_WARNING' : 'RISK_WARNING',
                severity: nextSignal.pre_dump.risk_pct >= 75 ? 'CRITICAL' : 'WARNING',
                title: `${nextSignal.signal} · ${tick.symbol}`,
                message: `Pre-Dump risk ${nextSignal.pre_dump.risk_pct}% (${nextSignal.pre_dump.level})`,
                nav_target: 'TOKEN',
                action_label: 'Review Risk',
              });
            }
          }
          lastSignalNoticeRef.current = { addr: tick.address, signal: nextSignal.signal };
        }

        if (tick.trade) {
          setRecentTrades((prev) => [tick.trade!, ...prev].slice(0, 45));
          if (tick.trade.side === 'BUY') {
            const now = Date.now();
            if (now - lastBuyToastMsRef.current >= 3000) {
              lastBuyToastMsRef.current = now;
              emitBriggNotification({
                id: `buy_toast_${tick.trade.id}`,
                address: tick.address,
                symbol: tick.symbol,
                price_usd: tick.trade.price_usd,
                amount_usd: tick.trade.amount_usd,
                maker_short: tick.trade.maker_short,
                source: tick.trade.source,
                category: 'TRADING_EVENTS',
                event_key: 'BUY_SIGNAL',
                severity: 'OPPORTUNITY',
                title: `NEW BUY · ${tick.symbol}`,
                message: `+$${tick.trade.amount_usd.toLocaleString()} USD @ $${tick.trade.price_usd} · ${tick.trade.maker_short}`,
                nav_target: 'TOKEN',
                action_label: 'Inspect',
              });
            }
          }
        }
        if (tick.social_event && socialStreaming) {
          setSocialFeed((prev) => [tick.social_event!, ...prev].slice(0, 40));
        }
      } catch {
        // ignore malformed tick packet
      }
    };

    es.addEventListener('tick', onTick);

    return () => {
      es.removeEventListener('tick', onTick);
      es.close();
    };
  }, [
    selectedAddress,
    timeframe,
    streaming,
    activeView,
    socialStreaming,
    signalThresholds,
    emitBriggNotification,
  ]);

  const handleTokenSearch = (queryOrAddress: string) => {
    const clean = queryOrAddress.trim();
    if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(clean)) {
      setSelectedAddress(clean);
      setActiveView('TERMINAL');
    } else {
      loadScanner(clean);
      setActiveView('TERMINAL');
    }
  };

  const handleRecordPrediction = async () => {
    if (!analysis) return;
    setRecordingPred(true);
    try {
      const resp = await fetch('/api/predictions/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address: analysis.forensics.address,
          mode,
          horizon,
        }),
      });
      const data = await resp.json();
      if (data.predictions) {
        setAnalysis((prev) => (prev ? { ...prev, historical_predictions: data.predictions } : prev));
        handleOpenTab('CHECKLIST_PREDICTIONS');
      }
    } finally {
      setRecordingPred(false);
    }
  };

  const handleEvaluateOutcome = async (predictionId: string) => {
    const resp = await fetch(`/api/predictions/${encodeURIComponent(predictionId)}/evaluate`, {
      method: 'POST',
    });
    const data = await resp.json();
    if (data.predictions) {
      setAnalysis((prev) => (prev ? { ...prev, historical_predictions: data.predictions } : prev));
    }
  };

  const handleSubmitOverride = async (
    userDecision: HumanOverrideRecord['user_decision'],
    reason: string
  ) => {
    if (!analysis) return;
    const resp = await fetch('/api/overrides', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token_address: analysis.forensics.address,
        symbol: analysis.forensics.symbol,
        model_state: analysis.score_panel.action_state,
        user_decision: userDecision,
        reason,
      }),
    });
    const data = await resp.json();
    if (data.overrides) {
      setAnalysis((prev) => (prev ? { ...prev, human_overrides: data.overrides } : prev));
    }
  };

  const handleCopyCa = () => {
    if (!analysis) return;
    navigator.clipboard?.writeText(analysis.forensics.address).catch(() => undefined);
    setCopiedCa(true);
    setTimeout(() => setCopiedCa(false), 1500);
  };

  // Lazy-load selected tutorial chapter script only when user opens it
  const handleStartTutorialChapter = useCallback(
    async (chapterId: string, resumeFromSaved = false) => {
      if (!tutorialSnapshotRef.current) {
        tutorialSnapshotRef.current = {
          activeView,
          mode,
          activeTab: layout.activeTab,
          liveSignalEnabled: liveSignalSettings.enabled,
        };
      } else {
        const snap = tutorialSnapshotRef.current;
        setLiveSignalSettings((prev) =>
          prev.enabled === snap.liveSignalEnabled ? prev : { ...prev, enabled: snap.liveSignalEnabled }
        );
      }
      setTutorialScoreExpand(null);
      setTutorialRequestedSettingsTab(null);
      setTutorialLibraryOpen(false);
      setTutorialLoading(true);
      try {
        const { loadTutorialChapterScript } = await import('./shared/tutorialScripts');
        const script = await loadTutorialChapterScript(chapterId);
        const saved = tutorialProgress.lastPositionByChapter[script.id] || 0;
        const startSec =
          resumeFromSaved && saved > 1 && saved < script.durationSec - 1 ? saved : 0;
        setTutorialInitialSec(startSec);
        setActiveTutorialScript(script);
        setTutorialProgress((prev) => ({
          ...prev,
          lastChapterId: script.id,
        }));
      } finally {
        setTutorialLoading(false);
      }
    },
    [activeView, mode, layout.activeTab, liveSignalSettings.enabled, tutorialProgress.lastPositionByChapter]
  );

  const handleSaveTutorialPosition = useCallback(
    (chapterId: string, sec: number, completed: boolean) => {
      setTutorialProgress((prev) => {
        const nextCompleted =
          completed && !prev.completedIds.includes(chapterId)
            ? [...prev.completedIds, chapterId]
            : prev.completedIds;
        return {
          ...prev,
          lastChapterId: chapterId,
          completedIds: nextCompleted,
          lastPositionByChapter: {
            ...prev.lastPositionByChapter,
            [chapterId]: Math.round(sec),
          },
        };
      });
    },
    []
  );

  const handleCloseTutorial = useCallback(() => {
    cancelTutorialSpeech();
    setActiveTutorialScript(null);
    setAlertsOpen(false);
    setSettingsOpen(false);
    setTutorialRequestedSettingsTab(null);
    setTutorialScoreExpand(null);
    const snap = tutorialSnapshotRef.current;
    if (snap) {
      setActiveView(snap.activeView);
      setMode(snap.mode);
      setLayout((prev) => ({ ...prev, activeTab: snap.activeTab }));
      setLiveSignalSettings((prev) =>
        prev.enabled === snap.liveSignalEnabled ? prev : { ...prev, enabled: snap.liveSignalEnabled }
      );
      tutorialSnapshotRef.current = null;
    }
  }, []);

  const handleExecuteTutorialUiActions = useCallback(
    (actions: TutorialUiAction[]) => {
      for (const act of actions) {
        switch (act.type) {
          case 'SET_VIEW':
            setActiveView(act.view);
            break;
          case 'SET_MODE':
            setMode(act.mode);
            break;
          case 'OPEN_TAB':
            handleOpenTab(act.tabId as WorkspaceTabId);
            break;
          case 'CLOSE_DRAWERS':
            setAlertsOpen(false);
            setSettingsOpen(false);
            setTutorialRequestedSettingsTab(null);
            break;
          case 'OPEN_SETTINGS':
            setAlertsOpen(false);
            setSettingsOpen(true);
            if (act.tab) setTutorialRequestedSettingsTab(act.tab);
            break;
          case 'OPEN_ALERTS':
            setSettingsOpen(false);
            setAlertsOpen(true);
            break;
          case 'EXPAND_SCORE_ANALYSIS':
            setTutorialScoreExpand(act.expanded);
            break;
          case 'PREVIEW_LIVE_SIGNAL':
            setLiveSignalSettings((prev) =>
              prev.enabled === act.enabled ? prev : { ...prev, enabled: act.enabled }
            );
            break;
          case 'TRIGGER_DEMO_NOTIFICATION': {
            const now = Date.now();
            setToastNowMs(now);
            const demoSymbol = analysisRef.current?.forensics.symbol || 'BONK';
            const demoAddress = analysisRef.current?.forensics.address || selectedAddressRef.current;
            const demoPrice = analysisRef.current?.forensics.price_usd || 0.0000241;
            const demoItem: BuyNotificationItem = {
              id: `tutorial_demo_${now}`,
              address: demoAddress,
              symbol: demoSymbol,
              price_usd: demoPrice,
              amount_usd: 1250,
              maker_short: 'Tutorial Demo',
              source: 'LIVE_DEXSCREENER',
              created_at_ms: now,
              popup_expires_at_ms: now + BUY_POPUP_TTL_MS + 2500,
              expires_at_ms: now + BUY_NOTIFICATION_TTL_MS,
              popup_dismissed: false,
            };
            setBuyNotifications((prev) =>
              [demoItem, ...pruneExpiredBuyNotifications(prev, now)].slice(0, 20)
            );
            if (act.playSound) {
              playPadreNotificationSound({
                volume: tutorialPrefs.volume,
                muted: tutorialPrefs.muted,
                chimeId: notificationPrefs.chimeId,
                bypassThrottle: true,
              });
            }
            break;
          }
        }
      }
    },
    [tutorialPrefs.volume, tutorialPrefs.muted, notificationPrefs.chimeId]
  );

  const unreadAlertsCount = alertEvents.filter((e) => !e.acknowledged).length;

  const activeTick = liveTick && analysis && liveTick.address === analysis.forensics.address ? liveTick : null;
  const win5m = analysis?.volume.windows.find((w) => w.timeframe === '5M');
  const livePrice = activeTick ? activeTick.price_usd : analysis?.forensics.price_usd ?? 0;
  const liveChange1h = activeTick ? activeTick.price_change_1h : analysis?.forensics.price_change_1h ?? 0;
  const liveLiq = activeTick ? activeTick.liquidity_usd : analysis?.liquidity.current_liquidity_usd ?? 0;
  const liveMc = activeTick ? activeTick.market_cap_usd : analysis?.forensics.market_cap_usd ?? 0;
  const liveVol24 = activeTick ? activeTick.volume_24h_usd : analysis?.volume.reported_volume_24h_usd ?? 0;
  const liveBuys5m = activeTick ? activeTick.buys_5m : win5m?.buy_count ?? 24;
  const liveSells5m = activeTick ? activeTick.sells_5m : win5m?.sell_count ?? 18;

  const hiddenTabs = WORKSPACE_TABS_META.filter((t) => !layout.openTabs.includes(t.id));
  const anyPanelHidden =
    !layout.showScanner || !layout.showChart || !layout.showLowerPanel || !layout.showScorePanel;
  const chartPalette = getChartPaletteForTheme(appearance, themeColors);

  return (
    <div
      data-density={layout.density.toLowerCase()}
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
      className={`h-screen supports-[height:100dvh]:h-[100dvh] w-full flex flex-col bg-[#07080C] bg-subtle-pattern text-slate-100 overflow-hidden ${
        resizingAxis ? 'select-none' : ''
      }`}
    >
      <TopBar
        mode={mode}
        onModeChange={setMode}
        horizon={horizon}
        onHorizonChange={setHorizon}
        activeView={activeView}
        onViewChange={setActiveView}
        onTokenSearch={handleTokenSearch}
        unreadAlertsCount={unreadAlertsCount}
        activeBuyBarCount={buyNotifications.length}
        onOpenAlerts={() => setAlertsOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        dataStatus={analysis?.forensics.data_status || 'LOADING'}
        streaming={streaming}
        themeMode={appearance.theme}
        onCycleThemeMode={handleCycleThemeMode}
      />

      {activeView === 'MODEL_CENTER' ? (
        <ModelUpdateCenter />
      ) : (
        <main className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
          {/* Left Scanner Column (when docked on LEFT) */}
          {layout.showScanner && layout.scannerSide !== 'RIGHT' && (
            <>
              <TokenScanner
                mode={mode}
                tokens={scannerTokens}
                selectedAddress={selectedAddress}
                onSelectToken={(addr) => setSelectedAddress(addr)}
                preset={preset}
                onPresetChange={setPreset}
                sortBy={sortBy}
                onSortChange={setSortBy}
                discoveryView={discoveryView}
                onDiscoveryViewChange={setDiscoveryView}
                loading={scannerLoading}
                onRefresh={() => loadScanner(undefined, true)}
                autoRefreshSec={autoRefreshSec}
                onAutoRefreshChange={setAutoRefreshSec}
                countdownSec={countdownSec}
                newAddresses={newAddresses}
                removedTokens={removedTokens}
                regime={regime}
                funnel={scannerFunnel}
                widthPx={layout.leftWidth}
                onCollapse={() => handleTogglePanel('showScanner')}
              />

              {/* Left Column Drag Handle */}
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize scanner column"
                onPointerDown={(e) => startResize('left', e)}
                className={`hidden lg:flex w-1.5 shrink-0 cursor-col-resize items-center justify-center border-r border-[#1E2330] transition-colors ${
                  resizingAxis === 'left' ? 'bg-[#7C5CFF]/60' : 'bg-[#090B10] hover:bg-[#7C5CFF]/40'
                }`}
                title="Drag to resize scanner width"
              >
                <span className="w-0.5 h-8 rounded-full bg-slate-700" />
              </div>
            </>
          )}

          {/* Center: Padre Token Header + Resizable Chart + Modular Tabbed Workspace */}
          <div data-tutorial-target="chart-panel" className="flex-1 flex flex-col min-w-0 lg:overflow-y-auto bg-[#08090D]">
            {errorBanner && (
              <div className="m-3 px-3 py-2 rounded-sm border border-[#FF4D6A]/40 bg-[#FF4D6A]/10 text-xs text-rose-200">
                {errorBanner}
              </div>
            )}

            {/* Quick Panel Restore Strip when any panel is hidden */}
            {anyPanelHidden && (
              <div className="px-3 py-1 border-b border-[#1E2330] bg-[#090B10] flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                <span className="text-slate-500 mr-1">Collapsed:</span>
                {!layout.showScanner && (
                  <button
                    type="button"
                    onClick={() => handleTogglePanel('showScanner')}
                    className="px-2 py-0.5 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#7C5CFF]/50 text-slate-300 inline-flex items-center gap-1"
                  >
                    <PanelLeftOpen className="w-3 h-3 text-[#9D7BFF]" />
                    Show Scanner
                  </button>
                )}
                {!layout.showChart && (
                  <button
                    type="button"
                    onClick={() => handleTogglePanel('showChart')}
                    className="px-2 py-0.5 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#7C5CFF]/50 text-slate-300 inline-flex items-center gap-1"
                  >
                    <Maximize2 className="w-3 h-3 text-[#9D7BFF]" />
                    Show Chart
                  </button>
                )}
                {!layout.showLowerPanel && (
                  <button
                    type="button"
                    onClick={() => handleTogglePanel('showLowerPanel')}
                    className="px-2 py-0.5 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#7C5CFF]/50 text-slate-300 inline-flex items-center gap-1"
                  >
                    <Maximize2 className="w-3 h-3 text-[#9D7BFF]" />
                    Show Analysis Tabs
                  </button>
                )}
                {!layout.showScorePanel && (
                  <button
                    type="button"
                    onClick={() => handleTogglePanel('showScorePanel')}
                    className="px-2 py-0.5 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#7C5CFF]/50 text-slate-300 inline-flex items-center gap-1"
                  >
                    <PanelRightOpen className="w-3 h-3 text-[#9D7BFF]" />
                    Show Risk Panel
                  </button>
                )}
              </div>
            )}

            {analysisLoading && !analysis ? (
              <div className="p-6 space-y-4">
                <div className="h-72 bg-[#12151E] rounded-sm animate-pulse" />
                <div className="h-48 bg-[#12151E] rounded-sm animate-pulse" />
              </div>
            ) : analysis ? (
              <>
                {/* Padre-Style Token Header Strip */}
                <div
                  data-tutorial-target="token-header-strip"
                  className="px-3 py-2 border-b border-[#1E2330] bg-[#0C0E14] flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-sm border border-[#7C5CFF]/50 bg-[#7C5CFF]/20 text-[#C4B5FD] font-mono font-bold text-xs flex items-center justify-center shrink-0">
                      {analysis.forensics.symbol.replace('$', '').slice(0, 3)}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h1 className="font-display text-sm font-bold text-slate-100">
                          {analysis.forensics.symbol}
                        </h1>
                        <span className="text-xs text-slate-400 truncate max-w-[140px]">
                          {analysis.forensics.name}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyCa}
                          className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400 hover:text-slate-200"
                          title={analysis.forensics.address}
                        >
                          <span>
                            {analysis.forensics.address.slice(0, 4)}...{analysis.forensics.address.slice(-4)}
                          </span>
                          {copiedCa ? (
                            <Check className="w-3 h-3 text-[#00E599]" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                        {analysis.forensics.social_links.x && (
                          <a
                            href={analysis.forensics.social_links.x}
                            target="_blank"
                            rel="noreferrer"
                            className="text-slate-400 hover:text-[#C4B5FD]"
                            title="X / Twitter"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>

                      {/* Quick Padre Audit Micro-Strip */}
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] font-mono text-slate-400 mt-0.5 tabular-nums">
                        <span className="uppercase text-[#C4B5FD]">{analysis.forensics.primary_dex}</span>
                        <span className="inline-flex items-center gap-0.5">
                          {analysis.forensics.contract_attributes.mint_authority_revoked ? (
                            <ShieldCheck className="w-3 h-3 text-[#00E599]" />
                          ) : (
                            <ShieldX className="w-3 h-3 text-[#FF4D6A]" />
                          )}
                          Mint
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          {analysis.forensics.contract_attributes.freeze_authority_revoked ? (
                            <ShieldCheck className="w-3 h-3 text-[#00E599]" />
                          ) : (
                            <ShieldX className="w-3 h-3 text-[#FF4D6A]" />
                          )}
                          Freeze
                        </span>
                        <span>LP {analysis.liquidity.lp_status}</span>
                        <span>Top10 {analysis.holders.top_10_concentration_pct}%</span>
                        <span>Bundle {analysis.holders.bundle_analysis.combined_supply_pct}%</span>
                      </div>
                    </div>
                  </div>

                  {/* Live Price & Telemetry Strip */}
                  <div className="flex flex-wrap items-center gap-3.5 font-mono text-xs tabular-nums">
                    <span
                      key={liveTick?.timestamp_ms || 'init'}
                      className={`px-1.5 py-0.5 rounded-sm font-bold text-slate-100 ${
                        pricePulse === 'UP'
                          ? 'flash-up text-[#00E599]'
                          : pricePulse === 'DOWN'
                          ? 'flash-down text-[#FF4D6A]'
                          : ''
                      }`}
                    >
                      ${livePrice}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        liveChange1h >= 0 ? 'text-[#00E599]' : 'text-[#FF4D6A]'
                      }`}
                    >
                      {liveChange1h >= 0 ? (
                        <ArrowUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <ArrowDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                      1H {liveChange1h >= 0 ? '+' : ''}
                      {liveChange1h.toFixed(1)}%
                    </span>

                    <span className="text-slate-400">
                      MC <strong className="text-slate-200">{formatCompactUsd(liveMc)}</strong>
                    </span>
                    <span className="text-slate-400">
                      Liq <strong className="text-slate-200">{formatCompactUsd(liveLiq)}</strong>
                    </span>
                    <span className="text-slate-400 hidden sm:inline">
                      Vol <strong className="text-slate-200">{formatCompactUsd(liveVol24)}</strong>
                    </span>
                  </div>
                </div>

                {/* Resizable & Collapsible Live Moving Candlestick Chart Engine */}
                {layout.showChart && (
                  <>
                    <BriggChart
                      chart={analysis.chart}
                      symbol={analysis.forensics.symbol}
                      address={analysis.forensics.address}
                      timeframe={timeframe}
                      onTimeframeChange={setTimeframe}
                      liveTick={liveTick}
                      streaming={streaming}
                      onToggleStreaming={() => setStreaming((s) => !s)}
                      marketCapUsd={analysis.forensics.market_cap_usd}
                      spotPriceUsd={analysis.forensics.price_usd}
                      heightPx={layout.chartHeight}
                      onCollapse={() => handleTogglePanel('showChart')}
                      liveSignal={liveSignal ?? analysis.score_panel.live_signal}
                      liveSignalSettings={liveSignalSettings}
                      aiOverlay={aiOverlaySettings}
                      onChangeAiOverlay={setAiOverlaySettings}
                      indicatorStates={indicatorStates}
                      onChangeIndicatorStates={setIndicatorStates}
                      chartPalette={chartPalette}
                      markerSettings={chartMarkerSettings}
                      onChangeMarkerSettings={setChartMarkerSettings}
                      stagedOrders={stagedOrders}
                    />

                    {/* Horizontal Drag Handle between Chart & Lower Workspace */}
                    {layout.showLowerPanel && (
                      <div
                        role="separator"
                        aria-orientation="horizontal"
                        aria-label="Resize chart height"
                        onPointerDown={(e) => startResize('chart', e)}
                        className={`hidden lg:flex h-1.5 w-full shrink-0 cursor-row-resize items-center justify-center border-b border-[#1E2330] transition-colors ${
                          resizingAxis === 'chart'
                            ? 'bg-[#7C5CFF]/60'
                            : 'bg-[#090B10] hover:bg-[#7C5CFF]/40'
                        }`}
                        title="Drag to resize chart height"
                      >
                        <span className="h-0.5 w-12 rounded-full bg-slate-700" />
                      </div>
                    )}
                  </>
                )}

                {/* Modular, Add/Remove/Toggleable Bottom Intelligence Dock */}
                {layout.showLowerPanel && (
                  <div className="flex flex-col flex-1 min-h-0">
                    <div
                      data-tutorial-target="workspace-tabs"
                      className="border-b border-[#1E2330] bg-[#0C0E14] px-3 py-1 flex items-center justify-between gap-2 shrink-0"
                    >
                      <div className="flex items-center gap-1 overflow-x-auto min-w-0">
                        {layout.openTabs.map((id) => {
                          const meta = WORKSPACE_TABS_META.find((t) => t.id === id);
                          if (!meta) return null;
                          const isActive = layout.activeTab === id;
                          return (
                            <div
                              key={id}
                              className={`inline-flex items-center rounded-sm border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                                isActive
                                  ? 'bg-[#7C5CFF]/20 text-[#C4B5FD] border-[#7C5CFF]/50'
                                  : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-[#141824]'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setLayout((prev) => ({ ...prev, activeTab: id }))
                                }
                                className="px-2.5 py-1.5 text-left whitespace-nowrap"
                              >
                                {meta.label}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveTab(id);
                                }}
                                className="pr-1.5 pl-0.5 py-1.5 text-slate-500 hover:text-slate-100"
                                title={`Hide ${meta.label} tab`}
                                aria-label={`Hide ${meta.label} tab`}
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        })}

                        {/* Inline + Add / Toggle Tab Control */}
                        <div ref={addTabWrapRef} className="relative shrink-0">
                          <button
                            type="button"
                            onClick={() => setAddTabOpen((v) => !v)}
                            className="px-2 py-1.5 text-xs font-mono text-slate-300 hover:text-white bg-[#12151E] border border-[#1E2330] hover:border-[#7C5CFF]/50 rounded-sm inline-flex items-center gap-1 whitespace-nowrap"
                            title="Add or toggle workspace tabs"
                          >
                            <Plus className="w-3 h-3 text-[#9D7BFF]" />
                            <span>Tab</span>
                          </button>

                          {addTabOpen && (
                            <div className="absolute left-0 mt-1 w-64 rounded-sm border border-[#282F42] bg-[#0C0E14] shadow-2xl z-40 p-1.5 space-y-0.5 text-xs">
                              <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                                Toggle Tabs & Widgets
                              </div>
                              {WORKSPACE_TABS_META.map((tab) => {
                                const enabled = layout.openTabs.includes(tab.id);
                                return (
                                  <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => handleToggleTab(tab.id)}
                                    className="w-full px-2 py-1.5 rounded-sm hover:bg-[#171B26] flex items-center justify-between gap-2 text-left"
                                  >
                                    <span className={enabled ? 'text-slate-100' : 'text-slate-400'}>
                                      {tab.label}
                                    </span>
                                    <span className="font-mono text-[10px]">
                                      {enabled ? (
                                        <span className="text-[#00E599]">ON</span>
                                      ) : (
                                        <span className="text-slate-500">+ ADD</span>
                                      )}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleTogglePanel('showLowerPanel')}
                        className="p-1 rounded-sm border border-[#1E2330] bg-[#12151E] hover:bg-[#1B202E] text-slate-400 hover:text-slate-200 shrink-0"
                        title="Collapse lower analysis area"
                        aria-label="Collapse lower analysis area"
                      >
                        <Minimize2 className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="p-3.5">
                      {layout.openTabs.length === 0 ? (
                        <div className="p-8 rounded-sm border border-dashed border-[#282F42] bg-[#0C0E14] text-center space-y-2.5 text-xs">
                          <div className="text-slate-300 font-medium">All workspace tabs are hidden.</div>
                          <div className="flex flex-wrap items-center justify-center gap-2">
                            {hiddenTabs.slice(0, 4).map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => handleOpenTab(t.id)}
                                className="px-2.5 py-1 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#7C5CFF]/60 text-slate-200 inline-flex items-center gap-1"
                              >
                                <Plus className="w-3 h-3 text-[#9D7BFF]" />
                                {t.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <>
                          {layout.activeTab === 'GRAPH' && (
                            <BriggChart
                              chart={analysis.chart}
                              symbol={analysis.forensics.symbol}
                              address={analysis.forensics.address}
                              timeframe={timeframe}
                              onTimeframeChange={setTimeframe}
                              liveTick={liveTick}
                              streaming={streaming}
                              onToggleStreaming={() => setStreaming((s) => !s)}
                              marketCapUsd={analysis.forensics.market_cap_usd}
                              spotPriceUsd={analysis.forensics.price_usd}
                              heightPx={360}
                              liveSignal={liveSignal ?? analysis.score_panel.live_signal}
                              liveSignalSettings={liveSignalSettings}
                              aiOverlay={aiOverlaySettings}
                              onChangeAiOverlay={setAiOverlaySettings}
                              indicatorStates={indicatorStates}
                              onChangeIndicatorStates={setIndicatorStates}
                              chartPalette={chartPalette}
                              markerSettings={chartMarkerSettings}
                              onChangeMarkerSettings={setChartMarkerSettings}
                              stagedOrders={stagedOrders}
                            />
                          )}
                          {layout.activeTab === 'ANALYSIS' && (
                            <AnalysisOverviewPanel
                              analysis={analysis}
                              onOpenTab={handleOpenTab}
                            />
                          )}
                          {layout.activeTab === 'HOLDERS' && (
                            <HoldersIntelligencePanel
                              holders={analysis.holders}
                              bubbleMap={analysis.bubble_map}
                              selectedWallet={selectedWallet}
                              onSelectWallet={setSelectedWallet}
                            />
                          )}
                          {layout.activeTab === 'TRADES' && (
                            <LiveTradesTape
                              trades={recentTrades}
                              symbol={analysis.forensics.symbol}
                              buys5m={liveBuys5m}
                              sells5m={liveSells5m}
                              streaming={streaming}
                            />
                          )}
                          {layout.activeTab === 'SOCIAL_TRACKER' && (
                            <LiveSocialTracker
                              symbol={analysis.forensics.symbol}
                              events={socialFeed}
                              social={analysis.social}
                              streaming={streaming && socialStreaming}
                              onToggleStreaming={() => setSocialStreaming((v) => !v)}
                              onRefresh={() => loadSocialFeed(analysis.forensics.address)}
                              loading={socialLoading}
                            />
                          )}
                          {layout.activeTab === 'BUBBLE_2D' && (
                            <BubbleMap2D
                              graph={analysis.bubble_map}
                              selectedWallet={selectedWallet}
                              onSelectWallet={setSelectedWallet}
                            />
                          )}
                          {layout.activeTab === 'BUBBLE_3D' && (
                            <BubbleMap3D
                              graph={analysis.bubble_map}
                              selectedWallet={selectedWallet}
                              onSelectWallet={setSelectedWallet}
                            />
                          )}
                          {layout.activeTab === 'FORENSICS' && <ForensicsPanel analysis={analysis} />}
                          {layout.activeTab === 'LIQUIDITY_VOLUME' && (
                            <LiquidityVolumePanel
                              liquidity={analysis.liquidity}
                              volume={analysis.volume}
                              slippage={analysis.slippage}
                              positionSizeUsd={positionSizeUsd}
                              onPositionSizeChange={setPositionSizeUsd}
                            />
                          )}
                          {layout.activeTab === 'SOCIAL_RISK' && (
                            <SocialNarrativePanel
                              social={analysis.social}
                              risk={analysis.risk}
                              symbol={analysis.forensics.symbol}
                              socialEvents={socialFeed}
                              socialStreaming={streaming && socialStreaming}
                              onToggleSocialStreaming={() => setSocialStreaming((v) => !v)}
                              onRefreshSocial={() => loadSocialFeed(analysis.forensics.address)}
                              socialLoading={socialLoading}
                            />
                          )}
                          {layout.activeTab === 'CHECKLIST_PREDICTIONS' && (
                            <ChecklistAndPredictionsPanel
                              checklist={analysis.checklist}
                              predictions={analysis.historical_predictions}
                              overrides={analysis.human_overrides}
                              onEvaluateOutcome={handleEvaluateOutcome}
                            />
                          )}
                        </>
                      )}
                    </div>
                  </div>
                )}
              </>
            ) : null}
          </div>

          {/* Right: Resizable & Collapsible Padre Execution & Brigg Intelligence Sidebar */}
          {analysis && layout.showScorePanel && (
            <>
              {/* Right Column Drag Handle */}
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize risk and opportunity panel"
                onPointerDown={(e) => startResize('right', e)}
                className={`hidden lg:flex w-1.5 shrink-0 cursor-col-resize items-center justify-center border-l border-[#1E2330] transition-colors ${
                  resizingAxis === 'right' ? 'bg-[#7C5CFF]/60' : 'bg-[#090B10] hover:bg-[#7C5CFF]/40'
                }`}
                title="Drag to resize risk/opportunity panel width"
              >
                <span className="w-0.5 h-8 rounded-full bg-slate-700" />
              </div>

              <ScorePanel
                panel={analysis.score_panel}
                buys5m={liveBuys5m}
                sells5m={liveSells5m}
                spotPriceUsd={livePrice}
                liquidityUsd={liveLiq}
                onRecordPrediction={handleRecordPrediction}
                onSubmitOverride={handleSubmitOverride}
                recording={recordingPred}
                widthPx={layout.rightWidth}
                onCollapse={() => handleTogglePanel('showScorePanel')}
                onSwitchMode={setMode}
                liveSignal={liveSignal ?? analysis.score_panel.live_signal}
                liveSignalSettings={liveSignalSettings}
                executionSettings={executionSettings}
                onChangeExecutionSettings={setExecutionSettings}
                stagedOrders={stagedOrders}
                onStageOrder={(order) =>
                  setStagedOrders((prev) => [order, ...prev].slice(0, 20))
                }
                onRemoveStagedOrder={(id) =>
                  setStagedOrders((prev) => prev.filter((o) => o.id !== id))
                }
                tutorialForceExpandAnalysis={tutorialScoreExpand}
              />
            </>
          )}

          {/* Right Scanner Column (when docked on RIGHT) */}
          {layout.showScanner && layout.scannerSide === 'RIGHT' && (
            <>
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize scanner column"
                onPointerDown={(e) => startResize('left', e)}
                className={`hidden lg:flex w-1.5 shrink-0 cursor-col-resize items-center justify-center border-l border-[#1E2330] transition-colors ${
                  resizingAxis === 'left' ? 'bg-[#7C5CFF]/60' : 'bg-[#090B10] hover:bg-[#7C5CFF]/40'
                }`}
                title="Drag to resize scanner width"
              >
                <span className="w-0.5 h-8 rounded-full bg-slate-700" />
              </div>
              <TokenScanner
                mode={mode}
                tokens={scannerTokens}
                selectedAddress={selectedAddress}
                onSelectToken={(addr) => setSelectedAddress(addr)}
                preset={preset}
                onPresetChange={setPreset}
                sortBy={sortBy}
                onSortChange={setSortBy}
                discoveryView={discoveryView}
                onDiscoveryViewChange={setDiscoveryView}
                loading={scannerLoading}
                onRefresh={() => loadScanner(undefined, true)}
                autoRefreshSec={autoRefreshSec}
                onAutoRefreshChange={setAutoRefreshSec}
                countdownSec={countdownSec}
                newAddresses={newAddresses}
                removedTokens={removedTokens}
                regime={regime}
                funnel={scannerFunnel}
                widthPx={layout.leftWidth}
                onCollapse={() => handleTogglePanel('showScanner')}
              />
            </>
          )}
        </main>
      )}

      <AlertsDrawer
        open={alertsOpen}
        onClose={() => setAlertsOpen(false)}
        rules={alertRules}
        events={alertEvents}
        buyNotifications={buyNotifications}
        nowMs={toastNowMs}
        notificationPrefs={notificationPrefs}
        onChangeNotificationPrefs={setNotificationPrefs}
        onDeleteBuyNotification={(id) =>
          setBuyNotifications((prev) =>
            removeBuyNotificationById(prev, id, notificationPrefs.autoDismissRelated)
          )
        }
        onClearAllBuyNotifications={() => setBuyNotifications([])}
        onSelectToken={(addr) => {
          setSelectedAddress(addr);
          setActiveView('TERMINAL');
        }}
        onCreateRule={async (input) => {
          await fetch('/api/alerts/rules', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(input),
          });
          await loadAlerts();
        }}
        onAcknowledge={async (id) => {
          await fetch(`/api/alerts/${encodeURIComponent(id)}/ack`, { method: 'POST' });
          await loadAlerts();
        }}
      />

      <SettingsObservabilityModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        layout={layout}
        onApplyPreset={handleApplyPreset}
        onTogglePanel={handleTogglePanel}
        onToggleTab={handleToggleTab}
        onChangeDensity={handleChangeDensity}
        onChangeScannerSide={handleChangeScannerSide}
        onResetLayout={handleResetLayout}
        appearance={appearance}
        onChangeAppearance={setAppearance}
        onResetAppearance={handleResetAppearance}
        themeColors={themeColors}
        onChangeThemeColors={setThemeColors}
        onResetDefaultColors={handleResetDefaultColors}
        glossaryEntries={glossaryEntries}
        lastGlossaryAddedCount={lastGlossaryAddedCount}
        onAddGlossaryTerm={(input) => {
          setGlossaryEntries((prev) => addCustomGlossaryTerm(prev, input));
          setLastGlossaryAddedCount(1);
        }}
        onRemoveGlossaryTerm={(term) =>
          setGlossaryEntries((prev) => removeGlossaryTerm(prev, term))
        }
        onSyncGlossary={syncGlossaryFromContext}
        notificationPrefs={notificationPrefs}
        onChangeNotificationPrefs={setNotificationPrefs}
        activeBuyBarCount={buyNotifications.length}
        onClearAllBuyNotifications={() => setBuyNotifications([])}
        onOpenAlertsDrawer={() => setAlertsOpen(true)}
        liveSignalSettings={liveSignalSettings}
        onChangeLiveSignalSettings={setLiveSignalSettings}
        signalThresholds={signalThresholds}
        onChangeSignalThresholds={setSignalThresholds}
        indicatorStates={indicatorStates}
        onChangeIndicatorStates={setIndicatorStates}
        aiOverlaySettings={aiOverlaySettings}
        onChangeAiOverlaySettings={setAiOverlaySettings}
        scannerConfig={scannerConfig}
        onChangeScannerConfig={setScannerConfig}
        activePreset={preset}
        onChangeActivePreset={setPreset}
        horizon={horizon}
        onChangeHorizon={setHorizon}
        autoRefreshSec={autoRefreshSec}
        onChangeAutoRefreshSec={setAutoRefreshSec}
        scannerFunnel={scannerFunnel}
        diagnosticSignal={liveSignal ?? analysis?.score_panel.live_signal}
        activeSymbol={analysis?.forensics.symbol}
        mlModelVersion={analysis?.score_panel.model_outputs.model_version}
        onOpenMlCenter={() => setActiveView('MODEL_CENTER')}
        executionSettings={executionSettings}
        onChangeExecutionSettings={setExecutionSettings}
        stagedOrdersCount={stagedOrders.length}
        onClearStagedOrders={() => setStagedOrders([])}
        requestedTab={tutorialRequestedSettingsTab}
        tutorialProgress={tutorialProgress}
        tutorialPrefs={tutorialPrefs}
        onChangeTutorialPrefs={setTutorialPrefs}
        tutorialVoices={availableVoices}
        onStartTutorialChapter={handleStartTutorialChapter}
        onResetTutorialProgress={() =>
          setTutorialProgress({ ...DEFAULT_TUTORIAL_PROGRESS, lastPositionByChapter: {} })
        }
      />

      <TutorialLibraryModal
        open={tutorialLibraryOpen}
        onClose={() => {
          setTutorialLibraryOpen(false);
          if (!activeTutorialScript) {
            handleCloseTutorial();
          }
        }}
        progress={tutorialProgress}
        prefs={tutorialPrefs}
        onChangePrefs={setTutorialPrefs}
        voices={availableVoices}
        onStartChapter={handleStartTutorialChapter}
        onResetProgress={() =>
          setTutorialProgress({ ...DEFAULT_TUTORIAL_PROGRESS, lastPositionByChapter: {} })
        }
        notificationChimeId={notificationPrefs.chimeId}
      />

      {(activeTutorialScript || tutorialLoading) && (
        <TutorialPlayerOverlay
          script={activeTutorialScript}
          loading={tutorialLoading}
          initialElapsedSec={tutorialInitialSec}
          prefs={tutorialPrefs}
          onChangePrefs={setTutorialPrefs}
          voices={availableVoices}
          progress={tutorialProgress}
          onSavePosition={handleSaveTutorialPosition}
          onSelectChapter={(id, resume) => handleStartTutorialChapter(id, resume)}
          onOpenLibrary={() => {
            cancelTutorialSpeech();
            setActiveTutorialScript(null);
            setTutorialLibraryOpen(true);
          }}
          onClose={handleCloseTutorial}
          onExecuteUiActions={handleExecuteTutorialUiActions}
        />
      )}

      <BuyNotificationStack
        notifications={buyNotifications}
        nowMs={toastNowMs}
        enabled={notificationPrefs.popupsEnabled}
        position={notificationPrefs.position}
        maxVisible={notificationPrefs.maxVisible}
        displayDurationMs={notificationPrefs.displayDurationMs}
        onDismissPopup={(id) =>
          setBuyNotifications((prev) =>
            dismissPopupNotificationById(prev, id, notificationPrefs.autoDismissRelated)
          )
        }
        onHideAllPopups={() =>
          setNotificationPrefs((prev) => ({ ...prev, popupsEnabled: false }))
        }
        onDelete={(id) =>
          setBuyNotifications((prev) =>
            removeBuyNotificationById(prev, id, notificationPrefs.autoDismissRelated)
          )
        }
        onOpenNotificationBar={() => setAlertsOpen(true)}
        onSelectToken={(addr) => {
          setSelectedAddress(addr);
          setActiveView('TERMINAL');
        }}
        onNavigate={(target, addr) => {
          if (target === 'ML_CENTER') {
            setSelectedAddress(addr);
            setActiveView('MODEL_CENTER');
          } else if (target === 'ALERTS') {
            setAlertsOpen(true);
          } else {
            setSelectedAddress(addr);
            setActiveView('TERMINAL');
          }
        }}
      />
      {activeView === 'TERMINAL' && analysis && (
        <BottomUtilityBar
          address={analysis.forensics.address}
          symbol={analysis.forensics.symbol}
          name={analysis.forensics.name}
          priceUsd={livePrice}
          priceChange1h={liveChange1h}
          riskScore={analysis.score_panel.risk_score}
          liveSignal={liveSignal ?? analysis.score_panel.live_signal}
          scannerTokens={scannerTokens}
          watchlist={watchlist}
          onAddOrUpdateWatchlist={(item) =>
            setWatchlist((prev) => upsertWatchlistItem(prev, item))
          }
          onRemoveWatchlist={(addr) =>
            setWatchlist((prev) => removeWatchlistItem(prev, addr))
          }
          onSelectToken={(addr) => setSelectedAddress(addr)}
          holders={analysis.holders}
          bubbleMap={analysis.bubble_map}
          selectedWallet={selectedWallet}
          onSelectWallet={setSelectedWallet}
          social={analysis.social}
          socialEvents={socialFeed}
          socialStreaming={socialStreaming}
          onToggleSocialStreaming={() => setSocialStreaming((v) => !v)}
          onRefreshSocial={() => loadSocialFeed(analysis.forensics.address)}
          socialLoading={socialLoading}
          streaming={streaming}
          onOpenWorkspaceTab={handleOpenTab}
        />
      )}
    </div>
  );
}
