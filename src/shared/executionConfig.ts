import type { ChartMarkerSettings, ChartTradeMarker } from './types';

export type OrderType = 'MARKET' | 'LIMIT' | 'BUY_THE_DIP' | 'DCA_TWAP';
export type LimitTriggerKind = 'TAKE_PROFIT' | 'STOP_LOSS' | 'TRAILING_STOP';
export type PriorityTier = 'NORMAL' | 'FAST' | 'TURBO';

export type ExecutionMode = 'SIMULATION';

export interface ExecutionSettings {
  showExecutionTicket: boolean;
  executionMode: ExecutionMode;
  slippageBps: number; // 10 .. 5000 (100 = 1%)
  priorityTier: PriorityTier;
  infernoMode: boolean;
  mevProtection: boolean;
  activeOrderType: OrderType;
  limitKind: LimitTriggerKind;
  limitTargetPct: number;
  trailingStopPct: number;
  dipTriggerPct: number;
  dcaSlices: number;
  dcaIntervalMinutes: number;
  positionSizeUsd: number;
}

export interface StagedOrderItem {
  id: string;
  address: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  orderType: OrderType;
  limitKind?: LimitTriggerKind;
  triggerPriceUsd: number;
  sizeUsd: number;
  slippageBps: number;
  priorityTier: PriorityTier;
  infernoMode: boolean;
  mevProtection: boolean;
  dcaSlices?: number;
  dcaIntervalMinutes?: number;
  createdAtMs: number;
  status: 'STAGED_SIM';
}

export interface SimulatedExecutionFeedback {
  id: string;
  address: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  orderType: OrderType;
  limitKind?: LimitTriggerKind;
  sizeUsd: number;
  triggerPriceUsd: number;
  estimatedFillPriceUsd: number;
  estimatedTokenQty: number;
  estimatedImpactPct: number;
  priorityFeeSol: number;
  slippagePct: number;
  mevProtection: boolean;
  simulatedAtMs: number;
  note: string;
}

export const EXECUTION_SETTINGS_KEY = 'brigg_execution_settings_v1';
export const SIM_STAGED_ORDERS_KEY = 'brigg_sim_staged_orders_v1';
export const CHART_MARKER_SETTINGS_KEY = 'brigg_chart_marker_settings_v1';

export const DEFAULT_EXECUTION_SETTINGS: ExecutionSettings = {
  showExecutionTicket: true,
  executionMode: 'SIMULATION',
  slippageBps: 100, // 1.0%
  priorityTier: 'FAST',
  infernoMode: false,
  mevProtection: true,
  activeOrderType: 'MARKET',
  limitKind: 'TAKE_PROFIT',
  limitTargetPct: 25,
  trailingStopPct: 8,
  dipTriggerPct: 10,
  dcaSlices: 4,
  dcaIntervalMinutes: 5,
  positionSizeUsd: 1500,
};

export const DEFAULT_CHART_MARKER_SETTINGS: ChartMarkerSettings = {
  showDev: true,
  showKol: true,
  showPersonal: true,
  showBot: true,
  showKolHoldingBars: true,
  size: 'SM',
  xShiftBars: 0,
};

const BASE58_CA_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const BASE58_CA_EXTRACT_RE = /\b([1-9A-HJ-NP-Za-km-z]{32,44})\b/;

export function isSolanaContractAddress(value: string): boolean {
  return BASE58_CA_RE.test(value.trim());
}

/**
 * Extracts a valid Solana Base58 Contract Address from raw pasted text or common explorer/DEX URLs
 * (e.g. DexScreener, Pump.fun, Solscan, GMGN, Padre).
 */
export function extractSolanaCaFromInput(raw: string): string | null {
  const clean = raw.trim();
  if (!clean) return null;
  if (BASE58_CA_RE.test(clean)) return clean;

  // Match URL path tokens or embedded CA tokens
  const match = clean.match(BASE58_CA_EXTRACT_RE);
  if (match && match[1] && BASE58_CA_RE.test(match[1])) {
    return match[1];
  }
  return null;
}

export function sanitizeExecutionSettings(raw: unknown): ExecutionSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_EXECUTION_SETTINGS };
  const obj = raw as Partial<ExecutionSettings>;
  const clamp = (val: unknown, min: number, max: number, fallback: number) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, Math.round(n)));
  };

  const validTypes: OrderType[] = ['MARKET', 'LIMIT', 'BUY_THE_DIP', 'DCA_TWAP'];
  const validKinds: LimitTriggerKind[] = ['TAKE_PROFIT', 'STOP_LOSS', 'TRAILING_STOP'];
  const validTiers: PriorityTier[] = ['NORMAL', 'FAST', 'TURBO'];

  return {
    showExecutionTicket:
      typeof obj.showExecutionTicket === 'boolean'
        ? obj.showExecutionTicket
        : DEFAULT_EXECUTION_SETTINGS.showExecutionTicket,
    // Locked to SIMULATION while Brigg.AI operates as a token-analysis platform
    executionMode: 'SIMULATION',
    slippageBps: clamp(obj.slippageBps, 10, 5000, DEFAULT_EXECUTION_SETTINGS.slippageBps),
    priorityTier: validTiers.includes(obj.priorityTier as PriorityTier)
      ? (obj.priorityTier as PriorityTier)
      : DEFAULT_EXECUTION_SETTINGS.priorityTier,
    infernoMode: typeof obj.infernoMode === 'boolean' ? obj.infernoMode : DEFAULT_EXECUTION_SETTINGS.infernoMode,
    mevProtection:
      typeof obj.mevProtection === 'boolean' ? obj.mevProtection : DEFAULT_EXECUTION_SETTINGS.mevProtection,
    activeOrderType: validTypes.includes(obj.activeOrderType as OrderType)
      ? (obj.activeOrderType as OrderType)
      : DEFAULT_EXECUTION_SETTINGS.activeOrderType,
    limitKind: validKinds.includes(obj.limitKind as LimitTriggerKind)
      ? (obj.limitKind as LimitTriggerKind)
      : DEFAULT_EXECUTION_SETTINGS.limitKind,
    limitTargetPct: clamp(obj.limitTargetPct, 1, 500, DEFAULT_EXECUTION_SETTINGS.limitTargetPct),
    trailingStopPct: clamp(obj.trailingStopPct, 1, 75, DEFAULT_EXECUTION_SETTINGS.trailingStopPct),
    dipTriggerPct: clamp(obj.dipTriggerPct, 1, 65, DEFAULT_EXECUTION_SETTINGS.dipTriggerPct),
    dcaSlices: clamp(obj.dcaSlices, 2, 20, DEFAULT_EXECUTION_SETTINGS.dcaSlices),
    dcaIntervalMinutes: clamp(obj.dcaIntervalMinutes, 1, 240, DEFAULT_EXECUTION_SETTINGS.dcaIntervalMinutes),
    positionSizeUsd: clamp(obj.positionSizeUsd, 25, 250_000, DEFAULT_EXECUTION_SETTINGS.positionSizeUsd),
  };
}

export function loadExecutionSettings(): ExecutionSettings {
  try {
    const raw = window.localStorage.getItem(EXECUTION_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_EXECUTION_SETTINGS };
    return sanitizeExecutionSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_EXECUTION_SETTINGS };
  }
}

export function saveExecutionSettings(next: ExecutionSettings): void {
  try {
    window.localStorage.setItem(EXECUTION_SETTINGS_KEY, JSON.stringify(sanitizeExecutionSettings(next)));
  } catch {
    // ignore
  }
}

export function loadStagedSimOrders(): StagedOrderItem[] {
  try {
    const raw = window.localStorage.getItem(SIM_STAGED_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (o): o is StagedOrderItem =>
          Boolean(o) &&
          typeof o.id === 'string' &&
          typeof o.address === 'string' &&
          typeof o.symbol === 'string' &&
          (o.side === 'BUY' || o.side === 'SELL') &&
          typeof o.triggerPriceUsd === 'number' &&
          typeof o.sizeUsd === 'number'
      )
      .slice(0, 20)
      .map((o) => ({ ...o, status: 'STAGED_SIM' as const }));
  } catch {
    return [];
  }
}

export function saveStagedSimOrders(orders: StagedOrderItem[]): void {
  try {
    window.localStorage.setItem(SIM_STAGED_ORDERS_KEY, JSON.stringify(orders.slice(0, 20)));
  } catch {
    // ignore
  }
}

export function buildSimulatedExecutionFeedback(params: {
  address: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  settings: ExecutionSettings;
  spotPriceUsd: number;
  liquidityUsd: number;
}): SimulatedExecutionFeedback {
  const { address, symbol, side, settings, spotPriceUsd, liquidityUsd } = params;
  const effectiveSide: 'BUY' | 'SELL' =
    settings.activeOrderType === 'BUY_THE_DIP' ? 'BUY' : side;
  const est = computeOrderTicketEstimate({
    settings,
    side: effectiveSide,
    spotPriceUsd,
    liquidityUsd,
  });
  const impactFactor = est.estimatedImpactPct / 100;
  const fillMultiplier = effectiveSide === 'BUY' ? 1 + impactFactor : Math.max(0.01, 1 - impactFactor);
  const estimatedFillPriceUsd = Number(
    Math.max(1e-9, est.triggerPriceUsd * fillMultiplier).toPrecision(6)
  );
  const estimatedTokenQty =
    estimatedFillPriceUsd > 0 ? Math.round((settings.positionSizeUsd / estimatedFillPriceUsd) * 100) / 100 : 0;

  return {
    id: `sim_fx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    address,
    symbol,
    side: effectiveSide,
    orderType: settings.activeOrderType,
    limitKind: settings.activeOrderType === 'LIMIT' ? settings.limitKind : undefined,
    sizeUsd: settings.positionSizeUsd,
    triggerPriceUsd: est.triggerPriceUsd,
    estimatedFillPriceUsd,
    estimatedTokenQty,
    estimatedImpactPct: est.estimatedImpactPct,
    priorityFeeSol: est.priorityFeeSol,
    slippagePct: Number((settings.slippageBps / 100).toFixed(2)),
    mevProtection: settings.mevProtection,
    simulatedAtMs: Date.now(),
    note: 'Local simulation only — no wallet connected or live transaction sent.',
  };
}

export function assessSlippageRisk(slippageBps: number): {
  level: 'LOW' | 'NORMAL' | 'HIGH' | 'EXTREME';
  warning?: string;
} {
  if (slippageBps >= 1500) {
    return {
      level: 'EXTREME',
      warning: `Extreme slippage (${(slippageBps / 100).toFixed(1)}%): severe sandwich & unfavorable fill exposure.`,
    };
  }
  if (slippageBps >= 500) {
    return {
      level: 'HIGH',
      warning: `High slippage (${(slippageBps / 100).toFixed(1)}%): enable MEV Shield or tighten tolerance.`,
    };
  }
  if (slippageBps <= 50) {
    return { level: 'LOW' };
  }
  return { level: 'NORMAL' };
}

export function computeOrderTicketEstimate(params: {
  settings: ExecutionSettings;
  side: 'BUY' | 'SELL';
  spotPriceUsd: number;
  liquidityUsd: number;
}): {
  priorityFeeSol: number;
  estimatedImpactPct: number;
  triggerPriceUsd: number;
  perSliceUsd: number;
  slippageAssessment: ReturnType<typeof assessSlippageRisk>;
} {
  const { settings, side, spotPriceUsd, liquidityUsd } = params;
  const baseFee =
    settings.priorityTier === 'NORMAL' ? 0.00025 : settings.priorityTier === 'FAST' ? 0.0012 : 0.0038;
  const infernoExtra = settings.infernoMode ? 0.0045 : 0;
  const mevExtra = settings.mevProtection ? 0.0005 : 0;
  const priorityFeeSol = Number((baseFee + infernoExtra + mevExtra).toFixed(5));

  const perSliceUsd =
    settings.activeOrderType === 'DCA_TWAP'
      ? Math.round((settings.positionSizeUsd / Math.max(2, settings.dcaSlices)) * 100) / 100
      : settings.positionSizeUsd;

  const safeLiq = Math.max(1000, liquidityUsd);
  const estimatedImpactPct = Number(
    Math.min(48, (perSliceUsd / (safeLiq * 0.5)) * 100).toFixed(2)
  );

  let triggerPriceUsd = spotPriceUsd;
  if (settings.activeOrderType === 'BUY_THE_DIP') {
    triggerPriceUsd = spotPriceUsd * (1 - settings.dipTriggerPct / 100);
  } else if (settings.activeOrderType === 'LIMIT') {
    if (settings.limitKind === 'TAKE_PROFIT') {
      triggerPriceUsd =
        side === 'BUY'
          ? spotPriceUsd * (1 - settings.limitTargetPct / 100)
          : spotPriceUsd * (1 + settings.limitTargetPct / 100);
    } else if (settings.limitKind === 'STOP_LOSS') {
      triggerPriceUsd = spotPriceUsd * (1 - settings.limitTargetPct / 100);
    } else {
      triggerPriceUsd = spotPriceUsd * (1 - settings.trailingStopPct / 100);
    }
  }

  return {
    priorityFeeSol,
    estimatedImpactPct,
    triggerPriceUsd: Number(Math.max(1e-9, triggerPriceUsd).toPrecision(6)),
    perSliceUsd,
    slippageAssessment: assessSlippageRisk(settings.slippageBps),
  };
}

export function sanitizeChartMarkerSettings(raw: unknown): ChartMarkerSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_CHART_MARKER_SETTINGS };
  const obj = raw as Partial<ChartMarkerSettings>;
  const validSizes: ChartMarkerSettings['size'][] = ['SM', 'MD', 'LG'];
  const rawShift = Number(obj.xShiftBars);
  return {
    showDev: typeof obj.showDev === 'boolean' ? obj.showDev : true,
    showKol: typeof obj.showKol === 'boolean' ? obj.showKol : true,
    showPersonal: typeof obj.showPersonal === 'boolean' ? obj.showPersonal : true,
    showBot: typeof obj.showBot === 'boolean' ? obj.showBot : true,
    showKolHoldingBars:
      typeof obj.showKolHoldingBars === 'boolean' ? obj.showKolHoldingBars : true,
    size: validSizes.includes(obj.size as ChartMarkerSettings['size'])
      ? (obj.size as ChartMarkerSettings['size'])
      : 'SM',
    xShiftBars: Number.isFinite(rawShift) ? Math.max(-10, Math.min(10, Math.round(rawShift))) : 0,
  };
}

export function loadChartMarkerSettings(): ChartMarkerSettings {
  try {
    const raw = window.localStorage.getItem(CHART_MARKER_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_CHART_MARKER_SETTINGS };
    return sanitizeChartMarkerSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_CHART_MARKER_SETTINGS };
  }
}

export function saveChartMarkerSettings(next: ChartMarkerSettings): void {
  try {
    window.localStorage.setItem(
      CHART_MARKER_SETTINGS_KEY,
      JSON.stringify(sanitizeChartMarkerSettings(next))
    );
  } catch {
    // ignore
  }
}

export function filterAndShiftTradeMarkers(params: {
  markers: ChartTradeMarker[];
  settings: ChartMarkerSettings;
  stepSec: number;
  minTime?: number;
  maxTime?: number;
}): Array<ChartTradeMarker & { shiftedTime: number; markerSize: 1 | 2 | 3 }> {
  const { markers, settings, stepSec, minTime, maxTime } = params;
  const markerSize: 1 | 2 | 3 = settings.size === 'LG' ? 3 : settings.size === 'MD' ? 2 : 1;

  return markers
    .filter((m) => {
      if (m.category === 'DEV' && !settings.showDev) return false;
      if (m.category === 'KOL' && !settings.showKol) return false;
      if (m.category === 'PERSONAL' && !settings.showPersonal) return false;
      if (m.category === 'BOT' && !settings.showBot) return false;
      return true;
    })
    .map((m) => {
      let shiftedTime = m.time + settings.xShiftBars * stepSec;
      if (minTime !== undefined) shiftedTime = Math.max(minTime, shiftedTime);
      if (maxTime !== undefined) shiftedTime = Math.min(maxTime, shiftedTime);
      return {
        ...m,
        shiftedTime,
        markerSize,
      };
    });
}
