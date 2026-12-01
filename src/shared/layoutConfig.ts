export type WorkspaceTabId =
  | 'GRAPH'
  | 'ANALYSIS'
  | 'HOLDERS'
  | 'TRADES'
  | 'SOCIAL_TRACKER'
  | 'BUBBLE_2D'
  | 'BUBBLE_3D'
  | 'FORENSICS'
  | 'LIQUIDITY_VOLUME'
  | 'SOCIAL_RISK'
  | 'CHECKLIST_PREDICTIONS';

export type LayoutPresetId = 'DEFAULT' | 'CHART_FOCUS' | 'ANALYSIS_FOCUS' | 'CUSTOM';

export interface WorkspaceTabMeta {
  id: WorkspaceTabId;
  label: string;
  description: string;
}

export const WORKSPACE_TABS_META: WorkspaceTabMeta[] = [
  { id: 'GRAPH', label: 'Graph', description: 'Live candlestick chart, objects & breakout zones' },
  { id: 'ANALYSIS', label: 'Analysis', description: 'Unified risk, liquidity, regime & thesis summary' },
  { id: 'HOLDERS', label: 'Holders · Bubble Map', description: 'Snipers, bundles & interactive 2D/3D bubble map' },
  { id: 'TRADES', label: 'Live Trades', description: 'Real-time BUY/SELL orderflow tape' },
  { id: 'SOCIAL_TRACKER', label: 'Social Tracker', description: 'Live X Tweets, Reddit posts, Telegram & Twitch stream' },
  { id: 'BUBBLE_2D', label: '2D Map', description: 'Full-width Cytoscape wallet relationship graph' },
  { id: 'BUBBLE_3D', label: '3D Map', description: 'Full-width Three.js 3D wallet topology' },
  { id: 'FORENSICS', label: 'Forensics', description: 'Contract checks, lifecycle & provider integrity' },
  { id: 'LIQUIDITY_VOLUME', label: 'Liquidity & Vol', description: 'LP depth, slippage & wash-volume detection' },
  { id: 'SOCIAL_RISK', label: 'Social & Risk', description: 'X/TG/Reddit/Twitch narrative & rug gates' },
  { id: 'CHECKLIST_PREDICTIONS', label: 'Checklist & ML', description: 'Automated rules, logged snapshots & overrides' },
];

export type WorkspaceDensity = 'COMPACT' | 'COMFORTABLE';
export type ScannerDockSide = 'LEFT' | 'RIGHT';

export interface WorkspaceLayoutState {
  presetId: LayoutPresetId;
  showScanner: boolean;
  showChart: boolean;
  showLowerPanel: boolean;
  showScorePanel: boolean;
  density: WorkspaceDensity;
  scannerSide: ScannerDockSide;
  leftWidth: number;
  rightWidth: number;
  chartHeight: number;
  openTabs: WorkspaceTabId[];
  activeTab: WorkspaceTabId;
}

export const LAYOUT_STORAGE_KEY = 'brigg_terminal_layout_v1';

export const LAYOUT_PRESETS: Record<Exclude<LayoutPresetId, 'CUSTOM'>, WorkspaceLayoutState> = {
  DEFAULT: {
    presetId: 'DEFAULT',
    showScanner: true,
    showChart: true,
    showLowerPanel: true,
    showScorePanel: true,
    density: 'COMPACT',
    scannerSide: 'LEFT',
    leftWidth: 308,
    rightWidth: 332,
    chartHeight: 335,
    openTabs: [
      'ANALYSIS',
      'HOLDERS',
      'SOCIAL_TRACKER',
      'TRADES',
      'FORENSICS',
      'LIQUIDITY_VOLUME',
      'SOCIAL_RISK',
      'CHECKLIST_PREDICTIONS',
    ],
    activeTab: 'ANALYSIS',
  },
  CHART_FOCUS: {
    presetId: 'CHART_FOCUS',
    showScanner: false,
    showChart: true,
    showLowerPanel: true,
    showScorePanel: true,
    density: 'COMPACT',
    scannerSide: 'LEFT',
    leftWidth: 280,
    rightWidth: 300,
    chartHeight: 455,
    openTabs: ['TRADES', 'SOCIAL_TRACKER', 'GRAPH', 'HOLDERS', 'LIQUIDITY_VOLUME'],
    activeTab: 'TRADES',
  },
  ANALYSIS_FOCUS: {
    presetId: 'ANALYSIS_FOCUS',
    showScanner: true,
    showChart: false,
    showLowerPanel: true,
    showScorePanel: true,
    density: 'COMFORTABLE',
    scannerSide: 'LEFT',
    leftWidth: 288,
    rightWidth: 364,
    chartHeight: 260,
    openTabs: [
      'ANALYSIS',
      'HOLDERS',
      'SOCIAL_TRACKER',
      'GRAPH',
      'FORENSICS',
      'LIQUIDITY_VOLUME',
      'SOCIAL_RISK',
      'CHECKLIST_PREDICTIONS',
    ],
    activeTab: 'ANALYSIS',
  },
};

const VALID_TAB_IDS = new Set<WorkspaceTabId>(WORKSPACE_TABS_META.map((t) => t.id));

export function clampNumber(val: number, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function sanitizeLayoutState(raw: unknown): WorkspaceLayoutState {
  const def = LAYOUT_PRESETS.DEFAULT;
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<WorkspaceLayoutState>;

  const openTabsRaw = Array.isArray(obj.openTabs)
    ? obj.openTabs.filter((id): id is WorkspaceTabId => VALID_TAB_IDS.has(id as WorkspaceTabId))
    : def.openTabs;
  const openTabs = openTabsRaw.length > 0 ? Array.from(new Set(openTabsRaw)) : def.openTabs;

  const activeTab =
    obj.activeTab && openTabs.includes(obj.activeTab) ? obj.activeTab : openTabs[0];

  const presetId: LayoutPresetId =
    obj.presetId === 'DEFAULT' ||
    obj.presetId === 'CHART_FOCUS' ||
    obj.presetId === 'ANALYSIS_FOCUS' ||
    obj.presetId === 'CUSTOM'
      ? obj.presetId
      : 'CUSTOM';

  const density: WorkspaceDensity =
    obj.density === 'COMFORTABLE' ? 'COMFORTABLE' : 'COMPACT';
  const scannerSide: ScannerDockSide =
    obj.scannerSide === 'RIGHT' ? 'RIGHT' : 'LEFT';

  return {
    presetId,
    showScanner: typeof obj.showScanner === 'boolean' ? obj.showScanner : def.showScanner,
    showChart: typeof obj.showChart === 'boolean' ? obj.showChart : def.showChart,
    showLowerPanel: typeof obj.showLowerPanel === 'boolean' ? obj.showLowerPanel : def.showLowerPanel,
    showScorePanel: typeof obj.showScorePanel === 'boolean' ? obj.showScorePanel : def.showScorePanel,
    density,
    scannerSide,
    leftWidth: clampNumber(Number(obj.leftWidth), 230, 460, def.leftWidth),
    rightWidth: clampNumber(Number(obj.rightWidth), 250, 480, def.rightWidth),
    chartHeight: clampNumber(Number(obj.chartHeight), 200, 580, def.chartHeight),
    openTabs,
    activeTab,
  };
}

export function loadSavedLayout(): WorkspaceLayoutState {
  try {
    const raw = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (!raw) return LAYOUT_PRESETS.DEFAULT;
    return sanitizeLayoutState(JSON.parse(raw));
  } catch {
    return LAYOUT_PRESETS.DEFAULT;
  }
}

export function saveLayout(state: WorkspaceLayoutState): void {
  try {
    window.localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function resetSavedLayout(): WorkspaceLayoutState {
  try {
    window.localStorage.removeItem(LAYOUT_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  return { ...LAYOUT_PRESETS.DEFAULT, openTabs: [...LAYOUT_PRESETS.DEFAULT.openTabs] };
}
