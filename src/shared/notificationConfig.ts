import type { LiveTradeEvent } from './types';

export const BUY_POPUP_TTL_MS = 2_500; // Default 2.5 seconds on-screen pop-up
export const BUY_NOTIFICATION_TTL_MS = 120_000; // 2 minutes in Notification Bar
export const MAX_CUSTOM_AUDIO_DATA_URL_CHARS = 550_000; // ~400KB base64 cap for safe localStorage

export type NotificationPosition =
  | 'TOP_LEFT'
  | 'TOP_CENTER'
  | 'TOP_RIGHT'
  | 'BOTTOM_LEFT'
  | 'BOTTOM_CENTER'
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

export type BriggNotificationCategory =
  | 'TOKEN_DISCOVERY'
  | 'ML_AI_SIGNALS'
  | 'PRICE_MOVEMENT'
  | 'LIQUIDITY_CHANGES'
  | 'WHALE_ACTIVITY'
  | 'RISK_WARNINGS'
  | 'SCAM_RUG_DETECTION'
  | 'WATCHLIST_ALERTS'
  | 'TRADING_EVENTS';

export type BriggSoundEventKey =
  | 'NEW_TOKEN_DISCOVERED'
  | 'STRONG_ML_SIGNAL'
  | 'BUY_SIGNAL'
  | 'SELL_SIGNAL'
  | 'RISK_WARNING'
  | 'SCAM_RUG_WARNING'
  | 'PRICE_ALERT'
  | 'SYSTEM_NOTIFICATION';

export type SoundEffectMode = 'NONE' | 'BRIGG_DEFAULT' | 'CUSTOM';

export interface EventSoundPreference {
  mode: SoundEffectMode;
  chimeId: NotificationChimeId;
  customAudioUrl?: string;
  customFileName?: string;
}

export const BRIGG_NOTIFICATION_CATEGORIES: Array<{
  id: BriggNotificationCategory;
  label: string;
  desc: string;
}> = [
  { id: 'TOKEN_DISCOVERY', label: 'Token Discovery', desc: 'New pairs passing initial Brigg quality filters' },
  { id: 'ML_AI_SIGNALS', label: 'ML/AI Signals', desc: 'High-conviction live ML flips & probability surges' },
  { id: 'PRICE_MOVEMENT', label: 'Price Movement', desc: 'Sharp 5M / 1H price breakouts or pullbacks' },
  { id: 'LIQUIDITY_CHANGES', label: 'Liquidity Changes', desc: 'LP depth additions, drains, or slippage shifts' },
  { id: 'WHALE_ACTIVITY', label: 'Whale Activity', desc: 'Large holder accumulation or distribution spikes' },
  { id: 'RISK_WARNINGS', label: 'Risk Warnings', desc: 'Pre-Dump risk escalation & gate blocks' },
  { id: 'SCAM_RUG_DETECTION', label: 'Scam/Rug Detection', desc: 'Critical contract, bundle, or rug hazard triggers' },
  { id: 'WATCHLIST_ALERTS', label: 'Watchlist Alerts', desc: 'Pinned token loss limits & status updates' },
  { id: 'TRADING_EVENTS', label: 'Trading Events', desc: 'Qualifying live orderflow buys & simulated fills' },
];

export const BRIGG_SOUND_EVENTS: Array<{
  key: BriggSoundEventKey;
  label: string;
  defaultChimeId: NotificationChimeId;
}> = [
  { key: 'NEW_TOKEN_DISCOVERED', label: 'New Token Discovered', defaultChimeId: 'TRENCH_PING' },
  { key: 'STRONG_ML_SIGNAL', label: 'Strong AI/ML Signal', defaultChimeId: 'ALPHA_CHIME' },
  { key: 'BUY_SIGNAL', label: 'Buy Signal', defaultChimeId: 'PADRE_DOUBLE' },
  { key: 'SELL_SIGNAL', label: 'Sell Signal', defaultChimeId: 'COIN_DROP' },
  { key: 'RISK_WARNING', label: 'Risk Warning', defaultChimeId: 'WIND' },
  { key: 'SCAM_RUG_WARNING', label: 'Scam/Rug Warning', defaultChimeId: 'DRAGON' },
  { key: 'PRICE_ALERT', label: 'Price Alert', defaultChimeId: 'SNIPER_CHORD' },
  { key: 'SYSTEM_NOTIFICATION', label: 'System Notification', defaultChimeId: 'STEALTH_TICK' },
];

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
  maxVisible: number; // 1..5
  displayDurationMs: number; // 1500..10000
  autoDismissRelated: boolean;
  soundEnabled: boolean;
  soundVolume: number; // 0..1
  chimeId: NotificationChimeId;
  categories: Record<BriggNotificationCategory, boolean>;
  eventSounds: Record<BriggSoundEventKey, EventSoundPreference>;
}

export const NOTIFICATION_PREFS_STORAGE_KEY = 'brigg_notification_prefs_v1';

export const DEFAULT_NOTIFICATION_CATEGORIES: Record<BriggNotificationCategory, boolean> = {
  TOKEN_DISCOVERY: true,
  ML_AI_SIGNALS: true,
  PRICE_MOVEMENT: true,
  LIQUIDITY_CHANGES: true,
  WHALE_ACTIVITY: true,
  RISK_WARNINGS: true,
  SCAM_RUG_DETECTION: true,
  WATCHLIST_ALERTS: true,
  TRADING_EVENTS: true,
};

export function createDefaultEventSounds(): Record<BriggSoundEventKey, EventSoundPreference> {
  return {
    NEW_TOKEN_DISCOVERED: { mode: 'BRIGG_DEFAULT', chimeId: 'TRENCH_PING' },
    STRONG_ML_SIGNAL: { mode: 'BRIGG_DEFAULT', chimeId: 'ALPHA_CHIME' },
    BUY_SIGNAL: { mode: 'BRIGG_DEFAULT', chimeId: 'PADRE_DOUBLE' },
    SELL_SIGNAL: { mode: 'BRIGG_DEFAULT', chimeId: 'COIN_DROP' },
    RISK_WARNING: { mode: 'BRIGG_DEFAULT', chimeId: 'WIND' },
    SCAM_RUG_WARNING: { mode: 'BRIGG_DEFAULT', chimeId: 'DRAGON' },
    PRICE_ALERT: { mode: 'BRIGG_DEFAULT', chimeId: 'SNIPER_CHORD' },
    SYSTEM_NOTIFICATION: { mode: 'BRIGG_DEFAULT', chimeId: 'STEALTH_TICK' },
  };
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  popupsEnabled: true,
  position: 'BOTTOM_RIGHT',
  maxVisible: 3,
  displayDurationMs: BUY_POPUP_TTL_MS,
  autoDismissRelated: true,
  soundEnabled: true,
  soundVolume: 0.7,
  chimeId: 'PADRE_DOUBLE',
  categories: { ...DEFAULT_NOTIFICATION_CATEGORIES },
  eventSounds: createDefaultEventSounds(),
};

export const NOTIFICATION_POSITION_OPTIONS: Array<{
  id: NotificationPosition;
  label: string;
  shortLabel: string;
}> = [
  { id: 'TOP_LEFT', label: 'Top Left', shortLabel: 'Top · Left' },
  { id: 'TOP_CENTER', label: 'Top Center', shortLabel: 'Top · Center' },
  { id: 'TOP_RIGHT', label: 'Top Right', shortLabel: 'Top · Right' },
  { id: 'BOTTOM_LEFT', label: 'Bottom Left', shortLabel: 'Bottom · Left' },
  { id: 'BOTTOM_CENTER', label: 'Bottom Center', shortLabel: 'Bottom · Center' },
  { id: 'BOTTOM_RIGHT', label: 'Bottom Right', shortLabel: 'Bottom · Right' },
];

const VALID_POSITIONS = new Set<NotificationPosition>([
  'TOP_LEFT',
  'TOP_CENTER',
  'TOP_RIGHT',
  'BOTTOM_LEFT',
  'BOTTOM_CENTER',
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

function isSafeAudioDataUrl(url: unknown): url is string {
  return (
    typeof url === 'string' &&
    url.startsWith('data:audio/') &&
    url.length > 20 &&
    url.length <= MAX_CUSTOM_AUDIO_DATA_URL_CHARS
  );
}

export function sanitizeNotificationPrefs(raw: unknown): NotificationPrefs {
  const defEvents = createDefaultEventSounds();
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_NOTIFICATION_PREFS,
      categories: { ...DEFAULT_NOTIFICATION_CATEGORIES },
      eventSounds: defEvents,
    };
  }
  const obj = raw as Partial<NotificationPrefs>;
  const volRaw =
    typeof obj.soundVolume === 'number' && Number.isFinite(obj.soundVolume)
      ? obj.soundVolume
      : DEFAULT_NOTIFICATION_PREFS.soundVolume;

  const maxVisibleRaw = Number(obj.maxVisible);
  const maxVisible = Number.isFinite(maxVisibleRaw)
    ? Math.max(1, Math.min(5, Math.round(maxVisibleRaw)))
    : DEFAULT_NOTIFICATION_PREFS.maxVisible;

  const durationRaw = Number(obj.displayDurationMs);
  const displayDurationMs = Number.isFinite(durationRaw)
    ? Math.max(1_500, Math.min(10_000, Math.round(durationRaw / 500) * 500))
    : DEFAULT_NOTIFICATION_PREFS.displayDurationMs;

  const categories = { ...DEFAULT_NOTIFICATION_CATEGORIES };
  if (obj.categories && typeof obj.categories === 'object') {
    for (const cat of BRIGG_NOTIFICATION_CATEGORIES) {
      const val = (obj.categories as Record<string, unknown>)[cat.id];
      if (typeof val === 'boolean') {
        categories[cat.id] = val;
      }
    }
  }

  const eventSounds = createDefaultEventSounds();
  if (obj.eventSounds && typeof obj.eventSounds === 'object') {
    for (const ev of BRIGG_SOUND_EVENTS) {
      const entry = (obj.eventSounds as Record<string, unknown>)[ev.key];
      if (entry && typeof entry === 'object') {
        const eObj = entry as Partial<EventSoundPreference>;
        const mode: SoundEffectMode =
          eObj.mode === 'NONE' || eObj.mode === 'BRIGG_DEFAULT' || eObj.mode === 'CUSTOM'
            ? eObj.mode
            : eventSounds[ev.key].mode;
        const chimeId =
          eObj.chimeId && VALID_CHIMES.has(eObj.chimeId)
            ? eObj.chimeId
            : eventSounds[ev.key].chimeId;
        const customAudioUrl = isSafeAudioDataUrl(eObj.customAudioUrl)
          ? eObj.customAudioUrl
          : undefined;
        eventSounds[ev.key] = {
          mode: mode === 'CUSTOM' && !customAudioUrl ? 'BRIGG_DEFAULT' : mode,
          chimeId,
          ...(customAudioUrl
            ? {
                customAudioUrl,
                customFileName:
                  typeof eObj.customFileName === 'string'
                    ? eObj.customFileName.slice(0, 80)
                    : 'custom-sound',
              }
            : {}),
        };
      }
    }
  }

  return {
    popupsEnabled:
      typeof obj.popupsEnabled === 'boolean'
        ? obj.popupsEnabled
        : DEFAULT_NOTIFICATION_PREFS.popupsEnabled,
    position:
      obj.position && VALID_POSITIONS.has(obj.position)
        ? obj.position
        : DEFAULT_NOTIFICATION_PREFS.position,
    maxVisible,
    displayDurationMs,
    autoDismissRelated:
      typeof obj.autoDismissRelated === 'boolean'
        ? obj.autoDismissRelated
        : DEFAULT_NOTIFICATION_PREFS.autoDismissRelated,
    soundEnabled:
      typeof obj.soundEnabled === 'boolean'
        ? obj.soundEnabled
        : DEFAULT_NOTIFICATION_PREFS.soundEnabled,
    soundVolume: Math.max(0, Math.min(1, volRaw)),
    chimeId:
      obj.chimeId && VALID_CHIMES.has(obj.chimeId)
        ? obj.chimeId
        : DEFAULT_NOTIFICATION_PREFS.chimeId,
    categories,
    eventSounds,
  };
}

export function loadSavedNotificationPrefs(): NotificationPrefs {
  try {
    const raw = window.localStorage.getItem(NOTIFICATION_PREFS_STORAGE_KEY);
    if (!raw) return sanitizeNotificationPrefs(null);
    return sanitizeNotificationPrefs(JSON.parse(raw));
  } catch {
    return sanitizeNotificationPrefs(null);
  }
}

export function saveNotificationPrefs(prefs: NotificationPrefs): void {
  try {
    window.localStorage.setItem(NOTIFICATION_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

export type NotificationSeverity = 'INFO' | 'OPPORTUNITY' | 'WARNING' | 'CRITICAL';
export type NotificationNavTarget = 'TOKEN' | 'ML_CENTER' | 'ALERTS';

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
  // Extended Brigg terminal alert context
  category?: BriggNotificationCategory;
  event_key?: BriggSoundEventKey;
  severity?: NotificationSeverity;
  title?: string;
  message?: string;
  nav_target?: NotificationNavTarget;
  action_label?: string;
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
  id: string,
  autoDismissRelated = false
): BuyNotificationItem[] {
  const target = items.find((i) => i.id === id);
  if (!target) return items;
  if (!autoDismissRelated) {
    return items.map((item) => (item.id === id ? { ...item, popup_dismissed: true } : item));
  }
  const targetCategory = target.category ?? 'TRADING_EVENTS';
  return items.map((item) => {
    if (item.id === id) return { ...item, popup_dismissed: true };
    const itemCategory = item.category ?? 'TRADING_EVENTS';
    if (item.address === target.address || itemCategory === targetCategory) {
      return { ...item, popup_dismissed: true };
    }
    return item;
  });
}

export function removeBuyNotificationById(
  items: BuyNotificationItem[],
  id: string,
  autoDismissRelated = false
): BuyNotificationItem[] {
  const target = items.find((i) => i.id === id);
  if (!target || !autoDismissRelated) {
    return items.filter((item) => item.id !== id);
  }
  const targetCategory = target.category ?? 'TRADING_EVENTS';
  return items.filter((item) => {
    if (item.id === id) return false;
    const itemCategory = item.category ?? 'TRADING_EVENTS';
    return item.address !== target.address && itemCategory !== targetCategory;
  });
}
