export interface TerminalThemeColors {
  bgCanvas: string;
  bgSurface: string;
  borderColor: string;
  accentColor: string;
  bullColor: string;
  bearColor: string;
}

export interface AppThemePreset {
  id: string;
  name: string;
  description: string;
  colors: TerminalThemeColors;
}

export type ThemeMode = 'light' | 'tg-day' | 'tg-night' | 'dark' | 'amoled';
export type AccentSwatch = 'violet' | 'emerald' | 'ocean';

export interface AppearanceSettings {
  theme: ThemeMode;
  accent: AccentSwatch;
  fontScale: number; // 0.85 .. 1.20
  patternEnabled: boolean;
  patternOpacity: number; // 0 .. 0.06
}

export interface ThemeModeMeta {
  id: ThemeMode;
  label: string;
  shortLabel: string;
  description: string;
  isDark: boolean;
  bgApp: string;
  bgPanel: string;
  bgCard: string;
  bgElevated: string;
  textPrimary: string;
  textMuted: string;
  borderSubtle: string;
  bull: string;
  bear: string;
  warn: string;
  gridLine: string;
}

export interface AccentSwatchMeta {
  id: AccentSwatch;
  label: string;
  hex: string;
  softHex: string;
  textDarkTheme: string;
  textLightTheme: string;
  gradient: string;
}

export interface ChartThemePalette {
  isDark: boolean;
  background: string;
  panelBg: string;
  textColor: string;
  gridColor: string;
  borderColor: string;
  crosshairBg: string;
  accentColor: string;
  bullColor: string;
  bearColor: string;
  warnColor: string;
  hudBg: string;
  hudText: string;
  hudMuted: string;
}

export const THEME_COLORS_STORAGE_KEY = 'brigg_terminal_theme_colors_v1';
export const APPEARANCE_STORAGE_KEY = 'brigg_appearance_settings_v1';

export const DEFAULT_TERMINAL_COLORS: TerminalThemeColors = {
  bgCanvas: '#07080C',
  bgSurface: '#0C0E14',
  borderColor: '#1E2330',
  accentColor: '#7C5CFF',
  bullColor: '#00E599',
  bearColor: '#FF4D6A',
};

export const DEFAULT_APPEARANCE_SETTINGS: AppearanceSettings = {
  theme: 'dark',
  accent: 'violet',
  fontScale: 1.0,
  patternEnabled: false,
  patternOpacity: 0.035,
};

export const THEME_MODE_METAS: ThemeModeMeta[] = [
  {
    id: 'light',
    label: 'Crisp Light',
    shortLabel: 'Light',
    description: 'High-clarity pure white & cool slate desk mode',
    isDark: false,
    bgApp: '#F8FAFC',
    bgPanel: '#FFFFFF',
    bgCard: '#F1F5F9',
    bgElevated: '#E2E8F0',
    textPrimary: '#0F172A',
    textMuted: '#475569',
    borderSubtle: '#CBD5E1',
    bull: '#059669',
    bear: '#E11D48',
    warn: '#D97706',
    gridLine: 'rgba(15, 23, 42, 0.06)',
  },
  {
    id: 'tg-day',
    label: 'Telegram Day',
    shortLabel: 'TG Day',
    description: 'Clean airy Telegram-inspired daylight canvas',
    isDark: false,
    bgApp: '#EEF2F7',
    bgPanel: '#FFFFFF',
    bgCard: '#F5F7FA',
    bgElevated: '#E4EAF2',
    textPrimary: '#111827',
    textMuted: '#4B5563',
    borderSubtle: '#D1D9E6',
    bull: '#059669',
    bear: '#DC2626',
    warn: '#B45309',
    gridLine: 'rgba(17, 24, 39, 0.06)',
  },
  {
    id: 'tg-night',
    label: 'Telegram Night',
    shortLabel: 'TG Night',
    description: 'Soft navy-slate Telegram night reading palette',
    isDark: true,
    bgApp: '#0E1621',
    bgPanel: '#17212B',
    bgCard: '#1E2C3A',
    bgElevated: '#243447',
    textPrimary: '#E8EFF7',
    textMuted: '#8EA2B8',
    borderSubtle: '#26384B',
    bull: '#00E599',
    bear: '#FF5C77',
    warn: '#FBBF24',
    gridLine: 'rgba(232, 239, 247, 0.05)',
  },
  {
    id: 'dark',
    label: 'Padre Obsidian',
    shortLabel: 'Dark',
    description: 'Original Brigg.AI obsidian trading terminal',
    isDark: true,
    bgApp: '#07080C',
    bgPanel: '#0C0E14',
    bgCard: '#12151E',
    bgElevated: '#171B26',
    textPrimary: '#F1F5F9',
    textMuted: '#94A3B8',
    borderSubtle: '#1E2330',
    bull: '#00E599',
    bear: '#FF4D6A',
    warn: '#F59E0B',
    gridLine: 'rgba(255, 255, 255, 0.035)',
  },
  {
    id: 'amoled',
    label: 'AMOLED Black',
    shortLabel: 'AMOLED',
    description: 'True #000000 OLED canvas with crisp hairline contrast',
    isDark: true,
    bgApp: '#000000',
    bgPanel: '#050507',
    bgCard: '#0B0C10',
    bgElevated: '#12141C',
    textPrimary: '#F8FAFC',
    textMuted: '#94A3B8',
    borderSubtle: '#1A1D26',
    bull: '#00E599',
    bear: '#FF4D6A',
    warn: '#F59E0B',
    gridLine: 'rgba(255, 255, 255, 0.04)',
  },
];

export const ACCENT_SWATCH_METAS: AccentSwatchMeta[] = [
  {
    id: 'violet',
    label: 'Brigg Violet',
    hex: '#7C5CFF',
    softHex: 'rgba(124, 92, 255, 0.18)',
    textDarkTheme: '#C4B5FD',
    textLightTheme: '#5B21B6',
    gradient: 'linear-gradient(135deg, #7C5CFF 0%, #9D7BFF 100%)',
  },
  {
    id: 'emerald',
    label: 'Quant Emerald',
    hex: '#10B981',
    softHex: 'rgba(16, 185, 129, 0.18)',
    textDarkTheme: '#6EE7B7',
    textLightTheme: '#047857',
    gradient: 'linear-gradient(135deg, #059669 0%, #10B981 100%)',
  },
  {
    id: 'ocean',
    label: 'Telegram Ocean',
    hex: '#0EA5E9',
    softHex: 'rgba(14, 165, 233, 0.18)',
    textDarkTheme: '#7DD3FC',
    textLightTheme: '#0369A1',
    gradient: 'linear-gradient(135deg, #2563EB 0%, #0EA5E9 100%)',
  },
];

export const APP_THEME_PRESETS: AppThemePreset[] = [
  {
    id: 'PADRE_OBSIDIAN',
    name: 'Padre Obsidian (Default)',
    description: 'Original dark obsidian terminal palette',
    colors: { ...DEFAULT_TERMINAL_COLORS },
  },
  {
    id: 'EMERALD_TRENCH',
    name: 'Emerald Trench',
    description: 'Deep forest obsidian with matrix green accent',
    colors: {
      bgCanvas: '#050B0A',
      bgSurface: '#0A1412',
      borderColor: '#18302B',
      accentColor: '#10B981',
      bullColor: '#00F5A0',
      bearColor: '#FF5C77',
    },
  },
  {
    id: 'MIDNIGHT_COBALT',
    name: 'Midnight Cobalt',
    description: 'Navy slate panels with electric cyan highlight',
    colors: {
      bgCanvas: '#060913',
      bgSurface: '#0B1120',
      borderColor: '#1E293B',
      accentColor: '#38BDF8',
      bullColor: '#22C55E',
      bearColor: '#F43F5E',
    },
  },
  {
    id: 'CARBON_TERMINAL',
    name: 'Carbon Terminal',
    description: 'Neutral matte carbon with violet pulse',
    colors: {
      bgCanvas: '#09090B',
      bgSurface: '#111115',
      borderColor: '#27272A',
      accentColor: '#A855F7',
      bullColor: '#34D399',
      bearColor: '#FB7185',
    },
  },
  {
    id: 'SOLAR_AMBER',
    name: 'Solar Amber',
    description: 'Warm tungsten dark shell with gold highlights',
    colors: {
      bgCanvas: '#0C0906',
      bgSurface: '#14100B',
      borderColor: '#2E2419',
      accentColor: '#F59E0B',
      bullColor: '#10B981',
      bearColor: '#EF4444',
    },
  },
  {
    id: 'CRIMSON_QUANT',
    name: 'Crimson Quant',
    description: 'High-contrast magenta & quant emerald',
    colors: {
      bgCanvas: '#0B0609',
      bgSurface: '#140B10',
      borderColor: '#2F1B25',
      accentColor: '#EC4899',
      bullColor: '#00E599',
      bearColor: '#FF3B5C',
    },
  },
];

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function validHex(value: unknown, fallback: string): string {
  if (typeof value === 'string' && HEX_COLOR_RE.test(value.trim())) {
    return value.trim().toUpperCase();
  }
  return fallback;
}

export function getThemeModeMeta(mode: ThemeMode): ThemeModeMeta {
  return THEME_MODE_METAS.find((m) => m.id === mode) ?? THEME_MODE_METAS[3];
}

export function getAccentSwatchMeta(accent: AccentSwatch): AccentSwatchMeta {
  return ACCENT_SWATCH_METAS.find((a) => a.id === accent) ?? ACCENT_SWATCH_METAS[0];
}

export function sanitizeAppearanceSettings(raw: unknown): AppearanceSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_APPEARANCE_SETTINGS };
  }
  const obj = raw as Partial<AppearanceSettings>;
  const validThemes: ThemeMode[] = ['light', 'tg-day', 'tg-night', 'dark', 'amoled'];
  const validAccents: AccentSwatch[] = ['violet', 'emerald', 'ocean'];

  const theme: ThemeMode = validThemes.includes(obj.theme as ThemeMode)
    ? (obj.theme as ThemeMode)
    : DEFAULT_APPEARANCE_SETTINGS.theme;
  const accent: AccentSwatch = validAccents.includes(obj.accent as AccentSwatch)
    ? (obj.accent as AccentSwatch)
    : DEFAULT_APPEARANCE_SETTINGS.accent;

  const rawScale = Number(obj.fontScale);
  const fontScale = Number.isFinite(rawScale)
    ? Math.max(0.85, Math.min(1.2, Math.round(rawScale * 100) / 100))
    : DEFAULT_APPEARANCE_SETTINGS.fontScale;

  const patternEnabled =
    typeof obj.patternEnabled === 'boolean'
      ? obj.patternEnabled
      : DEFAULT_APPEARANCE_SETTINGS.patternEnabled;

  const rawOpacity = Number(obj.patternOpacity);
  const patternOpacity = Number.isFinite(rawOpacity)
    ? Math.max(0, Math.min(0.06, Math.round(rawOpacity * 1000) / 1000))
    : DEFAULT_APPEARANCE_SETTINGS.patternOpacity;

  return {
    theme,
    accent,
    fontScale,
    patternEnabled,
    patternOpacity,
  };
}

export function loadAppearanceSettings(): AppearanceSettings {
  try {
    const raw = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_APPEARANCE_SETTINGS };
    return sanitizeAppearanceSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_APPEARANCE_SETTINGS };
  }
}

export function saveAppearanceSettings(next: AppearanceSettings): void {
  try {
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(sanitizeAppearanceSettings(next)));
  } catch {
    // ignore storage quota errors
  }
}

export function resetAppearanceSettings(): AppearanceSettings {
  try {
    window.localStorage.removeItem(APPEARANCE_STORAGE_KEY);
  } catch {
    // ignore
  }
  return { ...DEFAULT_APPEARANCE_SETTINGS };
}

export function sanitizeThemeColors(raw: unknown): TerminalThemeColors {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_TERMINAL_COLORS };
  }
  const obj = raw as Partial<TerminalThemeColors>;
  return {
    bgCanvas: validHex(obj.bgCanvas, DEFAULT_TERMINAL_COLORS.bgCanvas),
    bgSurface: validHex(obj.bgSurface, DEFAULT_TERMINAL_COLORS.bgSurface),
    borderColor: validHex(obj.borderColor, DEFAULT_TERMINAL_COLORS.borderColor),
    accentColor: validHex(obj.accentColor, DEFAULT_TERMINAL_COLORS.accentColor),
    bullColor: validHex(obj.bullColor, DEFAULT_TERMINAL_COLORS.bullColor),
    bearColor: validHex(obj.bearColor, DEFAULT_TERMINAL_COLORS.bearColor),
  };
}

export function colorsEqual(a: TerminalThemeColors, b: TerminalThemeColors): boolean {
  return (
    a.bgCanvas.toUpperCase() === b.bgCanvas.toUpperCase() &&
    a.bgSurface.toUpperCase() === b.bgSurface.toUpperCase() &&
    a.borderColor.toUpperCase() === b.borderColor.toUpperCase() &&
    a.accentColor.toUpperCase() === b.accentColor.toUpperCase() &&
    a.bullColor.toUpperCase() === b.bullColor.toUpperCase() &&
    a.bearColor.toUpperCase() === b.bearColor.toUpperCase()
  );
}

export function isDefaultThemeColors(colors: TerminalThemeColors): boolean {
  return colorsEqual(colors, DEFAULT_TERMINAL_COLORS);
}

export function findMatchingThemePresetId(colors: TerminalThemeColors): string | null {
  const match = APP_THEME_PRESETS.find((preset) => colorsEqual(colors, preset.colors));
  return match ? match.id : null;
}

export function loadSavedThemeColors(): TerminalThemeColors {
  try {
    const raw = window.localStorage.getItem(THEME_COLORS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_TERMINAL_COLORS };
    return sanitizeThemeColors(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_TERMINAL_COLORS };
  }
}

export function saveThemeColors(colors: TerminalThemeColors): void {
  try {
    window.localStorage.setItem(THEME_COLORS_STORAGE_KEY, JSON.stringify(colors));
  } catch {
    // ignore storage quota errors
  }
}

export function resetDefaultThemeColors(): TerminalThemeColors {
  try {
    window.localStorage.removeItem(THEME_COLORS_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_TERMINAL_COLORS };
}

export function getChartPaletteForTheme(
  appearance: AppearanceSettings,
  customColors?: TerminalThemeColors
): ChartThemePalette {
  const meta = getThemeModeMeta(appearance.theme);
  const accentMeta = getAccentSwatchMeta(appearance.accent);
  const useCustom = Boolean(customColors && !isDefaultThemeColors(customColors) && meta.isDark);

  const bg = useCustom && customColors ? customColors.bgCanvas : meta.bgApp;
  const panelBg = useCustom && customColors ? customColors.bgSurface : meta.bgPanel;
  const borderColor = useCustom && customColors ? customColors.borderColor : meta.borderSubtle;
  const accentColor = useCustom && customColors ? customColors.accentColor : accentMeta.hex;
  const bullColor = useCustom && customColors ? customColors.bullColor : meta.bull;
  const bearColor = useCustom && customColors ? customColors.bearColor : meta.bear;

  return {
    isDark: meta.isDark,
    background: meta.isDark ? (appearance.theme === 'dark' && !useCustom ? '#08090D' : bg) : meta.bgPanel,
    panelBg,
    textColor: meta.isDark ? '#8B93A7' : '#475569',
    gridColor: meta.gridLine,
    borderColor,
    crosshairBg: meta.isDark ? borderColor : '#1E293B',
    accentColor,
    bullColor,
    bearColor,
    warnColor: meta.warn,
    hudBg: meta.isDark ? 'rgba(8, 9, 13, 0.86)' : 'rgba(255, 255, 255, 0.92)',
    hudText: meta.textPrimary,
    hudMuted: meta.textMuted,
  };
}

export function applyThemeCssVars(
  colors: TerminalThemeColors,
  appearance: AppearanceSettings = DEFAULT_APPEARANCE_SETTINGS
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const safeApp = sanitizeAppearanceSettings(appearance);
  const modeMeta = getThemeModeMeta(safeApp.theme);
  const accentMeta = getAccentSwatchMeta(safeApp.accent);
  const customActive = !isDefaultThemeColors(colors) && modeMeta.isDark;

  const bgApp = customActive ? colors.bgCanvas : modeMeta.bgApp;
  const bgPanel = customActive ? colors.bgSurface : modeMeta.bgPanel;
  const bgCard = customActive ? colors.bgSurface : modeMeta.bgCard;
  const bgElevated = customActive ? '#171B26' : modeMeta.bgElevated;
  const borderSubtle = customActive ? colors.borderColor : modeMeta.borderSubtle;
  const accent = customActive ? colors.accentColor : accentMeta.hex;
  const bull = customActive ? colors.bullColor : modeMeta.bull;
  const bear = customActive ? colors.bearColor : modeMeta.bear;
  const effectivePatternOpacity = safeApp.patternEnabled ? safeApp.patternOpacity : 0;

  root.dataset.theme = safeApp.theme;
  root.dataset.accent = safeApp.accent;
  root.classList.toggle('dark', modeMeta.isDark);
  root.style.colorScheme = modeMeta.isDark ? 'dark' : 'light';
  root.style.fontSize = `${Math.round(16 * safeApp.fontScale)}px`;

  // Semantic CSS Custom Properties (Telegram + Padre unified theme contract)
  root.style.setProperty('--bg-app', bgApp);
  root.style.setProperty('--bg-panel', bgPanel);
  root.style.setProperty('--bg-card', bgCard);
  root.style.setProperty('--bg-elevated', bgElevated);
  root.style.setProperty('--text-primary', modeMeta.textPrimary);
  root.style.setProperty('--text-muted', modeMeta.textMuted);
  root.style.setProperty('--border-subtle', borderSubtle);
  root.style.setProperty('--accent', accent);
  root.style.setProperty('--accent-soft', accentMeta.softHex);
  root.style.setProperty('--accent-text', modeMeta.isDark ? accentMeta.textDarkTheme : accentMeta.textLightTheme);
  root.style.setProperty('--bull', bull);
  root.style.setProperty('--bear', bear);
  root.style.setProperty('--warn', modeMeta.warn);
  root.style.setProperty('--pattern-opacity', String(effectivePatternOpacity));
  root.style.setProperty('--font-scale', String(safeApp.fontScale));

  // Backwards-compatible --brigg-* vars
  root.style.setProperty('--brigg-bg', bgApp);
  root.style.setProperty('--brigg-surface', bgPanel);
  root.style.setProperty('--brigg-border', borderSubtle);
  root.style.setProperty('--brigg-accent', accent);
  root.style.setProperty('--brigg-bull', bull);
  root.style.setProperty('--brigg-bear', bear);

  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.setAttribute('content', bgPanel);
  }

  if (!customActive) {
    delete root.dataset.briggCustomTheme;
  } else {
    root.dataset.briggCustomTheme = 'true';
  }
}
