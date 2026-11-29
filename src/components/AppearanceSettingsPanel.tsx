import React, { useState } from 'react';
import { Check, Radio, RotateCcw, Sliders, Sparkles } from 'lucide-react';
import {
  ACCENT_SWATCH_METAS,
  APP_THEME_PRESETS,
  DEFAULT_TERMINAL_COLORS,
  findMatchingThemePresetId,
  getAccentSwatchMeta,
  getThemeModeMeta,
  THEME_MODE_METAS,
  type AppearanceSettings,
  type TerminalThemeColors,
} from '../shared/themeConfig';

interface AppearanceSettingsPanelProps {
  appearance: AppearanceSettings;
  onChangeAppearance: (next: AppearanceSettings) => void;
  onResetAppearance: () => void;
  themeColors: TerminalThemeColors;
  onChangeThemeColors: (next: TerminalThemeColors) => void;
  onResetDefaultColors: () => void;
}

const COLOR_FIELDS: Array<{ key: keyof TerminalThemeColors; label: string; hint: string }> = [
  { key: 'bgCanvas', label: 'Canvas Background', hint: 'Main terminal backdrop' },
  { key: 'bgSurface', label: 'Panel Surface', hint: 'Cards, sidebars & headers' },
  { key: 'borderColor', label: 'Grid & Borders', hint: 'Dividers & pane borders' },
  { key: 'accentColor', label: 'Primary Accent', hint: 'Active tabs & highlights' },
  { key: 'bullColor', label: 'Pump / Bullish', hint: 'Buy pressure & positive delta' },
  { key: 'bearColor', label: 'Dump / Bearish', hint: 'Sell pressure & risk alerts' },
];

export const AppearanceSettingsPanel: React.FC<AppearanceSettingsPanelProps> = ({
  appearance,
  onChangeAppearance,
  onResetAppearance,
  themeColors,
  onChangeThemeColors,
  onResetDefaultColors,
}) => {
  const [previewMode, setPreviewMode] = useState<'BUY' | 'SELL'>('BUY');
  const [showCustomPalette, setShowCustomPalette] = useState(false);

  const modeMeta = getThemeModeMeta(appearance.theme);
  const accentMeta = getAccentSwatchMeta(appearance.accent);
  const activePresetId = findMatchingThemePresetId(themeColors);
  const isBuy = previewMode === 'BUY';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display font-semibold text-slate-100">
            Appearance &amp; Theme System
          </h3>
          <p className="text-[11px] text-slate-400">
            Telegram-inspired Daylight, Soft Night, Obsidian &amp; AMOLED modes with live typography scaling
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            onResetAppearance();
            onResetDefaultColors();
          }}
          className="px-3 py-1.5 rounded-sm border border-[#7C5CFF]/50 bg-[#7C5CFF]/15 hover:bg-[#7C5CFF]/25 text-[11px] font-mono font-semibold text-[#C4B5FD] inline-flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
          Reset Default Colors
        </button>
      </div>

      {/* Live Signal Preview (Telegram Appearance-Style Real-Time Preview) */}
      <div
        className="rounded-sm border p-3.5 bg-subtle-pattern overflow-hidden transition-colors"
        style={{
          backgroundColor: modeMeta.bgApp,
          borderColor: modeMeta.borderSubtle,
          color: modeMeta.textPrimary,
        }}
      >
        <div className="relative z-10 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider" style={{ color: modeMeta.textMuted }}>
              Live Signal Preview · {modeMeta.label} · {Math.round(appearance.fontScale * 100)}% scale
            </span>
            <div className="flex items-center gap-1 font-mono text-[10px]">
              <button
                type="button"
                onClick={() => setPreviewMode('BUY')}
                className="px-2 py-0.5 rounded-sm border transition-colors"
                style={{
                  borderColor: isBuy ? modeMeta.bull : modeMeta.borderSubtle,
                  backgroundColor: isBuy ? `${modeMeta.bull}22` : modeMeta.bgPanel,
                  color: isBuy ? modeMeta.bull : modeMeta.textMuted,
                }}
              >
                BUY Preview
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('SELL')}
                className="px-2 py-0.5 rounded-sm border transition-colors"
                style={{
                  borderColor: !isBuy ? modeMeta.bear : modeMeta.borderSubtle,
                  backgroundColor: !isBuy ? `${modeMeta.bear}22` : modeMeta.bgPanel,
                  color: !isBuy ? modeMeta.bear : modeMeta.textMuted,
                }}
              >
                SELL Preview
              </button>
            </div>
          </div>

          <div
            className="p-3 rounded-sm border space-y-2"
            style={{
              backgroundColor: modeMeta.bgPanel,
              borderColor: modeMeta.borderSubtle,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-7 h-7 rounded-sm border text-[10px] font-mono font-bold flex items-center justify-center shrink-0"
                  style={{
                    borderColor: accentMeta.hex,
                    backgroundColor: accentMeta.softHex,
                    color: modeMeta.isDark ? accentMeta.textDarkTheme : accentMeta.textLightTheme,
                  }}
                >
                  BON
                </span>
                <div className="min-w-0">
                  <div className="font-display font-bold text-xs truncate">BONK / SOL · 15M</div>
                  <div className="text-[10px] font-mono tabular-nums" style={{ color: modeMeta.textMuted }}>
                    MC $1.42B · Liq $18.4M · 1H {isBuy ? '+6.4%' : '-8.2%'}
                  </div>
                </div>
              </div>

              <div className="text-right font-mono tabular-nums shrink-0">
                <div
                  className="inline-flex items-center gap-1 text-xs font-bold"
                  style={{ color: isBuy ? modeMeta.bull : modeMeta.bear }}
                >
                  <Radio className="w-3 h-3" />
                  <span>{isBuy ? 'BUY 78%' : 'SELL 81%'}</span>
                </div>
                <div className="text-[10px]" style={{ color: modeMeta.textMuted }}>
                  {isBuy ? 'Opp 82 · Risk 24' : 'Dump Risk 84%'}
                </div>
              </div>
            </div>

            <div
              className="grid grid-cols-3 gap-2 pt-2 border-t text-[10px] font-mono tabular-nums"
              style={{ borderColor: modeMeta.borderSubtle }}
            >
              <div>
                <div style={{ color: modeMeta.textMuted }}>Entry</div>
                <div className="font-semibold">$0.0000241</div>
              </div>
              <div>
                <div style={{ color: modeMeta.textMuted }}>Stop</div>
                <div className="font-semibold" style={{ color: modeMeta.bear }}>
                  $0.0000226
                </div>
              </div>
              <div>
                <div style={{ color: modeMeta.textMuted }}>Target</div>
                <div className="font-semibold" style={{ color: modeMeta.bull }}>
                  $0.0000278
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Theme Mode Swatches (Light / TG Day / TG Night / Dark / AMOLED) */}
      <div className="p-3 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-2.5">
        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
          Color Mode
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {THEME_MODE_METAS.map((mode) => {
            const active = appearance.theme === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onChangeAppearance({ ...appearance, theme: mode.id })}
                className={`p-2 rounded-sm border text-left transition-colors ${
                  active
                    ? 'border-[#7C5CFF] ring-1 ring-[#7C5CFF]/50 bg-[#12151E]'
                    : 'border-[#1E2330] bg-[#0C0E14] hover:border-[#282F42]'
                }`}
              >
                <div
                  className="h-9 rounded-sm border p-1.5 flex flex-col justify-between mb-1.5"
                  style={{
                    backgroundColor: mode.bgApp,
                    borderColor: mode.borderSubtle,
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="w-6 h-1.5 rounded-full" style={{ backgroundColor: mode.textPrimary }} />
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: mode.bull }} />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="flex-1 h-2 rounded-sm" style={{ backgroundColor: mode.bgPanel }} />
                    <span className="w-3 h-2 rounded-sm" style={{ backgroundColor: mode.bear }} />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="font-display text-[11px] font-semibold text-slate-100 truncate">
                    {mode.shortLabel}
                  </span>
                  {active && <Check className="w-3 h-3 text-[#00E599] shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Accent Swatches & Font Scale Slider */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-2.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
            Accent Swatch
          </div>
          <div className="grid grid-cols-3 gap-2">
            {ACCENT_SWATCH_METAS.map((sw) => {
              const active = appearance.accent === sw.id;
              return (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() => onChangeAppearance({ ...appearance, accent: sw.id })}
                  className={`p-2 rounded-sm border text-left transition-colors ${
                    active
                      ? 'border-[#7C5CFF] bg-[#12151E]'
                      : 'border-[#1E2330] bg-[#0C0E14] hover:border-[#282F42]'
                  }`}
                >
                  <div
                    className="h-4 w-full rounded-sm mb-1.5"
                    style={{ background: sw.gradient }}
                  />
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-medium text-slate-100 truncate">{sw.label.split(' ')[1]}</span>
                    {active && <Check className="w-3 h-3 text-[#00E599] shrink-0" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Font Scale Slider */}
        <div className="p-3 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              UI Font Scale
            </span>
            <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
              <span className="text-[#C4B5FD] font-semibold">
                {Math.round(appearance.fontScale * 100)}%
              </span>
              {appearance.fontScale !== 1 && (
                <button
                  type="button"
                  onClick={() => onChangeAppearance({ ...appearance, fontScale: 1.0 })}
                  className="text-[10px] text-slate-400 hover:text-slate-200 underline"
                >
                  100%
                </button>
              )}
            </div>
          </div>
          <input
            type="range"
            min={0.85}
            max={1.2}
            step={0.05}
            value={appearance.fontScale}
            onChange={(e) =>
              onChangeAppearance({ ...appearance, fontScale: Number(e.target.value) })
            }
            aria-label="UI Font Scale"
            className="w-full accent-[#7C5CFF] cursor-pointer"
          />
          <div className="flex justify-between text-[10px] font-mono text-slate-500 tabular-nums">
            <span>85% Compact</span>
            <span>100% Default</span>
            <span>120% Large</span>
          </div>
        </div>
      </div>

      {/* Subtle Background Pattern Toggle & Opacity (<= 0.06, excluded from chart canvas) */}
      <div className="p-3 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="font-display font-semibold text-slate-100 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#9D7BFF]" />
              <span>Subtle Background Pattern</span>
            </div>
            <p className="text-[10px] text-slate-400">
              Telegram-style lattice over workspace chrome (max 6% opacity; kept off over price chart)
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onChangeAppearance({ ...appearance, patternEnabled: !appearance.patternEnabled })
            }
            className={`px-3 py-1 rounded-sm border font-mono text-[11px] font-semibold shrink-0 transition-colors ${
              appearance.patternEnabled
                ? 'border-[#00E599]/60 bg-[#00E599]/15 text-[#00E599]'
                : 'border-[#1E2330] bg-[#12151E] text-slate-400'
            }`}
          >
            {appearance.patternEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[10px] font-mono text-slate-400 w-24 shrink-0 tabular-nums">
            Opacity {Math.round(appearance.patternOpacity * 1000) / 10}%
          </span>
          <input
            type="range"
            min={0.01}
            max={0.06}
            step={0.005}
            disabled={!appearance.patternEnabled}
            value={appearance.patternOpacity}
            onChange={(e) =>
              onChangeAppearance({ ...appearance, patternOpacity: Number(e.target.value) })
            }
            aria-label="Subtle pattern opacity"
            className="flex-1 accent-[#7C5CFF] cursor-pointer disabled:opacity-40"
          />
        </div>
      </div>

      {/* Optional Dark Terminal Color Presets & Hex Fine-Tuning */}
      <div className="p-3 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-2.5">
        <button
          type="button"
          onClick={() => setShowCustomPalette((v) => !v)}
          className="w-full flex items-center justify-between text-left"
        >
          <span className="inline-flex items-center gap-1.5 font-display font-semibold text-slate-100">
            <Sliders className="w-3.5 h-3.5 text-[#9D7BFF]" />
            Dark Terminal Custom Presets &amp; Hex Overrides
          </span>
          <span className="text-[10px] font-mono text-[#C4B5FD]">
            {showCustomPalette ? 'Hide' : activePresetId ? 'Preset / Custom' : 'Customize'}
          </span>
        </button>

        {showCustomPalette && (
          <div className="space-y-3 pt-2 border-t border-[#1E2330]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {APP_THEME_PRESETS.map((preset) => {
                const active = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onChangeAppearance({ ...appearance, theme: 'dark' });
                      onChangeThemeColors({ ...preset.colors });
                    }}
                    className={`p-2 rounded-sm border text-left transition-colors ${
                      active
                        ? 'border-[#7C5CFF] bg-[#7C5CFF]/15'
                        : 'border-[#1E2330] bg-[#0C0E14] hover:border-[#282F42]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-semibold text-slate-100 truncate">
                        {preset.name}
                      </span>
                      {active && <Check className="w-3.5 h-3.5 text-[#00E599] shrink-0" />}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      {[
                        preset.colors.bgCanvas,
                        preset.colors.bgSurface,
                        preset.colors.borderColor,
                        preset.colors.accentColor,
                        preset.colors.bullColor,
                        preset.colors.bearColor,
                      ].map((hex, i) => (
                        <span
                          key={i}
                          className="w-4 h-3 rounded-sm border border-white/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {COLOR_FIELDS.map((field) => {
                const currentVal = themeColors[field.key];
                const defaultVal = DEFAULT_TERMINAL_COLORS[field.key];
                return (
                  <div
                    key={field.key}
                    className="p-2.5 rounded-sm border border-[#1E2330] bg-[#0C0E14] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-slate-100 truncate">{field.label}</div>
                      <div className="text-[10px] font-mono text-slate-500">
                        {currentVal} (Def {defaultVal})
                      </div>
                    </div>
                    <input
                      type="color"
                      value={currentVal}
                      onChange={(e) => {
                        onChangeAppearance({ ...appearance, theme: 'dark' });
                        onChangeThemeColors({
                          ...themeColors,
                          [field.key]: e.target.value.toUpperCase(),
                        });
                      }}
                      aria-label={field.label}
                      className="w-8 h-8 rounded-sm border border-[#1E2330] bg-transparent cursor-pointer shrink-0"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
