import React, { useState } from 'react';
import {
  ArrowRightLeft,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  PanelRightClose,
  Radio,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { ExecutionSettings, StagedOrderItem } from '../shared/executionConfig';
import type { LiveSignalSettings } from '../shared/terminalSettings';
import type { BriggMode, BriggScorePanelData, HumanOverrideRecord, LiveSignalState } from '../shared/types';
import { ExecutionTicket } from './ExecutionTicket';

interface ScorePanelProps {
  panel: BriggScorePanelData;
  buys5m: number;
  sells5m: number;
  spotPriceUsd: number;
  liquidityUsd: number;
  onRecordPrediction: () => Promise<void>;
  onSubmitOverride: (decision: HumanOverrideRecord['user_decision'], reason: string) => Promise<void>;
  recording: boolean;
  widthPx?: number;
  onCollapse?: () => void;
  onSwitchMode?: (m: BriggMode) => void;
  liveSignal?: LiveSignalState;
  liveSignalSettings: LiveSignalSettings;
  executionSettings: ExecutionSettings;
  onChangeExecutionSettings: (next: ExecutionSettings) => void;
  stagedOrders: StagedOrderItem[];
  onStageOrder: (order: StagedOrderItem) => void;
  onRemoveStagedOrder: (id: string) => void;
  tutorialForceExpandAnalysis?: boolean | null;
}

function formatSignalTime(ms: number): string {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}

export const ScorePanel: React.FC<ScorePanelProps> = ({
  panel,
  buys5m,
  sells5m,
  spotPriceUsd,
  liquidityUsd,
  onRecordPrediction,
  onSubmitOverride,
  recording,
  widthPx,
  onCollapse,
  onSwitchMode,
  liveSignal,
  liveSignalSettings,
  executionSettings,
  onChangeExecutionSettings,
  stagedOrders,
  onStageOrder,
  onRemoveStagedOrder,
  tutorialForceExpandAnalysis,
}) => {
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [expandAnalysis, setExpandAnalysis] = useState(false);
  const [overrideDecision, setOverrideDecision] = useState<HumanOverrideRecord['user_decision']>('OVERRIDE_NO_TRADE');
  const [overrideReason, setOverrideReason] = useState('');
  const [submittingOverride, setSubmittingOverride] = useState(false);

  React.useEffect(() => {
    if (typeof tutorialForceExpandAnalysis === 'boolean') {
      setExpandAnalysis(tutorialForceExpandAnalysis);
    }
  }, [tutorialForceExpandAnalysis]);

  const totalTx = Math.max(1, buys5m + sells5m);
  const buyPct = Math.round((buys5m / totalTx) * 100);
  const activeSignal = liveSignal || panel.live_signal;
  const activeStrategy = activeSignal?.strategy_intelligence || panel.strategy_intelligence;

  const actionColor =
    panel.action_state === 'NO-TRADE'
      ? 'border-[#FF4D6A]/50 bg-[#FF4D6A]/10 text-[#FF8599]'
      : panel.action_state === 'HIGH-RISK OPPORTUNITY'
      ? 'border-amber-500/50 bg-amber-500/10 text-amber-300'
      : panel.action_state === 'WATCH'
      ? 'border-[#00E599]/50 bg-[#00E599]/10 text-[#00E599]'
      : 'border-[#7C5CFF]/50 bg-[#7C5CFF]/15 text-[#C4B5FD]';

  const handleOverrideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (overrideReason.trim().length < 3) return;
    setSubmittingOverride(true);
    try {
      await onSubmitOverride(overrideDecision, overrideReason.trim());
      setOverrideReason('');
      setOverrideOpen(false);
    } finally {
      setSubmittingOverride(false);
    }
  };

  return (
    <aside
      data-tutorial-target="score-panel"
      style={widthPx ? ({ '--score-w': `${widthPx}px` } as React.CSSProperties) : undefined}
      className="w-full lg:w-[var(--score-w,332px)] border-l border-[#1E2330] bg-[#0C0E14] flex flex-col shrink-0 lg:h-full overflow-y-auto"
    >
      {/* Padre-Style Live 5M Orderflow Pressure Strip */}
      <div className="px-3.5 py-2.5 border-b border-[#1E2330] bg-[#08090D] space-y-1.5">
        <div className="flex items-center justify-between font-mono text-[11px] tabular-nums gap-2">
          <span className="text-[#00E599] font-semibold">Buys {buys5m} ({buyPct}%)</span>
          <span className="text-slate-400 text-[10px]">5M FLOW</span>
          <div className="flex items-center gap-1.5">
            <span className="text-[#FF4D6A] font-semibold">Sells {sells5m} ({100 - buyPct}%)</span>
            {onCollapse && (
              <button
                type="button"
                onClick={onCollapse}
                className="p-1 rounded-sm border border-[#1E2330] bg-[#12151E] hover:bg-[#1A1F2E] text-slate-400 hover:text-slate-200 transition-colors"
                title="Collapse risk & score panel"
                aria-label="Collapse risk and score panel"
              >
                <PanelRightClose className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
        <div className="h-1.5 w-full rounded-sm bg-[#1A1E2B] overflow-hidden flex">
          <div className="h-full bg-[#00E599] transition-all duration-300" style={{ width: `${buyPct}%` }} />
          <div className="h-full bg-[#FF4D6A] transition-all duration-300" style={{ width: `${100 - buyPct}%` }} />
        </div>
      </div>

      {/* Header & Action State */}
      <div className="p-3.5 border-b border-[#1E2330]">
        <div className="flex items-baseline justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-sm font-bold text-slate-100 truncate">{panel.symbol} Intelligence</h2>
            <p className="text-[11px] font-mono text-slate-400">
              {panel.mode} · {panel.horizon} · {panel.model_outputs.model_version}
            </p>
          </div>
          <button
            type="button"
            onClick={onRecordPrediction}
            disabled={recording}
            className="px-2.5 py-1 text-[11px] font-medium bg-[#7C5CFF] hover:bg-[#6D4AFF] text-white rounded-sm flex items-center gap-1 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            title="Store timestamped prediction snapshot for future outcome evaluation"
          >
            <BookmarkPlus className="w-3 h-3" />
            {recording ? 'Saving...' : 'Log Snapshot'}
          </button>
        </div>

        <div
          data-tutorial-target="score-action-state"
          className={`mt-2.5 px-3 py-2 rounded-sm border text-center ${actionColor}`}
        >
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-300">Action State</div>
          <div className="font-display text-sm font-bold tracking-wide mt-0.5">{panel.action_state}</div>
        </div>

        {panel.no_trade.triggered && (
          <div className="mt-2.5 p-2 rounded-sm border border-[#FF4D6A]/40 bg-[#FF4D6A]/10 text-xs">
            <div className="font-semibold text-[#FF8599] flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>{panel.no_trade.headline}</span>
            </div>
            <ul className="mt-1 space-y-0.5 text-[11px] text-rose-200/90">
              {panel.no_trade.reasons.map((r, i) => (
                <li key={i}>• {r}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Primary Quantitative Matrix (directly under Action State) */}
      <div
        data-tutorial-target="score-metrics-grid"
        className="grid grid-cols-2 divide-x divide-y divide-[#1E2330] border-b border-[#1E2330] font-mono tabular-nums"
      >
        <div className="p-2.5">
          <div className="text-[10px] uppercase tracking-wider text-slate-400 font-sans">Opportunity</div>
          <div className="text-lg font-bold text-slate-100 mt-0.5">
            {panel.opportunity_score}
            <span className="text-xs text-slate-500 font-normal">/100</span>
          </div>
        </div>
        <div className="p-2.5">
          <div className="text-[10px] uppercase tracking-wider text-slate-400 font-sans">Risk Score</div>
          <div
            className={`text-lg font-bold mt-0.5 ${
              panel.risk_score >= 70 ? 'text-[#FF4D6A]' : panel.risk_score >= 50 ? 'text-amber-400' : 'text-[#00E599]'
            }`}
          >
            {panel.risk_score}
            <span className="text-xs text-slate-500 font-normal">/100</span>
          </div>
        </div>
        <div className="p-2.5">
          <div className="text-[10px] uppercase tracking-wider text-slate-400 font-sans">Confidence</div>
          <div className="text-sm font-semibold text-slate-100 mt-0.5">{panel.confidence_pct}%</div>
        </div>
        <div className="p-2.5">
          <div className="text-[10px] uppercase tracking-wider text-slate-400 font-sans">Exec Quality</div>
          <div className="text-sm font-semibold text-slate-100 mt-0.5">{panel.execution_quality}/100</div>
        </div>
      </div>

      {/* Calibrated Probability & Market Regime */}
      <div className="px-3.5 py-2.5 border-b border-[#1E2330] space-y-1.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Calibrated Probability</span>
          <span className="font-mono tabular-nums text-slate-100 font-semibold">
            {panel.calibrated_probability !== null
              ? `${(panel.calibrated_probability * 100).toFixed(1)}%`
              : 'Not Displayed'}
          </span>
        </div>
        <div className="text-[10px] text-slate-500">{panel.calibration_status}</div>
        <div className="flex items-center justify-between pt-0.5">
          <span className="text-slate-400">Market Regime</span>
          <span className="font-mono text-[#C4B5FD] font-medium">{panel.market_regime}</span>
        </div>
      </div>

      {/* Simulation Execution Ticket (Visibility controlled inside Settings; Demo/Simulation Only) */}
      {executionSettings.showExecutionTicket && (
        <ExecutionTicket
          address={panel.token_address}
          symbol={panel.symbol}
          spotPriceUsd={spotPriceUsd}
          liquidityUsd={liquidityUsd}
          settings={executionSettings}
          onChangeSettings={onChangeExecutionSettings}
          stagedOrders={stagedOrders}
          onStageOrder={onStageOrder}
          onRemoveStagedOrder={onRemoveStagedOrder}
        />
      )}

      {/* Decision-Flow Live Signal & Pre-Dump Risk Card */}
      <div className="px-3.5 py-2.5 border-b border-[#1E2330] space-y-2">
        {liveSignalSettings.enabled && liveSignalSettings.showOnActionPanel && activeSignal && (() => {
          const sig = activeSignal;
          const sigClass =
            sig.signal === 'BUY'
              ? 'border-[#00E599]/55 bg-[#00E599]/10 text-[#00E599]'
              : sig.signal === 'SELL' || sig.signal === 'DUMP RISK'
              ? 'border-[#FF4D6A]/55 bg-[#FF4D6A]/10 text-[#FF8599]'
              : sig.signal === 'PARTIAL SELL'
              ? 'border-orange-500/55 bg-orange-500/10 text-orange-300'
              : 'border-amber-500/50 bg-amber-500/10 text-amber-300';
          const preDump = sig.pre_dump;
          const flow = sig.decision_flow;
          return (
            <div data-tutorial-target="score-live-signal" className={`p-2.5 rounded-sm border ${sigClass}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
                  <Radio className="w-3 h-3 shrink-0" />
                  <span>Live Decision</span>
                </div>
                <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                  {formatSignalTime(sig.updated_at_ms)}
                </span>
              </div>

              <div className="mt-1 flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="font-display text-sm font-bold tracking-wide">{sig.signal}</span>
                  {flow.decision_status !== 'ALLOWED' && (
                    <span className="font-mono text-[10px] font-semibold text-amber-300">
                      ({flow.decision_status})
                    </span>
                  )}
                </div>
                {liveSignalSettings.showConfidence && (
                  <span className="font-mono text-[11px] font-semibold text-slate-100 tabular-nums">
                    Conf {sig.confidence_pct}%
                  </span>
                )}
              </div>

              {/* Pre-Dump Risk Strip */}
              <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono tabular-nums px-2 py-1 rounded-sm bg-[#08090D]/80 border border-white/10">
                <span className="text-slate-400">Pre-Dump Risk</span>
                <span
                  className={
                    preDump.level === 'NORMAL'
                      ? 'text-[#00E599] font-semibold'
                      : preDump.level === 'EARLY DUMP RISK'
                      ? 'text-amber-300 font-semibold'
                      : 'text-[#FF4D6A] font-bold'
                  }
                >
                  {preDump.risk_pct}% · {preDump.level}
                </span>
              </div>

              {activeStrategy && (
                <div
                  data-tutorial-target="score-entry-rr"
                  className="mt-1 flex items-center justify-between text-[10px] font-mono tabular-nums px-2 py-1 rounded-sm bg-[#08090D]/80 border border-white/10"
                >
                  <span
                    className={
                      activeStrategy.entry_quality.grade === 'GOOD ENTRY'
                        ? 'text-[#00E599] font-semibold'
                        : activeStrategy.entry_quality.grade === 'WEAK ENTRY'
                        ? 'text-amber-300 font-semibold'
                        : 'text-[#FF4D6A] font-semibold'
                    }
                  >
                    {activeStrategy.entry_quality.grade} ({activeStrategy.entry_quality.score})
                  </span>
                  <span className="text-slate-300">
                    R/R {activeStrategy.risk_reward.risk_reward_ratio.toFixed(2)}x ·{' '}
                    <span
                      className={
                        activeStrategy.thesis_monitoring.thesis_status === 'STRENGTHENING'
                          ? 'text-[#00E599]'
                          : activeStrategy.thesis_monitoring.thesis_status === 'WEAKENING'
                          ? 'text-amber-300'
                          : activeStrategy.thesis_monitoring.thesis_status === 'INVALIDATED'
                          ? 'text-[#FF4D6A]'
                          : 'text-cyan-300'
                      }
                    >
                      {activeStrategy.thesis_monitoring.thesis_status}
                    </span>
                  </span>
                </div>
              )}

              {flow.blocked_or_changed_reason && (
                <div className="mt-1.5 text-[10px] font-mono text-amber-200 leading-snug">
                  {flow.blocked_or_changed_reason}
                </div>
              )}

              {/* Concise Entry / Stop / Target Context */}
              <div
                data-tutorial-target="score-stop-target"
                className="mt-1.5 pt-1.5 border-t border-white/10 space-y-0.5 text-[10px] font-mono text-slate-300"
              >
                <div>
                  <span className="text-cyan-300">Entry:</span> {sig.entry_context}
                </div>
                <div>
                  <span className="text-[#FF8599]">Stop:</span> {sig.stop_context}
                </div>
                <div>
                  <span className="text-[#00E599]">Target:</span> {sig.target_context}
                </div>
              </div>

              {liveSignalSettings.showExplanation && sig.reasons.length > 0 && (
                <div className="mt-1.5 pt-1.5 border-t border-white/10 space-y-0.5 text-[10px] text-slate-200">
                  <div className="font-mono text-[9px] uppercase tracking-wider text-slate-400">Why:</div>
                  {sig.reasons.slice(0, 3).map((r, i) => (
                    <div key={i} className="leading-snug">
                      <span
                        className={`font-mono mr-1 ${
                          r.direction === '+' ? 'text-[#00E599]' : 'text-[#FF4D6A]'
                        }`}
                      >
                        {r.direction}
                      </span>
                      {r.text}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {/* ML Token Classification (Shitcoin <= 3d vs Memecoin > 1 month) */}
        <div className="p-2 rounded-sm border border-[#1E2330] bg-[#08090D] text-[11px] space-y-1">
          <div className="flex items-center justify-between font-mono text-[10px]">
            <span className="text-slate-400 uppercase tracking-wider">ML Token Class</span>
            <span
              className={`font-semibold ${
                panel.classification.classified_mode === 'SHITCOIN' ? 'text-amber-300' : 'text-cyan-300'
              }`}
            >
              {panel.classification.classified_mode} (
              {panel.classification.classified_mode === 'SHITCOIN'
                ? panel.classification.ml_shitcoin_prob_pct
                : panel.classification.ml_memecoin_prob_pct}
              %)
            </span>
          </div>
          <div className="text-[10px] text-slate-400 leading-snug">
            Age{' '}
            {panel.classification.age_days < 1
              ? `${panel.classification.age_minutes}m`
              : `${panel.classification.age_days}d`}{' '}
            · {panel.classification.classification_reason}
          </div>
          {!panel.classification.matches_active_mode && onSwitchMode && (
            <button
              type="button"
              onClick={() => onSwitchMode(panel.classification.classified_mode)}
              className="w-full mt-1 px-2 py-1 rounded-sm border border-[#7C5CFF]/50 bg-[#7C5CFF]/15 hover:bg-[#7C5CFF]/25 text-[#C4B5FD] font-mono text-[10px] inline-flex items-center justify-center gap-1 transition-colors"
            >
              <ArrowRightLeft className="w-3 h-3" />
              Switch to {panel.classification.classified_mode} Panel
            </button>
          )}
        </div>
      </div>

      {/* Why Opportunity Exists & Stage A Ranking Breakdown */}
      <div className="p-3.5 space-y-3 text-xs">
        {panel.discovery && (
          <div className="p-2.5 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-1.5">
            <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
              <span className="text-slate-400 uppercase tracking-wider">Why Token Ranked Here</span>
              <span
                className={`font-semibold ${
                  panel.discovery.discovery_state === 'TOP OPPORTUNITY' ||
                  panel.discovery.discovery_state === 'OPPORTUNITY'
                    ? 'text-[#00E599]'
                    : panel.discovery.discovery_state === 'WATCH'
                    ? 'text-sky-300'
                    : 'text-[#FF4D6A]'
                }`}
              >
                {panel.discovery.discovery_state}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-2.5 gap-y-1 font-mono text-[10px] tabular-nums">
              {panel.discovery.rank_breakdown.slice(0, 8).map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-1 truncate"
                  title={item.detail}
                >
                  <span className="text-slate-400 truncate">{item.label}</span>
                  <span
                    className={`font-semibold shrink-0 ${
                      item.delta > 0
                        ? 'text-[#00E599]'
                        : item.delta < 0
                        ? 'text-[#FF4D6A]'
                        : 'text-slate-400'
                    }`}
                  >
                    {item.delta > 0 ? `+${item.delta}` : item.delta}
                  </span>
                </div>
              ))}
            </div>
            <div className="text-[10px] text-slate-400 pt-1 border-t border-[#1E2330]/80 flex items-center justify-between font-mono">
              <span>{panel.discovery.diversity_bucket}</span>
              <span>
                {panel.discovery.pullback_classification === 'HEALTHY_PULLBACK'
                  ? 'Healthy Pullback'
                  : panel.discovery.pullback_classification === 'STRUCTURAL_DUMP'
                  ? 'Structural Dump'
                  : `Weakness ${panel.discovery.structural_weakness_score}/100`}
              </span>
            </div>
          </div>
        )}

        <div data-tutorial-target="score-why-opp">
          <h3 className="font-display text-[11px] uppercase tracking-wider font-semibold text-slate-300 mb-1">
            Why Opportunity Exists
          </h3>
          <ul className="space-y-1 text-slate-300">
            {panel.explainability.why_opportunity_exists.map((item, idx) => (
              <li key={idx} className="leading-snug text-[11px]">
                <span className="font-mono text-[#00E599] mr-1.5">{item.direction}</span>
                {item.text}
              </li>
            ))}
          </ul>
        </div>

        <button
          type="button"
          onClick={() => setExpandAnalysis((v) => !v)}
          className="w-full py-1.5 px-2.5 rounded-sm border border-[#1E2330] bg-[#08090D] hover:border-[#7C5CFF]/60 text-[11px] font-mono text-slate-200 flex items-center justify-between transition-colors"
        >
          <span>{expandAnalysis ? 'Hide Risk, Sub-Models & Override' : 'Expand Risk, Sub-Models & Override'}</span>
          {expandAnalysis ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {expandAnalysis && (
          <div className="space-y-3.5 pt-1">

          <div>
            <h3 className="font-display text-[11px] uppercase tracking-wider font-semibold text-slate-300 mb-1">
              Why Risk Is Elevated
            </h3>
            <ul className="space-y-1 text-slate-300">
              {panel.explainability.why_risk_elevated.length > 0 ? (
                panel.explainability.why_risk_elevated.map((item, idx) => (
                  <li key={idx} className="leading-snug text-[11px]">
                    <span className="font-mono text-[#FF4D6A] mr-1.5">{item.direction}</span>
                    {item.text}
                  </li>
                ))
              ) : (
                <li className="text-slate-400 text-[11px]">No acute structural warnings above threshold.</li>
              )}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-[11px] uppercase tracking-wider font-semibold text-slate-300 mb-1">
              Invalidation Conditions
            </h3>
            <ul className="space-y-1 text-slate-400 text-[11px]">
              {panel.explainability.invalidation_conditions.map((cond, idx) => (
                <li key={idx}>• {cond}</li>
              ))}
            </ul>
          </div>

          {panel.explainability.conflicting_evidence.length > 0 && (
            <div>
              <h3 className="font-display text-[11px] uppercase tracking-wider font-semibold text-amber-300 mb-1">
                Conflicting Evidence
              </h3>
              <ul className="space-y-1 text-slate-300 text-[11px]">
                {panel.explainability.conflicting_evidence.map((c, idx) => (
                  <li key={idx}>• {c}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Strategy Plan, S/R & Provenance */}
          {activeStrategy && (
            <div data-tutorial-target="score-strategy-plan" className="pt-2 border-t border-[#1E2330] space-y-2 text-[11px]">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
                <span>Strategy Plan &amp; Provenance</span>
                <span className="font-mono text-cyan-300">{activeStrategy.horizon_profile.horizon}</span>
              </div>
              <div className="p-2 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-1 font-mono text-[10px] tabular-nums">
                <div className="text-slate-200">{activeStrategy.momentum_regime.summary}</div>
                <div className="text-slate-400">
                  Sup ${activeStrategy.structure.nearest_support} (+{activeStrategy.structure.support_proximity_pct}%) · Res $
                  {activeStrategy.structure.nearest_resistance} ({activeStrategy.structure.resistance_proximity_pct}%)
                </div>
                <div className="text-slate-300">
                  Stop ${activeStrategy.risk_protection.adaptive_stop_price} (-{activeStrategy.risk_protection.stop_distance_pct}%) · Trail $
                  {activeStrategy.exit_management.trailing_exit_zone}
                </div>
                <div className="text-[#00E599]">
                  TP1 ${activeStrategy.exit_management.initial_tp_price} · TP2 ${activeStrategy.exit_management.secondary_tp_price} ({activeStrategy.risk_reward.rating} {activeStrategy.risk_reward.risk_reward_ratio}x)
                </div>
                <div className="text-slate-400 font-sans pt-1 border-t border-white/5">
                  {activeStrategy.risk_protection.reasoning}
                </div>
                <div className="text-slate-300 font-sans">
                  <span className="text-cyan-300 font-mono">Thesis:</span> {activeStrategy.thesis_monitoring.reassessment_note}
                </div>
              </div>
              <div className="space-y-0.5 text-[10px] text-slate-400 font-mono leading-snug">
                <div>{activeStrategy.provenance.rule_based_assessment}</div>
                <div>{activeStrategy.provenance.ml_prediction}</div>
                <div className="text-slate-200">{activeStrategy.provenance.combined_brigg_assessment}</div>
              </div>
            </div>
          )}

          {/* ML Ensemble Sub-Scores */}
          <div className="pt-2 border-t border-[#1E2330]">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400 mb-1.5">
              <span>ML Sub-Models</span>
              <span className="font-mono">{panel.model_outputs.feature_version}</span>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[11px] tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">Momentum</span>
                <span className="text-slate-200">{panel.model_outputs.momentum_score}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Liquidity</span>
                <span className="text-slate-200">{panel.model_outputs.liquidity_score}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Volume</span>
                <span className="text-slate-200">{panel.model_outputs.volume_score}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Orderflow</span>
                <span className="text-slate-200">{panel.model_outputs.wallet_score}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Velocity</span>
                <span className="text-slate-200">{panel.model_outputs.social_model_score}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Anomaly</span>
                <span className="text-amber-300">{panel.model_outputs.anomaly_score}</span>
              </div>
            </div>
          </div>

          {/* Human Override */}
          <div className="pt-2 border-t border-[#1E2330]">
            <button
              type="button"
              onClick={() => setOverrideOpen((v) => !v)}
              className="w-full py-1.5 px-3 rounded-sm border border-[#282F42] bg-[#12151E] hover:bg-[#191E2C] text-slate-200 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#9D7BFF]" />
              Record Human Override
            </button>

            {overrideOpen && (
              <form
                onSubmit={handleOverrideSubmit}
                className="mt-2 space-y-2 p-2.5 rounded-sm border border-[#1E2330] bg-[#08090D]"
              >
                <select
                  value={overrideDecision}
                  onChange={(e) => setOverrideDecision(e.target.value as HumanOverrideRecord['user_decision'])}
                  className="w-full bg-[#12151E] border border-[#1E2330] rounded-sm px-2 py-1 text-xs text-slate-200"
                >
                  <option value="OVERRIDE_NO_TRADE">Override to No-Trade</option>
                  <option value="MANUAL_WATCH">Manual Watch</option>
                  <option value="MANUAL_SKIP">Manual Skip</option>
                  <option value="MANUAL_FLAG_RUG">Flag Suspected Rug</option>
                </select>
                <input
                  type="text"
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="Reason (excluded from auto-training labels)..."
                  className="w-full bg-[#12151E] border border-[#1E2330] rounded-sm px-2 py-1 text-xs text-slate-200"
                />
                <button
                  type="submit"
                  disabled={submittingOverride || overrideReason.trim().length < 3}
                  className="w-full py-1 bg-[#7C5CFF] hover:bg-[#6D4AFF] text-white rounded-sm text-xs font-medium disabled:opacity-50"
                >
                  {submittingOverride ? 'Logging...' : 'Save Override'}
                </button>
              </form>
            )}
          </div>
          </div>
        )}
      </div>
    </aside>
  );
};
