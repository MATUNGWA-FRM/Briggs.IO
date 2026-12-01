import type { LiveTradeEvent } from './types';

export const BUY_POPUP_TTL_MS = 2_500; // 2.5 seconds on-screen pop-up
export const BUY_NOTIFICATION_TTL_MS = 120_000; // 2 minutes in Notification Bar

export type NotificationPosition =
  | 'TOP_LEFT'
  | 'TOP_RIGHT'
  | 'BOTTOM_LEFT'
  | 'BOTTOM_RIGHT';

export type NotificationChimeId =
  | 'PADRE_DOUBLE'
  | 'TRENCH_PING'
  | 'SNIPER_CHORD'
  | 'COIN_DROP'
  | 'ALPHA_CHIME'
  | 'STEALTH_TICK'
  | 'DRAGON'
  | 'WIND'
  | 'GUNSHOT';

export const NOTIFICATION_CHIME_OPTIONS: Array<{
  id: NotificationChimeId;
  label: string;
  desc: string;
}> = [
  { id: 'PADRE_DOUBLE', label: 'Padre Classic', desc: 'Crisp G5->D6 double bell (~280ms)' },
  { id: 'TRENCH_PING', label: 'Trench Radar', desc: 'Single sharp sonar ping (~220ms)' },
  { id: 'SNIPER_CHORD', label: 'Sniper Arp', desc: 'Fast 3-note ascending triad (~310ms)' },
  { id: 'COIN_DROP', label: 'Token Drop', desc: 'Bright metallic plink (~250ms)' },
  { id: 'ALPHA_CHIME', label: 'Alpha Warm', desc: 'Soft harmonic chime (~320ms)' },
  { id: 'STEALTH_TICK', label: 'Stealth Tick', desc: 'Minimal soft desk click (~120ms)' },
  { id: 'DRAGON', label: 'Dragon', desc: 'Deep resonant roar swell (~380ms)' },
  { id: 'WIND', label: 'Wind', desc: 'Airy filtered breeze sweep (~340ms)' },
  { id: 'GUNSHOT', label: 'Gunshot', desc: 'Sharp punchy snap (~190ms)' },
];

export interface NotificationPrefs {
  popupsEnabled: boolean;
  position: NotificationPosition;
  soundEnabled: boolean;
  soundVolume: number;
  chimeId: NotificationChimeId;
}

export const NOTIFICATION_PREFS_STORAGE_KEY = 'brigg_notification_prefs_v1';

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  popupsEnabled: true,
  position: 'BOTTOM_RIGHT',
  soundEnabled: true,
  soundVolume: 0.7,
  chimeId: 'PADRE_DOUBLE',
};

export const NOTIFICATION_POSITION_OPTIONS: Array<{
  id: NotificationPosition;
  label: string;
  shortLabel: string;
}> = [
  { id: 'TOP_LEFT', label: 'Top Left', shortLabel: 'Top · Left' },
  { id: 'TOP_RIGHT', label: 'Top Right', shortLabel: 'Top · Right' },
  { id: 'BOTTOM_LEFT', label: 'Bottom Left', shortLabel: 'Bottom · Left' },
  { id: 'BOTTOM_RIGHT', label: 'Bottom Right', shortLabel: 'Bottom · Right' },
];

const VALID_POSITIONS = new Set<NotificationPosition>([
  'TOP_LEFT',
  'TOP_RIGHT',
  'BOTTOM_LEFT',
  'BOTTOM_RIGHT',
]);

const VALID_CHIMES = new Set<NotificationChimeId>([
  'PADRE_DOUBLE',
  'TRENCH_PING',
  'SNIPER_CHORD',
  'COIN_DROP',
  'ALPHA_CHIME',
  'STEALTH_TICK',
  'DRAGON',
  'WIND',
  'GUNSHOT',
]);

export function sanitizeNotificationPrefs(raw: unknown): NotificationPrefs {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_NOTIFICATION_PREFS };
  const obj = raw as Partial<NotificationPrefs>;
  const volRaw =
    typeof obj.soundVolume === 'number' && Number.isFinite(obj.soundVolume)
      ? obj.soundVolume
      : DEFAULT_NOTIFICATION_PREFS.soundVolume;
  return {
    popupsEnabled:
      typeof obj.popupsEnabled === 'boolean'
        ? obj.popupsEnabled
        : DEFAULT_NOTIFICATION_PREFS.popupsEnabled,
    position:
      obj.position && VALID_POSITIONS.has(obj.position)
        ? obj.position
        : DEFAULT_NOTIFICATION_PREFS.position,
    soundEnabled:
      typeof obj.soundEnabled === 'boolean'
        ? obj.soundEnabled
        : DEFAULT_NOTIFICATION_PREFS.soundEnabled,
    soundVolume: Math.max(0, Math.min(1, volRaw)),
    chimeId:
      obj.chimeId && VALID_CHIMES.has(obj.chimeId)
        ? obj.chimeId
        : DEFAULT_NOTIFICATION_PREFS.chimeId,
  };
}

export function loadSavedNotificationPrefs(): NotificationPrefs {
  try {
    const raw = window.localStorage.getItem(NOTIFICATION_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_NOTIFICATION_PREFS };
    return sanitizeNotificationPrefs(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_NOTIFICATION_PREFS };
  }
}

export function saveNotificationPrefs(prefs: NotificationPrefs): void {
  try {
    window.localStorage.setItem(NOTIFICATION_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

export interface BuyNotificationItem {
  id: string;
  address: string;
  symbol: string;
  price_usd: number;
  amount_usd: number;
  maker_short: string;
  source: LiveTradeEvent['source'];
  created_at_ms: number;
  popup_expires_at_ms: number;
  expires_at_ms: number;
  popup_dismissed?: boolean;
}

export function pruneExpiredBuyNotifications(
  items: BuyNotificationItem[],
  nowMs: number
): BuyNotificationItem[] {
  return items.filter((item) => item.expires_at_ms > nowMs);
}

export function getActivePopupNotifications(
  items: BuyNotificationItem[],
  nowMs: number
): BuyNotificationItem[] {
  return items.filter(
    (item) => !item.popup_dismissed && item.popup_expires_at_ms > nowMs && item.expires_at_ms > nowMs
  );
}

export function dismissPopupNotificationById(
  items: BuyNotificationItem[],
  id: string
): BuyNotificationItem[] {
  return items.map((item) => (item.id === id ? { ...item, popup_dismissed: true } : item));
}

export function removeBuyNotificationById(
  items: BuyNotificationItem[],
  id: string
): BuyNotificationItem[] {
  return items.filter((item) => item.id !== id);
}
