import type { LiveSignalType, PreDumpRiskLevel } from './types';

export type WatchlistIntent = 'AVOID_LOSS' | 'TRACK_ENTRY' | 'EXIT_WATCH';

export interface WatchlistItem {
  address: string;
  symbol: string;
  name?: string;
  added_at_ms: number;
  added_price_usd: number;
  floor_price_usd?: number; // Alert if live price drops at or below this floor
  max_dump_risk_pct?: number; // Alert if pre-dump risk meets/exceeds this %
  intent: WatchlistIntent;
  note?: string;
}

export interface WatchlistAlertEvaluation {
  triggered: boolean;
  severity: 'OK' | 'CAUTION' | 'LOSS_ALERT';
  reasons: string[];
  pnl_since_added_pct: number | null;
}

export const WATCHLIST_STORAGE_KEY = 'brigg_watchlist_v1';
export const MAX_WATCHLIST_ITEMS = 50;

export function sanitizeWatchlistItem(raw: unknown): WatchlistItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<WatchlistItem>;
  const address = typeof obj.address === 'string' ? obj.address.trim() : '';
  const symbol = typeof obj.symbol === 'string' ? obj.symbol.trim().slice(0, 24) : '';
  if (!address || !symbol) return null;

  const addedPrice =
    typeof obj.added_price_usd === 'number' && Number.isFinite(obj.added_price_usd) && obj.added_price_usd > 0
      ? obj.added_price_usd
      : 0;
  const floorPrice =
    typeof obj.floor_price_usd === 'number' && Number.isFinite(obj.floor_price_usd) && obj.floor_price_usd > 0
      ? obj.floor_price_usd
      : undefined;
  const maxDump =
    typeof obj.max_dump_risk_pct === 'number' && Number.isFinite(obj.max_dump_risk_pct)
      ? Math.max(20, Math.min(95, Math.round(obj.max_dump_risk_pct)))
      : 60;
  const intent: WatchlistIntent =
    obj.intent === 'AVOID_LOSS' || obj.intent === 'TRACK_ENTRY' || obj.intent === 'EXIT_WATCH'
      ? obj.intent
      : 'AVOID_LOSS';

  return {
    address,
    symbol,
    name: typeof obj.name === 'string' ? obj.name.trim().slice(0, 48) : undefined,
    added_at_ms:
      typeof obj.added_at_ms === 'number' && Number.isFinite(obj.added_at_ms)
        ? obj.added_at_ms
        : Date.now(),
    added_price_usd: addedPrice,
    floor_price_usd: floorPrice,
    max_dump_risk_pct: maxDump,
    intent,
    note: typeof obj.note === 'string' ? obj.note.trim().slice(0, 140) : undefined,
  };
}

export function sanitizeWatchlist(raw: unknown): WatchlistItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: WatchlistItem[] = [];
  for (const item of raw) {
    const clean = sanitizeWatchlistItem(item);
    if (!clean || seen.has(clean.address)) continue;
    seen.add(clean.address);
    out.push(clean);
    if (out.length >= MAX_WATCHLIST_ITEMS) break;
  }
  return out;
}

export function loadSavedWatchlist(): WatchlistItem[] {
  try {
    const raw = window.localStorage.getItem(WATCHLIST_STORAGE_KEY);
    if (!raw) return [];
    return sanitizeWatchlist(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveWatchlist(items: WatchlistItem[]): void {
  try {
    window.localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

export function upsertWatchlistItem(
  list: WatchlistItem[],
  item: WatchlistItem
): WatchlistItem[] {
  const clean = sanitizeWatchlistItem(item);
  if (!clean) return list;
  const existingIdx = list.findIndex((i) => i.address === clean.address);
  if (existingIdx >= 0) {
    const updated = [...list];
    updated[existingIdx] = {
      ...updated[existingIdx],
      ...clean,
      added_at_ms: updated[existingIdx].added_at_ms,
      added_price_usd: updated[existingIdx].added_price_usd || clean.added_price_usd,
    };
    return updated;
  }
  return [clean, ...list].slice(0, MAX_WATCHLIST_ITEMS);
}

export function removeWatchlistItem(list: WatchlistItem[], address: string): WatchlistItem[] {
  return list.filter((i) => i.address !== address);
}

export function evaluateWatchlistLossAlert(
  item: WatchlistItem,
  live?: {
    price_usd?: number;
    price_change_1h?: number;
    pre_dump_risk_pct?: number;
    pre_dump_level?: PreDumpRiskLevel;
    live_signal?: LiveSignalType;
    risk_score?: number;
  }
): WatchlistAlertEvaluation {
  if (!live) {
    return { triggered: false, severity: 'OK', reasons: [], pnl_since_added_pct: null };
  }

  const reasons: string[] = [];
  const price = typeof live.price_usd === 'number' && live.price_usd > 0 ? live.price_usd : undefined;
  const pnlPct =
    price !== undefined && item.added_price_usd > 0
      ? Number((((price - item.added_price_usd) / item.added_price_usd) * 100).toFixed(2))
      : null;

  if (price !== undefined && item.floor_price_usd && price <= item.floor_price_usd) {
    reasons.push(`Price $${price} <= floor $${item.floor_price_usd}`);
  }

  const maxDump = item.max_dump_risk_pct ?? 60;
  if (typeof live.pre_dump_risk_pct === 'number' && live.pre_dump_risk_pct >= maxDump) {
    reasons.push(`Dump risk ${live.pre_dump_risk_pct}% >= ${maxDump}% guard`);
  } else if (
    live.pre_dump_level === 'HIGH DUMP RISK' ||
    live.pre_dump_level === 'CONFIRMED DUMP'
  ) {
    reasons.push(`Pre-dump ${live.pre_dump_level}`);
  }

  if (live.live_signal === 'SELL' || live.live_signal === 'DUMP RISK') {
    reasons.push(`Signal: ${live.live_signal}`);
  } else if (live.live_signal === 'PARTIAL SELL') {
    reasons.push('Signal: PARTIAL SELL');
  }

  if (pnlPct !== null && pnlPct <= -10 && item.intent === 'AVOID_LOSS') {
    reasons.push(`Down ${pnlPct.toFixed(1)}% since watched`);
  }

  const hasAcuteLossRisk =
    (price !== undefined && Boolean(item.floor_price_usd) && price <= (item.floor_price_usd ?? 0)) ||
    live.live_signal === 'SELL' ||
    live.live_signal === 'DUMP RISK' ||
    live.pre_dump_level === 'HIGH DUMP RISK' ||
    live.pre_dump_level === 'CONFIRMED DUMP' ||
    (typeof live.pre_dump_risk_pct === 'number' && live.pre_dump_risk_pct >= maxDump);

  return {
    triggered: reasons.length > 0,
    severity: hasAcuteLossRisk ? 'LOSS_ALERT' : reasons.length > 0 ? 'CAUTION' : 'OK',
    reasons,
    pnl_since_added_pct: pnlPct,
  };
}
