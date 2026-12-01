import React, { useMemo, useState } from 'react';
import { AlertTriangle, Eye, PanelLeftClose, RefreshCw } from 'lucide-react';
import type {
  BriggFilterPreset,
  BriggMode,
  DiscoveryViewFilter,
  MarketRegimeState,
  RemovedScannerTokenNotice,
  ScannerFunnelStats,
  ScannerTokenSummary,
} from '../shared/types';

export type TrenchesStageFilter = 'ALL' | 'NEW' | 'ALMOST_BONDED' | 'MIGRATED';

interface TokenScannerProps {
  mode: BriggMode;
  tokens: ScannerTokenSummary[];
  selectedAddress: string;
  onSelectToken: (address: string) => void;
  preset: BriggFilterPreset['id'];
  onPresetChange: (p: BriggFilterPreset['id']) => void;
  sortBy: string;
  onSortChange: (s: string) => void;
  discoveryView: DiscoveryViewFilter;
  onDiscoveryViewChange: (v: DiscoveryViewFilter) => void;
  loading: boolean;
  onRefresh: () => void;
  autoRefreshSec: 0 | 15 | 30 | 60;
  onAutoRefreshChange: (sec: 0 | 15 | 30 | 60) => void;
  countdownSec: number;
  newAddresses?: Set<string>;
  removedTokens?: RemovedScannerTokenNotice[];
  regime?: MarketRegimeState;
  funnel?: ScannerFunnelStats;
  widthPx?: number;
  onCollapse?: () => void;
}

const STAGE_TABS: Array<{ id: TrenchesStageFilter; label: string; presetId: BriggFilterPreset['id'] }> = [
  { id: 'ALL', label: 'All', presetId: 'GENERAL' },
  { id: 'NEW', label: 'New', presetId: 'GENERAL' },
  { id: 'ALMOST_BONDED', label: 'Almost Bonded', presetId: 'SOON_PAIR' },
  { id: 'MIGRATED', label: 'Migrated', presetId: 'MIGRATED_PAIR' },
];

const QUICK_FILTER_CHIPS: Array<{ id: BriggFilterPreset['id']; label: string }> = [
  { id: 'GENERAL', label: 'All Flow' },
  { id: 'SCALPING_15M', label: '15M Scalp' },
  { id: 'DEXSCREENER_MEME', label: 'Meme' },
  { id: 'AXIOM_STYLE', label: 'Axiom' },
];

const AVATAR_PALETTE = [
  'bg-[#7C5CFF]/25 text-[#C4B5FD] border-[#7C5CFF]/40',
  'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  'bg-amber-500/20 text-amber-300 border-amber-500/40',
  'bg-rose-500/20 text-rose-300 border-rose-500/40',
];

function avatarClassForSymbol(symbol: string): string {
  let hash = 0;
  for (let i = 0; i < symbol.length; i++) hash = (hash * 31 + symbol.charCodeAt(i)) | 0;
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}

function formatCompactUsd(val: number): string {
  if (val >= 1_000_000_000) return `$${(val / 1_000_000_000).toFixed(2)}B`;
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(1)}K`;
  return `$${val.toFixed(0)}`;
}

function formatAge(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.round(minutes / 60)}h`;
  return `${Math.round(minutes / 1440)}d`;
}

export const TokenScanner: React.FC<TokenScannerProps> = ({
  mode,
  tokens,
  selectedAddress,
  onSelectToken,
  preset,
  onPresetChange,
  sortBy,
  onSortChange,
  discoveryView,
  onDiscoveryViewChange,
  loading,
  onRefresh,
  autoRefreshSec,
  onAutoRefreshChange,
  countdownSec,
  newAddresses,
  removedTokens = [],
  regime,
  funnel,
  widthPx,
  onCollapse,
}) => {
  const [stageFilter, setStageFilter] = useState<TrenchesStageFilter>('ALL');

  const handleSelectStage = (stage: TrenchesStageFilter, linkedPreset: BriggFilterPreset['id']) => {
    setStageFilter(stage);
    if (preset !== linkedPreset) {
      onPresetChange(linkedPreset);
    }
  };

  const visibleTokens = useMemo(() => {
    if (stageFilter === 'ALL') return tokens;
    const matched = tokens.filter((t) => {
      const stage =
        t.lifecycle_stage ??
        (t.migration_status === 'MIGRATED'
          ? 'MIGRATED'
          : t.age_minutes <= 60
          ? 'NEW'
          : 'ALMOST_BONDED');
      return stage === stageFilter;
    });
    return matched;
  }, [tokens, stageFilter]);

  return (
    <aside
      data-tutorial-target="scanner-panel"
      style={widthPx ? ({ '--panel-w': `${widthPx}px` } as React.CSSProperties) : undefined}
      className="w-full lg:w-[var(--panel-w,310px)] border-r border-[#1E2330] bg-[#0C0E14] flex flex-col shrink-0 lg:h-full max-h-[340px] lg:max-h-none overflow-hidden"
    >
      {/* Padre-Style Trenches Header */}
      <div className="p-2.5 border-b border-[#1E2330] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-xs font-bold uppercase tracking-wider text-slate-200">
              Trenches · {mode === 'SHITCOIN' ? 'Shitcoins ≤3d' : 'Memecoins >1mo'}
            </h2>
            <p
              data-tutorial-target="scanner-funnel"
              className="text-[11px] text-slate-400 font-mono tabular-nums truncate"
            >
              {funnel
                ? `${funnel.discovered_count} disc → ${funnel.quality_candidates_count} qual → ${visibleTokens.length} shown${
                    funnel.excluded_or_dump_count ? ` (${funnel.excluded_or_dump_count} filtered)` : ''
                  }`
                : `${visibleTokens.length} pairs · ML Cohort · ${regime ? regime.regime : 'Solana'}`}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
              className="bg-[#07080C] border border-[#1E2330] rounded-sm px-1.5 py-1 text-[11px] font-mono text-slate-300 focus:outline-none focus:border-[#7C5CFF]"
              aria-label="Sort scanner tokens"
            >
              <option value="opportunity">Opp Score</option>
              <option value="risk">Low Risk</option>
              <option value="confidence">Confidence</option>
              <option value="volume">24H Vol</option>
              <option value="liquidity">Liquidity</option>
              <option value="social">Social</option>
              <option value="holder_growth">Holders</option>
              <option value="age">Youngest</option>
            </select>

            {onCollapse && (
              <button
                type="button"
                onClick={onCollapse}
                className="p-1.5 rounded-sm border border-[#1E2330] bg-[#07080C] hover:bg-[#171B26] text-slate-400 hover:text-slate-200 transition-colors"
                title="Collapse scanner panel"
                aria-label="Collapse scanner panel"
              >
                <PanelLeftClose className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Auto-Refresh & Manual New-Token Reload Row */}
        <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono tabular-nums">
          <div className="flex items-center gap-1 text-slate-400">
            <span>Auto:</span>
            <select
              value={autoRefreshSec}
              onChange={(e) => onAutoRefreshChange(Number(e.target.value) as 0 | 15 | 30 | 60)}
              className="bg-[#07080C] border border-[#1E2330] rounded-sm px-1.5 py-0.5 text-[10px] font-mono text-slate-200 focus:outline-none focus:border-[#7C5CFF]"
              aria-label="Scanner auto-refresh interval"
            >
              <option value={0}>Off</option>
              <option value={15}>15s</option>
              <option value={30}>30s</option>
              <option value={60}>60s</option>
            </select>
            {autoRefreshSec > 0 && (
              <span className="text-[#C4B5FD] ml-0.5" title="Seconds until next automatic reload">
                {countdownSec}s
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="px-2 py-0.5 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#7C5CFF]/60 text-slate-200 inline-flex items-center gap-1 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            title="Manually reload new & trending Solana pairs"
          >
            <RefreshCw className={`w-3 h-3 text-[#00E599] ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Reloading' : 'Reload New'}</span>
          </button>
        </div>

        {/* Stage A Discovery View Switcher (Opportunities vs Watch vs High Risk / Dump) */}
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { id: 'PRIMARY', label: 'Opportunities' },
              { id: 'WATCH', label: 'Watch' },
              { id: 'HIGH_RISK_DUMP', label: 'Dump / Risk' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onDiscoveryViewChange(tab.id)}
              className={`px-1.5 py-1 text-[10px] font-mono rounded-sm border transition-colors whitespace-nowrap truncate ${
                discoveryView === tab.id
                  ? tab.id === 'HIGH_RISK_DUMP'
                    ? 'bg-[#FF4D6A]/15 text-[#FF8599] border-[#FF4D6A]/50 font-semibold'
                    : 'bg-[#00E599]/15 text-[#00E599] border-[#00E599]/50 font-semibold'
                  : 'bg-[#07080C] text-slate-400 border-[#1E2330] hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Trenches Lifecycle Stages: All | New | Almost Bonded | Migrated */}
        <div
          data-tutorial-target="scanner-stages"
          className="grid grid-cols-4 gap-1"
          role="group"
          aria-label="Trenches Lifecycle Stage"
        >
          {STAGE_TABS.map((st) => {
            const active = stageFilter === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => handleSelectStage(st.id, st.presetId)}
                className={`px-1 py-1 text-[10px] font-mono rounded-sm border transition-colors whitespace-nowrap truncate ${
                  active
                    ? 'bg-[#7C5CFF]/25 text-[#C4B5FD] border-[#7C5CFF]/60 font-semibold'
                    : 'bg-[#07080C] text-slate-400 border-[#1E2330] hover:text-slate-200'
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>

        {/* Quick Filter Chips */}
        <div className="flex flex-wrap items-center gap-1">
          {QUICK_FILTER_CHIPS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setStageFilter('ALL');
                onPresetChange(p.id);
              }}
              className={`px-2 py-0.5 text-[10px] font-mono rounded-sm border transition-colors whitespace-nowrap shrink-0 ${
                preset === p.id && stageFilter === 'ALL'
                  ? 'bg-[#171B26] text-slate-100 border-[#7C5CFF]/50 font-semibold'
                  : 'bg-[#07080C] text-slate-400 border-[#1E2330] hover:text-slate-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {removedTokens.length > 0 && (
          <div
            className="px-2 py-1 rounded-sm border border-amber-500/35 bg-amber-500/10 text-[10px] font-mono text-amber-200 truncate"
            title={removedTokens
              .map((r) => `${r.symbol} (${r.reason})${r.replaced_by_symbol ? ` -> ${r.replaced_by_symbol}` : ''}`)
              .join('\n')}
          >
            Lifecycle: Removed {removedTokens[0].symbol}
            {removedTokens[0].replaced_by_symbol ? ` → ${removedTokens[0].replaced_by_symbol}` : ''}
            {removedTokens.length > 1 ? ` (+${removedTokens.length - 1})` : ''}
          </div>
        )}
      </div>

      {/* Dense Padre Trenches Pair List */}
      <div data-tutorial-target="scanner-list" className="flex-1 overflow-y-auto divide-y divide-[#1E2330]/70">
        {loading && visibleTokens.length === 0 ? (
          <div className="p-3 space-y-2">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-14 bg-[#12151E] rounded-sm animate-pulse" />
            ))}
          </div>
        ) : visibleTokens.length === 0 ? (
          <div className="p-4 text-center space-y-2 text-[11px] font-mono text-slate-400">
            <div>No {stageFilter.toLowerCase().replace('_', ' ')} pairs in current {mode.toLowerCase()} batch.</div>
            <button
              type="button"
              onClick={() => handleSelectStage('ALL', 'GENERAL')}
              className="px-2.5 py-1 rounded-sm border border-[#7C5CFF]/50 bg-[#7C5CFF]/15 text-[#C4B5FD]"
            >
              Show All Stages
            </button>
          </div>
        ) : (
          visibleTokens.map((t) => {
            const isSelected = t.address === selectedAddress;
            const isNew = Boolean(newAddresses?.has(t.address));
            const stage =
              t.lifecycle_stage ??
              (t.migration_status === 'MIGRATED'
                ? 'MIGRATED'
                : t.age_minutes <= 60
                ? 'NEW'
                : 'ALMOST_BONDED');
            const actionColor =
              t.action_state === 'NO-TRADE'
                ? 'text-[#FF4D6A]'
                : t.action_state === 'HIGH-RISK OPPORTUNITY'
                ? 'text-amber-400'
                : t.action_state === 'WATCH'
                ? 'text-[#00E599]'
                : 'text-[#C4B5FD]';

            return (
              <button
                key={t.address}
                type="button"
                onClick={() => onSelectToken(t.address)}
                className={`w-full text-left px-2.5 py-2 transition-colors hover:bg-[#141824] ${
                  isSelected ? 'bg-[#171B2A]' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-sm border text-[10px] font-mono font-bold flex items-center justify-center shrink-0 ${avatarClassForSymbol(
                        t.symbol
                      )}`}
                    >
                      {t.symbol.replace('$', '').slice(0, 3)}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-display font-semibold text-xs text-slate-100 truncate">
                          {t.symbol}
                        </span>
                        {isNew && (
                          <span className="text-[9px] font-mono font-bold text-[#00E599] shrink-0">
                            NEW
                          </span>
                        )}
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">
                          {formatAge(t.age_minutes)} ·{' '}
                          <span className={t.classification?.classified_mode === 'SHITCOIN' ? 'text-amber-300' : 'text-cyan-300'}>
                            {t.classification?.classified_mode === 'SHITCOIN' ? 'SHIT' : 'MEME'}
                          </span>
                          {stage === 'ALMOST_BONDED' && t.bonding_progress_pct !== undefined
                            ? ` · ${t.bonding_progress_pct}%`
                            : ''}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 tabular-nums truncate flex items-center gap-1.5">
                        <span>
                          MC {formatCompactUsd(t.market_cap_usd)} · L {formatCompactUsd(t.liquidity_usd)}
                        </span>
                        {typeof t.viewer_count === 'number' && (
                          <span className="inline-flex items-center gap-0.5 text-slate-400" title="Active viewers & watchers">
                            <Eye className="w-2.5 h-2.5" />
                            {t.viewer_count}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right font-mono tabular-nums shrink-0">
                    <div className={`text-xs font-semibold ${t.price_change_1h >= 0 ? 'text-[#00E599]' : 'text-[#FF4D6A]'}`}>
                      {t.price_change_1h >= 0 ? '+' : ''}
                      {t.price_change_1h.toFixed(1)}%
                    </div>
                    <div className="text-[10px] text-slate-400">V {formatCompactUsd(t.volume_24h_usd)}</div>
                  </div>
                </div>

                {/* Brigg Quantitative Line */}
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums text-slate-400">
                  <span className="shrink-0">
                    Opp <strong className="text-slate-200">{t.opportunity_score}</strong>
                    <span className="text-slate-600 mx-1">/</span>
                    Risk{' '}
                    <strong className={t.risk_score >= 70 ? 'text-[#FF4D6A]' : 'text-slate-200'}>
                      {t.risk_score}
                    </strong>
                    {typeof t.risk_reward_ratio === 'number' && (
                      <>
                        <span className="text-slate-600 mx-1">·</span>
                        <span className={t.risk_reward_ratio >= 1.8 ? 'text-[#00E599]' : 'text-slate-300'}>
                          {t.risk_reward_ratio.toFixed(1)}R
                        </span>
                      </>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1.5 min-w-0 justify-end">
                    {t.entry_grade && (
                      <span
                        className={`text-[9px] font-semibold shrink-0 ${
                          t.entry_grade === 'GOOD ENTRY'
                            ? 'text-[#00E599]'
                            : t.entry_grade === 'WEAK ENTRY'
                            ? 'text-amber-300'
                            : 'text-[#FF4D6A]'
                        }`}
                        title={`Entry Quality: ${t.entry_grade} (${t.entry_quality_score ?? '--'}/100)`}
                      >
                        {t.entry_grade === 'GOOD ENTRY' ? 'GOOD' : t.entry_grade === 'WEAK ENTRY' ? 'WEAK' : 'BAD'}
                      </span>
                    )}
                    {t.pullback_classification === 'HEALTHY_PULLBACK' && (
                      <span
                        className="text-[9px] font-semibold text-cyan-300 shrink-0"
                        title="Healthy pullback with stable LP & constructive flow"
                      >
                        PULLBACK
                      </span>
                    )}
                    {discoveryView === 'HIGH_RISK_DUMP' && t.discovery_state && (
                      <span
                        className="text-[9px] font-semibold text-[#FF4D6A] shrink-0 truncate max-w-[90px]"
                        title={t.ranking_explanation}
                      >
                        {t.discovery_state === 'DUMP / STRUCTURAL WEAKNESS'
                          ? `DUMP -${t.dump_penalty ?? 0}`
                          : t.discovery_state}
                      </span>
                    )}
                    {discoveryView !== 'HIGH_RISK_DUMP' && t.discovery_state === 'TOP OPPORTUNITY' && (
                      <span className="text-[9px] font-bold text-[#00E599] shrink-0">
                        TOP
                      </span>
                    )}
                    {t.has_source_conflict && <AlertTriangle className="w-2.5 h-2.5 text-amber-400 shrink-0" />}
                    <span className={`font-semibold truncate ${actionColor}`} title={`Action State: ${t.action_state}`}>
                      {t.action_state}
                    </span>
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
};
