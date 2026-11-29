import React, { useMemo, useState } from 'react';
import { AlertTriangle, Flame, FlaskConical, ShieldCheck, Trash2, X } from 'lucide-react';
import {
  buildSimulatedExecutionFeedback,
  computeOrderTicketEstimate,
  type ExecutionSettings,
  type LimitTriggerKind,
  type OrderType,
  type PriorityTier,
  type SimulatedExecutionFeedback,
  type StagedOrderItem,
} from '../shared/executionConfig';

interface ExecutionTicketProps {
  address: string;
  symbol: string;
  spotPriceUsd: number;
  liquidityUsd: number;
  settings: ExecutionSettings;
  onChangeSettings: (next: ExecutionSettings) => void;
  stagedOrders: StagedOrderItem[];
  onStageOrder: (order: StagedOrderItem) => void;
  onRemoveStagedOrder: (id: string) => void;
}

const ORDER_TABS: Array<{ id: OrderType; label: string }> = [
  { id: 'MARKET', label: 'Market' },
  { id: 'LIMIT', label: 'Limit' },
  { id: 'BUY_THE_DIP', label: 'Dip' },
  { id: 'DCA_TWAP', label: 'DCA/TWAP' },
];

const SLIPPAGE_PRESETS_BPS = [
  { label: '0.5%', bps: 50 },
  { label: '1%', bps: 100 },
  { label: '3%', bps: 300 },
  { label: '5%', bps: 500 },
  { label: '10%', bps: 1000 },
];

const SIZE_PRESETS_USD = [250, 500, 1500, 5000];

export const ExecutionTicket: React.FC<ExecutionTicketProps> = ({
  address,
  symbol,
  spotPriceUsd,
  liquidityUsd,
  settings,
  onChangeSettings,
  stagedOrders,
  onStageOrder,
  onRemoveStagedOrder,
}) => {
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [simFeedback, setSimFeedback] = useState<SimulatedExecutionFeedback | null>(null);

  const estimate = useMemo(
    () =>
      computeOrderTicketEstimate({
        settings,
        side,
        spotPriceUsd,
        liquidityUsd,
      }),
    [settings, side, spotPriceUsd, liquidityUsd]
  );

  const tokenOrders = stagedOrders.filter((o) => o.address === address);
  const activeFeedback = simFeedback && simFeedback.address === address ? simFeedback : null;

  const handleRunSimulation = () => {
    const effectiveSide: 'BUY' | 'SELL' =
      settings.activeOrderType === 'BUY_THE_DIP' ? 'BUY' : side;
    const item: StagedOrderItem = {
      id: `sim_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      address,
      symbol,
      side: effectiveSide,
      orderType: settings.activeOrderType,
      limitKind: settings.activeOrderType === 'LIMIT' ? settings.limitKind : undefined,
      triggerPriceUsd: estimate.triggerPriceUsd,
      sizeUsd: settings.positionSizeUsd,
      slippageBps: settings.slippageBps,
      priorityTier: settings.priorityTier,
      infernoMode: settings.infernoMode,
      mevProtection: settings.mevProtection,
      dcaSlices: settings.activeOrderType === 'DCA_TWAP' ? settings.dcaSlices : undefined,
      dcaIntervalMinutes:
        settings.activeOrderType === 'DCA_TWAP' ? settings.dcaIntervalMinutes : undefined,
      createdAtMs: Date.now(),
      status: 'STAGED_SIM',
    };
    const feedback = buildSimulatedExecutionFeedback({
      address,
      symbol,
      side: effectiveSide,
      settings,
      spotPriceUsd,
      liquidityUsd,
    });
    setSimFeedback(feedback);
    onStageOrder(item);
  };

  const orderLabel =
    settings.activeOrderType === 'BUY_THE_DIP'
      ? 'Buy Dip'
      : `${side} ${settings.activeOrderType.replace('_', ' ')}`;

  return (
    <div className="px-3.5 py-2.5 border-b border-[#1E2330] bg-[#08090D] space-y-2 text-[11px]">
      {/* Header with explicit Sim / Demo Mode Marker (zero-pill metadata) */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <FlaskConical className="w-3.5 h-3.5 text-[#9D7BFF] shrink-0" />
          <span className="font-display font-semibold text-xs text-slate-100 truncate">
            Fast Execution Ticket
          </span>
          <span className="font-mono text-[10px] text-[#00E599] whitespace-nowrap shrink-0">
            · Sim / Demo
          </span>
        </div>
        <button
          type="button"
          onClick={() =>
            onChangeSettings({ ...settings, mevProtection: !settings.mevProtection })
          }
          title="Simulated Solana Jito MEV Shield fee model (Demo only)"
          className={`px-1.5 py-0.5 rounded-sm border font-mono text-[9px] inline-flex items-center gap-1 transition-colors shrink-0 ${
            settings.mevProtection
              ? 'border-[#00E599]/50 bg-[#00E599]/10 text-[#00E599]'
              : 'border-amber-500/50 bg-amber-500/10 text-amber-300'
          }`}
        >
          <ShieldCheck className="w-2.5 h-2.5" />
          <span>{settings.mevProtection ? 'Sim MEV On' : 'MEV Off'}</span>
        </button>
      </div>

      <div className="text-[10px] text-slate-400 leading-tight">
        Demo simulation mode only — test sizing, slippage, and trigger scenarios locally without wallet execution.
      </div>

      {/* Order Type Tabs */}
      <div className="grid grid-cols-4 gap-1 bg-[#07080C] p-0.5 rounded-sm border border-[#1E2330] font-mono text-[10px]">
        {ORDER_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onChangeSettings({ ...settings, activeOrderType: t.id })}
            className={`py-1 rounded-sm transition-colors whitespace-nowrap ${
              settings.activeOrderType === t.id
                ? 'bg-[#7C5CFF]/25 text-[#C4B5FD] font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Simulated Buy / Sell Side + Size Presets */}
      <div className="flex items-center gap-1.5">
        <div className="grid grid-cols-2 rounded-sm border border-[#1E2330] bg-[#07080C] p-0.5 font-mono text-[10px] shrink-0">
          <button
            type="button"
            onClick={() => setSide('BUY')}
            className={`px-2 py-0.5 rounded-sm transition-colors ${
              side === 'BUY'
                ? 'bg-[#00E599]/20 text-[#00E599] font-semibold'
                : 'text-slate-400'
            }`}
            title="Select simulated BUY scenario"
          >
            BUY
          </button>
          <button
            type="button"
            onClick={() => setSide('SELL')}
            disabled={settings.activeOrderType === 'BUY_THE_DIP'}
            className={`px-2 py-0.5 rounded-sm transition-colors disabled:opacity-40 ${
              side === 'SELL'
                ? 'bg-[#FF4D6A]/20 text-[#FF8599] font-semibold'
                : 'text-slate-400'
            }`}
            title="Select simulated SELL scenario"
          >
            SELL
          </button>
        </div>

        <div className="flex items-center gap-1 flex-1 justify-end font-mono text-[10px] tabular-nums">
          {SIZE_PRESETS_USD.map((usd) => (
            <button
              key={usd}
              type="button"
              onClick={() => onChangeSettings({ ...settings, positionSizeUsd: usd })}
              className={`px-1.5 py-0.5 rounded-sm border transition-colors ${
                settings.positionSizeUsd === usd
                  ? 'border-[#7C5CFF]/60 bg-[#7C5CFF]/20 text-[#C4B5FD]'
                  : 'border-[#1E2330] bg-[#0C0E14] text-slate-400 hover:text-slate-200'
              }`}
            >
              {usd >= 1000 ? `$${usd / 1000}K` : `$${usd}`}
            </button>
          ))}
        </div>
      </div>

      {/* Order-Specific Controls */}
      {settings.activeOrderType === 'LIMIT' && (
        <div className="p-2 rounded-sm border border-[#1E2330] bg-[#0C0E14] space-y-1.5 font-mono text-[10px]">
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { id: 'TAKE_PROFIT', label: 'Take Profit' },
                { id: 'STOP_LOSS', label: 'Stop Loss' },
                { id: 'TRAILING_STOP', label: 'Trailing' },
              ] as Array<{ id: LimitTriggerKind; label: string }>
            ).map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => onChangeSettings({ ...settings, limitKind: k.id })}
                className={`py-0.5 rounded-sm border transition-colors ${
                  settings.limitKind === k.id
                    ? 'border-[#7C5CFF]/60 bg-[#7C5CFF]/20 text-[#C4B5FD]'
                    : 'border-[#1E2330] text-slate-400'
                }`}
              >
                {k.label}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">
              {settings.limitKind === 'TRAILING_STOP' ? 'Trail %' : 'Offset %'}
            </span>
            <input
              type="number"
              min={1}
              max={settings.limitKind === 'TRAILING_STOP' ? 75 : 500}
              value={
                settings.limitKind === 'TRAILING_STOP'
                  ? settings.trailingStopPct
                  : settings.limitTargetPct
              }
              onChange={(e) => {
                const v = Math.max(1, Number(e.target.value) || 1);
                onChangeSettings(
                  settings.limitKind === 'TRAILING_STOP'
                    ? { ...settings, trailingStopPct: v }
                    : { ...settings, limitTargetPct: v }
                );
              }}
              className="w-16 bg-[#07080C] border border-[#1E2330] rounded-sm px-1.5 py-0.5 text-right text-slate-100 tabular-nums"
            />
            <span className="text-slate-300 tabular-nums">
              Trig ${estimate.triggerPriceUsd}
            </span>
          </div>
        </div>
      )}

      {settings.activeOrderType === 'BUY_THE_DIP' && (
        <div className="p-2 rounded-sm border border-[#1E2330] bg-[#0C0E14] flex items-center justify-between gap-2 font-mono text-[10px]">
          <span className="text-slate-400">Dip Trigger</span>
          <div className="flex items-center gap-1">
            {[5, 10, 15, 25].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => onChangeSettings({ ...settings, dipTriggerPct: pct })}
                className={`px-1.5 py-0.5 rounded-sm border ${
                  settings.dipTriggerPct === pct
                    ? 'border-[#00E599]/50 bg-[#00E599]/15 text-[#00E599]'
                    : 'border-[#1E2330] text-slate-400'
                }`}
              >
                -{pct}%
              </button>
            ))}
          </div>
          <span className="text-slate-200 tabular-nums">${estimate.triggerPriceUsd}</span>
        </div>
      )}

      {settings.activeOrderType === 'DCA_TWAP' && (
        <div className="p-2 rounded-sm border border-[#1E2330] bg-[#0C0E14] grid grid-cols-3 gap-2 font-mono text-[10px] tabular-nums">
          <label className="flex flex-col gap-0.5 text-slate-400">
            <span>Slices</span>
            <input
              type="number"
              min={2}
              max={20}
              value={settings.dcaSlices}
              onChange={(e) =>
                onChangeSettings({
                  ...settings,
                  dcaSlices: Math.max(2, Math.min(20, Number(e.target.value) || 2)),
                })
              }
              className="bg-[#07080C] border border-[#1E2330] rounded-sm px-1.5 py-0.5 text-slate-100"
            />
          </label>
          <label className="flex flex-col gap-0.5 text-slate-400">
            <span>Interval</span>
            <select
              value={settings.dcaIntervalMinutes}
              onChange={(e) =>
                onChangeSettings({
                  ...settings,
                  dcaIntervalMinutes: Number(e.target.value),
                })
              }
              className="bg-[#07080C] border border-[#1E2330] rounded-sm px-1 py-0.5 text-slate-100"
            >
              <option value={1}>1m</option>
              <option value={5}>5m</option>
              <option value={15}>15m</option>
              <option value={60}>1h</option>
            </select>
          </label>
          <div className="flex flex-col justify-end text-right">
            <span className="text-slate-400">Per Slice</span>
            <span className="text-slate-100 font-semibold">${estimate.perSliceUsd}</span>
          </div>
        </div>
      )}

      {/* Slippage Tolerance + Priority / Gas + Inferno Toggle */}
      <div className="space-y-1.5 font-mono text-[10px] tabular-nums">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-slate-400 shrink-0">Slippage</span>
          <div className="flex items-center gap-1 flex-wrap justify-end">
            {SLIPPAGE_PRESETS_BPS.map((sp) => (
              <button
                key={sp.bps}
                type="button"
                onClick={() => onChangeSettings({ ...settings, slippageBps: sp.bps })}
                className={`px-1.5 py-0.5 rounded-sm border transition-colors ${
                  settings.slippageBps === sp.bps
                    ? sp.bps >= 500
                      ? 'border-amber-500/60 bg-amber-500/20 text-amber-300'
                      : 'border-[#7C5CFF]/60 bg-[#7C5CFF]/20 text-[#C4B5FD]'
                    : 'border-[#1E2330] bg-[#0C0E14] text-slate-400'
                }`}
              >
                {sp.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-1.5">
          <span className="text-slate-400 shrink-0">Priority</span>
          <div className="flex items-center gap-1">
            {(['NORMAL', 'FAST', 'TURBO'] as PriorityTier[]).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => onChangeSettings({ ...settings, priorityTier: tier })}
                className={`px-1.5 py-0.5 rounded-sm border transition-colors ${
                  settings.priorityTier === tier
                    ? 'border-[#7C5CFF]/60 bg-[#7C5CFF]/20 text-[#C4B5FD]'
                    : 'border-[#1E2330] bg-[#0C0E14] text-slate-400'
                }`}
              >
                {tier}
              </button>
            ))}
            <button
              type="button"
              onClick={() =>
                onChangeSettings({ ...settings, infernoMode: !settings.infernoMode })
              }
              title="Simulated Inferno Priority Fee Boost (Demo only)"
              className={`px-1.5 py-0.5 rounded-sm border inline-flex items-center gap-0.5 transition-colors ${
                settings.infernoMode
                  ? 'border-orange-500/70 bg-orange-500/20 text-orange-300 font-semibold'
                  : 'border-[#1E2330] bg-[#0C0E14] text-slate-400'
              }`}
            >
              <Flame className="w-2.5 h-2.5" />
              Inferno
            </button>
          </div>
        </div>
      </div>

      {/* High Slippage Warning */}
      {estimate.slippageAssessment.warning && (
        <div className="px-2 py-1 rounded-sm border border-amber-500/50 bg-amber-500/10 text-[10px] text-amber-200 flex items-start gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
          <span>{estimate.slippageAssessment.warning}</span>
        </div>
      )}

      {/* Summary & Local Simulation Action Button */}
      <div className="flex items-center justify-between gap-2 pt-0.5 font-mono text-[10px] text-slate-400 tabular-nums">
        <span>
          Est Impact <strong className="text-slate-200">{estimate.estimatedImpactPct}%</strong> · Sim Fee{' '}
          <strong className="text-slate-200">{estimate.priorityFeeSol} SOL</strong>
        </span>
      </div>

      <button
        type="button"
        onClick={handleRunSimulation}
        className={`w-full py-1.5 px-3 rounded-sm font-mono text-[11px] font-semibold transition-colors ${
          side === 'BUY' || settings.activeOrderType === 'BUY_THE_DIP'
            ? 'bg-[#7C5CFF] hover:bg-[#6D4AFF] text-white'
            : 'bg-[#FF4D6A] hover:opacity-90 text-white'
        }`}
        title="Runs a local simulation preview and plots a demo order marker on the chart (no wallet or live execution)"
      >
        Simulate {orderLabel} · ${settings.positionSizeUsd.toLocaleString()} (Demo)
      </button>

      {/* Local Simulated Preview Feedback */}
      {activeFeedback && (
        <div className="p-2 rounded-sm border border-[#00E599]/40 bg-[#00E599]/10 font-mono text-[10px] space-y-1 tabular-nums">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#00E599]">
              Simulated {activeFeedback.side} {activeFeedback.orderType.replace('_', ' ')} ({activeFeedback.symbol})
            </span>
            <button
              type="button"
              onClick={() => setSimFeedback(null)}
              className="text-slate-400 hover:text-slate-200"
              aria-label="Dismiss simulation feedback"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          <div className="text-slate-200">
            Est Fill ${activeFeedback.estimatedFillPriceUsd} · Qty{' '}
            {activeFeedback.estimatedTokenQty.toLocaleString()} · Impact {activeFeedback.estimatedImpactPct}%
          </div>
          <div className="text-[9px] text-slate-400 font-sans">
            {activeFeedback.note}
          </div>
        </div>
      )}

      {tokenOrders.length > 0 && (
        <div className="space-y-1 pt-1 border-t border-[#1E2330]">
          <div className="text-[9px] font-mono uppercase tracking-wider text-slate-400">
            Simulated Chart Orders ({tokenOrders.length})
          </div>
          {tokenOrders.slice(0, 3).map((ord) => (
            <div
              key={ord.id}
              className="flex items-center justify-between gap-2 px-2 py-1 rounded-sm border border-[#1E2330] bg-[#0C0E14] font-mono text-[10px] tabular-nums"
            >
              <span className={ord.side === 'BUY' ? 'text-[#00E599]' : 'text-[#FF4D6A]'}>
                SIM {ord.side} {ord.orderType === 'LIMIT' && ord.limitKind ? ord.limitKind : ord.orderType} @ ${ord.triggerPriceUsd}
              </span>
              <button
                type="button"
                onClick={() => onRemoveStagedOrder(ord.id)}
                className="text-slate-500 hover:text-[#FF4D6A]"
                aria-label="Remove simulated order"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
