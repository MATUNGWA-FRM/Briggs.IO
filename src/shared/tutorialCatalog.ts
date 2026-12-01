export type SubtitleLanguageCode = 'en' | 'es' | 'fr' | 'de' | 'pt';

export const SUBTITLE_LANGUAGES: Array<{ code: SubtitleLanguageCode; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'pt', label: 'Português' },
];

export type TutorialUiAction =
  | { type: 'SET_VIEW'; view: 'TERMINAL' | 'MODEL_CENTER' }
  | { type: 'SET_MODE'; mode: 'SHITCOIN' | 'MEMECOIN' }
  | { type: 'OPEN_TAB'; tabId: string }
  | { type: 'CLOSE_DRAWERS' }
  | { type: 'OPEN_SETTINGS'; tab?: 'GENERAL' | 'SOCIAL_ENGINE' | 'INDICATOR' | 'ML' | 'MANUAL' | 'ADVANCED' }
  | { type: 'OPEN_ALERTS' }
  | { type: 'EXPAND_SCORE_ANALYSIS'; expanded: boolean }
  | { type: 'PREVIEW_LIVE_SIGNAL'; enabled: boolean }
  | { type: 'TRIGGER_DEMO_NOTIFICATION'; playSound: boolean };

export interface TutorialStep {
  id: string;
  atSec: number;
  endSec: number;
  heading: string;
  targetId: string; // matches [data-tutorial-target="..."] in the real Brigg DOM
  cursorClick?: boolean;
  annotation: string;
  narration: string;
  subtitles?: Partial<Record<SubtitleLanguageCode, string>>;
  uiActions?: TutorialUiAction[];
}

export interface TutorialChapterMeta {
  id: string;
  chapterNumber: number;
  title: string;
  libraryLabel: string;
  durationSec: number;
  category: 'Core' | 'Discovery' | 'Analysis' | 'Risk & Signals' | 'Controls';
  summary: string;
}

export interface TutorialChapterScript extends TutorialChapterMeta {
  steps: TutorialStep[];
}

export interface TutorialUserPrefs {
  voiceURI: string;
  playbackRate: 0.75 | 1 | 1.25 | 1.5;
  volume: number; // 0..1
  muted: boolean;
  captionsEnabled: boolean;
  subtitleLang: SubtitleLanguageCode;
}

export interface TutorialProgressState {
  completedIds: string[];
  lastChapterId: string | null;
  lastPositionByChapter: Record<string, number>;
}

export const TUTORIAL_PREFS_STORAGE_KEY = 'brigg_tutorial_prefs_v1';
export const TUTORIAL_PROGRESS_STORAGE_KEY = 'brigg_tutorial_progress_v1';

export const DEFAULT_TUTORIAL_PREFS: TutorialUserPrefs = {
  voiceURI: '',
  playbackRate: 1,
  volume: 0.85,
  muted: false,
  captionsEnabled: true,
  subtitleLang: 'en',
};

export const DEFAULT_TUTORIAL_PROGRESS: TutorialProgressState = {
  completedIds: [],
  lastChapterId: null,
  lastPositionByChapter: {},
};

/**
 * Lightweight metadata catalog loaded on startup.
 * Full step timelines and narration scripts are lazy-loaded on demand via import('./tutorialScripts').
 */
export const TUTORIAL_CHAPTER_CATALOG: TutorialChapterMeta[] = [
  {
    id: 'ch_intro',
    chapterNumber: 1,
    title: 'Introduction to Brigg',
    libraryLabel: 'Getting Started',
    durationSec: 26,
    category: 'Core',
    summary: 'See the real three-column Brigg workspace and learn how Brigg organizes market scanning, charts, and risk checks.',
  },
  {
    id: 'ch_discovery',
    chapterNumber: 2,
    title: 'Token Discovery & Filtering',
    libraryLabel: 'Discovery',
    durationSec: 28,
    category: 'Discovery',
    summary: 'Explore Shitcoin vs Memecoin modes, stage tabs, sorting, and how Brigg ranks quality candidates.',
  },
  {
    id: 'ch_token_analysis',
    chapterNumber: 3,
    title: 'Token Analysis & Live Chart',
    libraryLabel: 'Token Analysis',
    durationSec: 30,
    category: 'Analysis',
    summary: 'Search or paste a Solana contract address, inspect Mint/Freeze/LP flags, and read candlesticks, timeframes, and tools.',
  },
  {
    id: 'ch_overview',
    chapterNumber: 4,
    title: 'Analysis Overview',
    libraryLabel: 'Overview',
    durationSec: 24,
    category: 'Analysis',
    summary: 'Review the four summary cards, Pre-Trade Gate status, and deep-dive tabs like Holders and Liquidity.',
  },
  {
    id: 'ch_ml_technical',
    chapterNumber: 5,
    title: 'ML Center & Technical Factors',
    libraryLabel: 'ML / Technical Analysis',
    durationSec: 32,
    category: 'Analysis',
    summary: 'Open the live ML Center dashboard to inspect model versions, validation gates, and holder/volume intelligence.',
  },
  {
    id: 'ch_risk_opportunity',
    chapterNumber: 6,
    title: 'Risk, Opportunity & Strategy Plan',
    libraryLabel: 'Risk & Opportunity',
    durationSec: 30,
    category: 'Risk & Signals',
    summary: 'Compare Opportunity Score against Risk Score, Confidence, Invalidation conditions, and adaptive exit levels.',
  },
  {
    id: 'ch_live_signals',
    chapterNumber: 7,
    title: 'Live Signals & Decision Support',
    libraryLabel: 'Live Signals',
    durationSec: 28,
    category: 'Risk & Signals',
    summary: 'Understand BUY, HOLD, PARTIAL SELL, Pre-Dump Risk, Entry Grade, and why signals support rather than guarantee trades.',
  },
  {
    id: 'ch_settings',
    chapterNumber: 8,
    title: 'Settings & Workspace Customization',
    libraryLabel: 'Settings',
    durationSec: 26,
    category: 'Controls',
    summary: 'Navigate General, Social Engine, Indicator, ML, Manual, and Advanced Appearance/Layout preferences.',
  },
  {
    id: 'ch_notifications',
    chapterNumber: 9,
    title: 'Live Notifications & Chime',
    libraryLabel: 'Notifications',
    durationSec: 24,
    category: 'Controls',
    summary: 'Watch a synchronized live buy pop-up with the Padre-style notification chime and manage the 2-minute Notification Bar.',
  },
  {
    id: 'ch_quick_start',
    chapterNumber: 10,
    title: 'Quick Start Walkthrough',
    libraryLabel: 'Complete Walkthrough',
    durationSec: 32,
    category: 'Core',
    summary: 'Follow the complete workflow end to end: Discovery → Chart & Overview → Risk & Signal Review → Watchlist.',
  },
];

export function loadTutorialPrefs(): TutorialUserPrefs {
  try {
    const raw = window.localStorage.getItem(TUTORIAL_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_TUTORIAL_PREFS };
    const parsed = JSON.parse(raw) as Partial<TutorialUserPrefs>;
    const rate = parsed.playbackRate;
    const validRate: 0.75 | 1 | 1.25 | 1.5 =
      rate === 0.75 || rate === 1 || rate === 1.25 || rate === 1.5 ? rate : 1;
    const lang = parsed.subtitleLang;
    const validLang: SubtitleLanguageCode =
      lang === 'en' || lang === 'es' || lang === 'fr' || lang === 'de' || lang === 'pt'
        ? lang
        : 'en';
    return {
      voiceURI: typeof parsed.voiceURI === 'string' ? parsed.voiceURI : '',
      playbackRate: validRate,
      volume:
        typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
          ? Math.max(0, Math.min(1, parsed.volume))
          : DEFAULT_TUTORIAL_PREFS.volume,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : false,
      captionsEnabled:
        typeof parsed.captionsEnabled === 'boolean' ? parsed.captionsEnabled : true,
      subtitleLang: validLang,
    };
  } catch {
    return { ...DEFAULT_TUTORIAL_PREFS };
  }
}

export function saveTutorialPrefs(prefs: TutorialUserPrefs): void {
  try {
    window.localStorage.setItem(TUTORIAL_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

export function loadTutorialProgress(): TutorialProgressState {
  try {
    const raw = window.localStorage.getItem(TUTORIAL_PROGRESS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_TUTORIAL_PROGRESS, lastPositionByChapter: {} };
    const parsed = JSON.parse(raw) as Partial<TutorialProgressState>;
    const validIds = new Set(TUTORIAL_CHAPTER_CATALOG.map((c) => c.id));
    const completedIds = Array.isArray(parsed.completedIds)
      ? Array.from(new Set(parsed.completedIds.filter((id) => validIds.has(id))))
      : [];
    const lastPositionByChapter: Record<string, number> = {};
    if (parsed.lastPositionByChapter && typeof parsed.lastPositionByChapter === 'object') {
      for (const [k, v] of Object.entries(parsed.lastPositionByChapter)) {
        if (validIds.has(k) && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
          lastPositionByChapter[k] = v;
        }
      }
    }
    return {
      completedIds,
      lastChapterId:
        typeof parsed.lastChapterId === 'string' && validIds.has(parsed.lastChapterId)
          ? parsed.lastChapterId
          : null,
      lastPositionByChapter,
    };
  } catch {
    return { ...DEFAULT_TUTORIAL_PROGRESS, lastPositionByChapter: {} };
  }
}

export function saveTutorialProgress(progress: TutorialProgressState): void {
  try {
    window.localStorage.setItem(TUTORIAL_PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage quota errors
  }
}
