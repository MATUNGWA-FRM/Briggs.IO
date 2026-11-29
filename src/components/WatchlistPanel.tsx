import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  BookmarkPlus,
  ExternalLink,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { LiveSignalState, ScannerTokenSummary } from '../shared/types';
import {
  evaluateWatchlistLossAlert,
  type WatchlistIntent,
  type WatchlistItem,
} from '../shared/watchlistConfig';

interface WatchlistPanelProps {
  currentAddress: string;
  currentSymbol: string;
  currentName: string;
  currentPriceUsd: number;
  currentChange1h: number;
  currentRiskScore: number;
  currentLiveSignal?: LiveSignalState;
  scannerTokens: ScannerTokenSummary[];
  watchlist: WatchlistItem[];
  onAddOrUpdate: (item: WatchlistItem) => void;
  onRemove: (address: string) => void;
  onSelectToken: (address: string) => void;
}

function formatPrice(p: number): string {
  if (!Number.isFinite(p) || p <= 0) return '$0';
  if (p >= 1) return `$${p.toFixed(4)}`;
  if (p >= 0.001) return `$${p.toFixed(6)}`;
  return `$${p.toPrecision(4)}`;
}

const INTENT_LABEL: Record<WatchlistIntent, string> = {
  AVOID_LOSS: 'Avoid Loss',
  EXIT_WATCH: 'Exit Watch',
  TRACK_ENTRY: 'Track Entry',
};

export const WatchlistPanel: React.FC<WatchlistPanelProps> = ({
  currentAddress,
  currentSymbol,
  currentName,
  currentPriceUsd,
  currentChange1h,
  currentRiskScore,
  currentLiveSignal,
  scannerTokens,
  watchlist,
  onAddOrUpdate,
  onRemove,
  onSelectToken,
}) => {
  const existingCurrent = watchlist.find((w) => w.address === currentAddress);
  const [intent, setIntent] = useState<WatchlistIntent>(existingCurrent?.intent ?? 'AVOID_LOSS');
  const [floorInput, setFloorInput] = useState<string>(
    existingCurrent?.floor_price_usd ? String(existingCurrent.floor_price_usd) : ''
  );
  const [maxDumpInput, setMaxDumpInput] = useState<string>(
    String(existingCurrent?.max_dump_risk_pct ?? 60)
  );
  const [noteInput, setNoteInput] = useState<string>(existingCurrent?.note ?? '');

  const [customInput, setCustomInput] = useState('');
  const [addingCustom, setAddingCustom] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);

  const scannerMap = useMemo(() => {
    const map = new Map<string, ScannerTokenSummary>();
    for (const t of scannerTokens) {
      map.set(t.address, t);
    }
    return map;
  }, [scannerTokens]);

  const handleSaveCurrent = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedFloor = Number(floorInput);
    const parsedMaxDump = Number(maxDumpInput);
    onAddOrUpdate({
      address: currentAddress,
      symbol: currentSymbol,
      name: currentName,
      added_at_ms: existingCurrent?.added_at_ms ?? Date.now(),
      added_price_usd: existingCurrent?.added_price_usd || currentPriceUsd,
      floor_price_usd:
        Number.isFinite(parsedFloor) && parsedFloor > 0 ? parsedFloor : undefined,
      max_dump_risk_pct:
        Number.isFinite(parsedMaxDump) && parsedMaxDump >= 20
          ? Math.min(95, Math.round(parsedMaxDump))
          : 60,
      intent,
      note: noteInput.trim() || undefined,
    });
  };

  const handleAddCustomCoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = customInput.trim();
    if (!q) return;
    setCustomError(null);

    // 1. Check scanner pool by exact address or symbol match
    const match = scannerTokens.find(
      (t) =>
        t.address.toLowerCase() === q.toLowerCase() ||
        t.symbol.toLowerCase() === q.toLowerCase()
    );
    if (match) {
      onAddOrUpdate({
        address: match.address,
        symbol: match.symbol,
        name: match.name,
        added_at_ms: Date.now(),
        added_price_usd: match.price_usd,
        floor_price_usd: Number((match.price_usd * 0.9).toPrecision(5)),
        max_dump_risk_pct: 60,
        intent: 'AVOID_LOSS',
        note: 'Loss-guard watch (-10% floor)',
      });
      setCustomInput('');
      return;
    }

    // 2. If valid Solana address, look up live quote via API
    if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(q)) {
      setAddingCustom(true);
      try {
        const resp = await fetch(`/api/token/${encodeURIComponent(q)}?mode=SHITCOIN&horizon=15M&timeframe=15M`);
        const data = await resp.json();
        if (!resp.ok || !data?.forensics) {
          setCustomError(data?.error || 'Could not resolve token address');
          return;
        }
        const price = Number(data.forensics.price_usd || 0);
        onAddOrUpdate({
          address: data.forensics.address,
          symbol: data.forensics.symbol,
          name: data.forensics.name,
          added_at_ms: Date.now(),
          added_price_usd: price,
          floor_price_usd: price > 0 ? Number((price * 0.9).toPrecision(5)) : undefined,
          max_dump_risk_pct: 60,
          intent: 'AVOID_LOSS',
          note: 'Loss-guard watch (-10% floor)',
        });
        setCustomInput('');
      } catch {
        setCustomError('Lookup failed; try again');
      } finally {
        setAddingCustom(false);
      }
      return;
    }

    setCustomError('Enter a Solana contract address or a scanned token symbol');
  };

  const quickSuggestFloor = () => {
    if (currentPriceUsd > 0) {
      setFloorInput(String(Number((currentPriceUsd * 0.92).toPrecision(5))));
    }
  };

  return (
    <div className="space-y-3 text-xs">
      {/* Add / Update Current Coin Loss Guard */}
      <form
        onSubmit={handleSaveCurrent}
        className="p-2.5 rounded-sm border border-[#1E2330] bg-[#0C0E14] flex flex-wrap items-end gap-2"
      >
        <div className="min-w-[135px]">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">
            Guard Coin · {currentSymbol}
          </div>
          <select
            value={intent}
            onChange={(e) => setIntent(e.target.value as WatchlistIntent)}
            className="w-full bg-[#08090D] border border-[#1E2330] rounded-sm px-2 py-1 text-[11px] font-mono text-slate-200 focus:outline-none focus:border-[#7C5CFF]"
          >
            <option value="AVOID_LOSS">Avoid Loss (Protect)</option>
            <option value="EXIT_WATCH">Exit Watch</option>
            <option value="TRACK_ENTRY">Track Entry</option>
          </select>
        </div>

        <div className="w-36">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">
            <span>Floor ($)</span>
            <button
              type="button"
              onClick={quickSuggestFloor}
              className="text-[#C4B5FD] hover:underline"
              title="Set floor 8% below current price"
            >
              -8%
            </button>
          </div>
          <input
            type="number"
            step="any"
            min="0"
            value={floorInput}
            onChange={(e) => setFloorInput(e.target.value)}
            placeholder={currentPriceUsd > 0 ? String(Number((currentPriceUsd * 0.92).toPrecision(4))) : 'Optional'}
            className="w-full bg-[#08090D] border border-[#1E2330] rounded-sm px-2 py-1 text-[11px] font-mono text-slate-200 tabular-nums focus:outline-none focus:border-[#7C5CFF]"
          />
        </div>

        <div className="w-24">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">
            Max Dump %
          </div>
          <input
            type="number"
            min={20}
            max={95}
            value={maxDumpInput}
            onChange={(e) => setMaxDumpInput(e.target.value)}
            className="w-full bg-[#08090D] border border-[#1E2330] rounded-sm px-2 py-1 text-[11px] font-mono text-slate-200 tabular-nums focus:outline-none focus:border-[#7C5CFF]"
          />
        </div>

        <div className="flex-1 min-w-[160px]">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">
            Loss-Avoidance Note
          </div>
          <input
            type="text"
            maxLength={140}
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="e.g. Exit if dump risk >60% or support fails"
            className="w-full bg-[#08090D] border border-[#1E2330] rounded-sm px-2 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-[#7C5CFF]"
          />
        </div>

        <button
          type="submit"
          className="px-3 py-1 rounded-sm bg-[#7C5CFF] hover:bg-[#6D4AFF] text-white font-mono text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          {existingCurrent ? <BookmarkCheck className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
          <span>{existingCurrent ? `Update ${currentSymbol}` : `Add ${currentSymbol}`}</span>
        </button>
      </form>

      {/* Add Any Coin by Address or Symbol */}
      <form onSubmit={handleAddCustomCoin} className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={customInput}
          onChange={(e) => {
            setCustomInput(e.target.value);
            if (customError) setCustomError(null);
          }}
          placeholder="Add any coin by Solana CA or scanned symbol (e.g. BONK, PEPEX)..."
          className="flex-1 min-w-[220px] bg-[#0C0E14] border border-[#1E2330] rounded-sm px-2.5 py-1 text-[11px] font-mono text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-[#7C5CFF]"
        />
        <button
          type="submit"
          disabled={addingCustom || !customInput.trim()}
          className="px-2.5 py-1 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#7C5CFF]/60 text-slate-200 font-mono text-[11px] inline-flex items-center gap-1 disabled:opacity-50 whitespace-nowrap"
        >
          <Plus className="w-3 h-3 text-[#00E599]" />
          <span>{addingCustom ? 'Resolving...' : 'Add Coin'}</span>
        </button>
        {customError && (
          <span className="text-[11px] font-mono text-[#FF8599]">{customError}</span>
        )}
      </form>

      {/* Watchlist Items */}
      {watchlist.length === 0 ? (
        <div className="p-4 rounded-sm border border-[#1E2330] bg-[#0C0E14] text-center text-slate-400 font-mono text-[11px]">
          No coins in your loss-guard watchlist yet. Add <strong className="text-slate-200">{currentSymbol}</strong> above or paste any Solana CA to monitor floor price, pre-dump risk, and exit signals.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
          {watchlist.map((item) => {
            const isCurrent = item.address === currentAddress;
            const scanMatch = scannerMap.get(item.address);
            const liveData = isCurrent
              ? {
                  price_usd: currentPriceUsd,
                  price_change_1h: currentChange1h,
                  pre_dump_risk_pct: currentLiveSignal?.pre_dump.risk_pct,
                  pre_dump_level: currentLiveSignal?.pre_dump.level,
                  live_signal: currentLiveSignal?.signal,
                  risk_score: currentRiskScore,
                }
              : scanMatch
              ? {
                  price_usd: scanMatch.price_usd,
                  price_change_1h: scanMatch.price_change_1h,
                  pre_dump_risk_pct: scanMatch.pre_dump_risk_pct,
                  pre_dump_level: scanMatch.pre_dump_level,
                  live_signal: scanMatch.live_signal,
                  risk_score: scanMatch.risk_score,
                }
              : undefined;

            const alert = evaluateWatchlistLossAlert(item, liveData);
            const cardBorder =
              alert.severity === 'LOSS_ALERT'
                ? 'border-[#FF4D6A]/65 bg-[#FF4D6A]/10'
                : alert.severity === 'CAUTION'
                ? 'border-amber-500/55 bg-amber-500/10'
                : isCurrent
                ? 'border-[#7C5CFF]/55 bg-[#12151E]'
                : 'border-[#1E2330] bg-[#0C0E14]';

            return (
              <div
                key={item.address}
                className={`p-2.5 rounded-sm border flex flex-col justify-between gap-2 ${cardBorder}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectToken(item.address)}
                    className="text-left min-w-0 group"
                    title={`Open ${item.symbol} chart & live analysis`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="font-display font-bold text-slate-100 group-hover:text-[#C4B5FD] truncate">
                        {item.symbol}
                      </span>
                      <span className="text-[9px] font-mono px-1 py-0.2 rounded-sm border border-[#1E2330] bg-[#08090D] text-slate-300">
                        {INTENT_LABEL[item.intent]}
                      </span>
                      <ExternalLink className="w-3 h-3 text-slate-500 group-hover:text-[#C4B5FD] shrink-0" />
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 truncate">
                      {item.address.slice(0, 6)}...{item.address.slice(-4)} · Entry{' '}
                      {formatPrice(item.added_price_usd)}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemove(item.address)}
                    className="p-1 rounded-sm text-slate-400 hover:text-[#FF8599] hover:bg-[#1A1F2E] transition-colors shrink-0"
                    title={`Remove ${item.symbol} from watchlist`}
                    aria-label={`Remove ${item.symbol} from watchlist`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Live Telemetry & Thresholds */}
                <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px] tabular-nums bg-[#08090D]/80 p-1.5 rounded-sm border border-white/5">
                  <div>
                    <div className="text-slate-500">Price</div>
                    <div className="text-slate-100 font-semibold">
                      {liveData?.price_usd ? formatPrice(liveData.price_usd) : 'Open to sync'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Since Add</div>
                    <div
                      className={`font-semibold ${
                        alert.pnl_since_added_pct === null
                          ? 'text-slate-400'
                          : alert.pnl_since_added_pct >= 0
                          ? 'text-[#00E599]'
                          : 'text-[#FF4D6A]'
                      }`}
                    >
                      {alert.pnl_since_added_pct !== null
                        ? `${alert.pnl_since_added_pct >= 0 ? '+' : ''}${alert.pnl_since_added_pct.toFixed(1)}%`
                        : '--'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Dump Risk</div>
                    <div
                      className={`font-semibold ${
                        (liveData?.pre_dump_risk_pct ?? 0) >= (item.max_dump_risk_pct ?? 60)
                          ? 'text-[#FF4D6A]'
                          : 'text-slate-200'
                      }`}
                    >
                      {typeof liveData?.pre_dump_risk_pct === 'number'
                        ? `${liveData.pre_dump_risk_pct}%`
                        : `Guard ${item.max_dump_risk_pct ?? 60}%`}
                    </div>
                  </div>
                </div>

                {/* Floor / Note / Loss Warning */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400 tabular-nums">
                    <span>
                      Floor: <strong className="text-slate-200">{item.floor_price_usd ? formatPrice(item.floor_price_usd) : 'None'}</strong>
                    </span>
                    {liveData?.live_signal && (
                      <span
                        className={`font-semibold ${
                          liveData.live_signal === 'BUY'
                            ? 'text-[#00E599]'
                            : liveData.live_signal === 'SELL' || liveData.live_signal === 'DUMP RISK'
                            ? 'text-[#FF4D6A]'
                            : 'text-amber-300'
                        }`}
                      >
                        {liveData.live_signal}
                      </span>
                    )}
                  </div>

                  {item.note && (
                    <div className="text-[10px] text-slate-300 truncate" title={item.note}>
                      {item.note}
                    </div>
                  )}

                  {alert.triggered && (
                    <div className="flex items-center gap-1 text-[10px] font-mono font-semibold text-[#FF8599]">
                      {alert.severity === 'LOSS_ALERT' ? (
                        <ShieldAlert className="w-3 h-3 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-3 h-3 text-amber-300 shrink-0" />
                      )}
                      <span className="truncate" title={alert.reasons.join(' · ')}>
                        {alert.reasons.join(' · ')}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
