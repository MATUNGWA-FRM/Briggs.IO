import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookmarkCheck,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Eye,
  Globe,
  MessageSquare,
  Network,
  Radio,
  Users,
  X,
} from 'lucide-react';
import type { BubbleMapNode, BubbleMapPayload } from '../server/graph/bubbleMapBuilder';
import type { WorkspaceTabId } from '../shared/layoutConfig';
import type {
  HolderIntelligence,
  LiveSignalState,
  ScannerTokenSummary,
  SocialIntelligence,
  SocialMentionEvent,
} from '../shared/types';
import { evaluateWatchlistLossAlert, type WatchlistItem } from '../shared/watchlistConfig';
import { BubbleMap2D } from './BubbleMap2D';
import { BubbleMap3D } from './BubbleMap3D';
import { HoldersIntelligencePanel } from './HoldersIntelligencePanel';
import { LiveSocialTracker } from './LiveSocialTracker';
import { WatchlistPanel } from './WatchlistPanel';

export type BottomUtilityId =
  | 'WATCHLIST'
  | 'HOLDERS'
  | 'SOCIAL_TRACKER'
  | 'LIVE_TWEETS'
  | 'REDDIT_POSTS'
  | 'BUBBLE_2D'
  | 'BUBBLE_3D';

interface BottomUtilityBarProps {
  address: string;
  symbol: string;
  name: string;
  priceUsd: number;
  priceChange1h: number;
  riskScore: number;
  liveSignal?: LiveSignalState;
  scannerTokens: ScannerTokenSummary[];
  watchlist: WatchlistItem[];
  onAddOrUpdateWatchlist: (item: WatchlistItem) => void;
  onRemoveWatchlist: (address: string) => void;
  onSelectToken: (address: string) => void;
  holders: HolderIntelligence;
  bubbleMap: BubbleMapPayload;
  selectedWallet: BubbleMapNode | null;
  onSelectWallet: (w: BubbleMapNode | null) => void;
  social: SocialIntelligence;
  socialEvents: SocialMentionEvent[];
  socialStreaming: boolean;
  onToggleSocialStreaming: () => void;
  onRefreshSocial: () => void;
  socialLoading: boolean;
  streaming: boolean;
  onOpenWorkspaceTab: (tabId: WorkspaceTabId) => void;
}

export const BottomUtilityBar: React.FC<BottomUtilityBarProps> = ({
  address,
  symbol,
  name,
  priceUsd,
  priceChange1h,
  riskScore,
  liveSignal,
  scannerTokens,
  watchlist,
  onAddOrUpdateWatchlist,
  onRemoveWatchlist,
  onSelectToken,
  holders,
  bubbleMap,
  selectedWallet,
  onSelectWallet,
  social,
  socialEvents,
  socialStreaming,
  onToggleSocialStreaming,
  onRefreshSocial,
  socialLoading,
  streaming,
  onOpenWorkspaceTab,
}) => {
  const [activeUtility, setActiveUtility] = useState<BottomUtilityId | null>(null);

  const tweetCount = socialEvents.filter((e) => e.platform === 'x').length;
  const redditCount = socialEvents.filter((e) => e.platform === 'reddit').length;
  const isCurrentWatched = watchlist.some((w) => w.address === address);

  const watchlistAlertCount = useMemo(() => {
    const byAddr = new Map<string, ScannerTokenSummary>();
    for (const t of scannerTokens) byAddr.set(t.address, t);
    let count = 0;
    for (const item of watchlist) {
      const scanMatch = byAddr.get(item.address);
      const liveData =
        item.address === address
          ? {
              price_usd: priceUsd,
              price_change_1h: priceChange1h,
              pre_dump_risk_pct: liveSignal?.pre_dump.risk_pct,
              pre_dump_level: liveSignal?.pre_dump.level,
              live_signal: liveSignal?.signal,
              risk_score: riskScore,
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
      if (evaluateWatchlistLossAlert(item, liveData).severity === 'LOSS_ALERT') {
        count++;
      }
    }
    return count;
  }, [watchlist, scannerTokens, address, priceUsd, priceChange1h, liveSignal, riskScore]);

  const toggleUtility = (id: BottomUtilityId) => {
    setActiveUtility((prev) => (prev === id ? null : id));
  };

  const handleQuickToggleWatchCurrent = () => {
    if (isCurrentWatched) {
      onRemoveWatchlist(address);
    } else {
      onAddOrUpdateWatchlist({
        address,
        symbol,
        name,
        added_at_ms: Date.now(),
        added_price_usd: priceUsd,
        floor_price_usd: priceUsd > 0 ? Number((priceUsd * 0.92).toPrecision(5)) : undefined,
        max_dump_risk_pct: 60,
        intent: 'AVOID_LOSS',
        note: 'Loss-guard watch (-8% floor / 60% dump limit)',
      });
    }
  };

  const tabForUtility = (id: BottomUtilityId): WorkspaceTabId | null => {
    if (id === 'WATCHLIST') return null;
    if (id === 'HOLDERS') return 'HOLDERS';
    if (id === 'BUBBLE_2D') return 'BUBBLE_2D';
    if (id === 'BUBBLE_3D') return 'BUBBLE_3D';
    return 'SOCIAL_TRACKER';
  };

  const utilityTitle = (id: BottomUtilityId): string => {
    switch (id) {
      case 'WATCHLIST':
        return `Loss-Guard Watchlist (${watchlist.length} watched${
          watchlistAlertCount > 0 ? ` · ${watchlistAlertCount} active alert${watchlistAlertCount > 1 ? 's' : ''}` : ''
        })`;
      case 'HOLDERS':
        return `${symbol} · Holders & Bubble Map (${holders.holder_count.toLocaleString()} holders)`;
      case 'SOCIAL_TRACKER':
        return `${symbol} · Live Social Media Tracker`;
      case 'LIVE_TWEETS':
        return `${symbol} · Live Tweets (X)`;
      case 'REDDIT_POSTS':
        return `${symbol} · Coin-Related Reddit Posts`;
      case 'BUBBLE_2D':
        return `${symbol} · 2D Holder Relationship Map`;
      case 'BUBBLE_3D':
        return `${symbol} · 3D Holder Topology`;
    }
  };

  const workspaceTab = activeUtility ? tabForUtility(activeUtility) : null;

  return (
    <div data-tutorial-target="bottom-utility-bar" className="shrink-0 relative z-30">
      {/* Expandable Bottom Utility Drawer */}
      {activeUtility && (
        <div className="border-t border-[#7C5CFF]/50 bg-[#08090D] shadow-2xl flex flex-col max-h-[46vh]">
          <div className="px-3 py-1.5 border-b border-[#1E2330] bg-[#0C0E14] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  activeUtility === 'WATCHLIST' && watchlistAlertCount > 0
                    ? 'bg-[#FF4D6A] animate-pulse'
                    : 'bg-[#00E599]'
                }`}
              />
              <span className="font-display text-xs font-semibold text-slate-100 truncate">
                {utilityTitle(activeUtility)}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {workspaceTab && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenWorkspaceTab(workspaceTab);
                    setActiveUtility(null);
                  }}
                  className="px-2 py-0.5 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#7C5CFF]/60 text-[10px] font-mono text-[#C4B5FD] inline-flex items-center gap-1"
                  title="Open in main workspace tab"
                >
                  <span>Open Tab</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveUtility(null)}
                className="p-1 rounded-sm text-slate-400 hover:text-white hover:bg-[#171B26]"
                aria-label="Close utility drawer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5">
            {activeUtility === 'WATCHLIST' && (
              <WatchlistPanel
                currentAddress={address}
                currentSymbol={symbol}
                currentName={name}
                currentPriceUsd={priceUsd}
                currentChange1h={priceChange1h}
                currentRiskScore={riskScore}
                currentLiveSignal={liveSignal}
                scannerTokens={scannerTokens}
                watchlist={watchlist}
                onAddOrUpdate={onAddOrUpdateWatchlist}
                onRemove={onRemoveWatchlist}
                onSelectToken={(addr) => {
                  onSelectToken(addr);
                }}
              />
            )}

            {activeUtility === 'HOLDERS' && (
              <HoldersIntelligencePanel
                holders={holders}
                bubbleMap={bubbleMap}
                selectedWallet={selectedWallet}
                onSelectWallet={onSelectWallet}
              />
            )}

            {activeUtility === 'SOCIAL_TRACKER' && (
              <LiveSocialTracker
                symbol={symbol}
                events={socialEvents}
                social={social}
                streaming={streaming && socialStreaming}
                onToggleStreaming={onToggleSocialStreaming}
                onRefresh={onRefreshSocial}
                loading={socialLoading}
                initialPlatformFilter="ALL"
              />
            )}

            {activeUtility === 'LIVE_TWEETS' && (
              <LiveSocialTracker
                symbol={symbol}
                events={socialEvents}
                social={social}
                streaming={streaming && socialStreaming}
                onToggleStreaming={onToggleSocialStreaming}
                onRefresh={onRefreshSocial}
                loading={socialLoading}
                initialPlatformFilter="x"
              />
            )}

            {activeUtility === 'REDDIT_POSTS' && (
              <LiveSocialTracker
                symbol={symbol}
                events={socialEvents}
                social={social}
                streaming={streaming && socialStreaming}
                onToggleStreaming={onToggleSocialStreaming}
                onRefresh={onRefreshSocial}
                loading={socialLoading}
                initialPlatformFilter="reddit"
              />
            )}

            {activeUtility === 'BUBBLE_2D' && (
              <BubbleMap2D
                graph={bubbleMap}
                selectedWallet={selectedWallet}
                onSelectWallet={onSelectWallet}
              />
            )}

            {activeUtility === 'BUBBLE_3D' && (
              <BubbleMap3D
                graph={bubbleMap}
                selectedWallet={selectedWallet}
                onSelectWallet={onSelectWallet}
              />
            )}
          </div>
        </div>
      )}

      {/* Bottom Utility / Quick-Action Bar */}
      <footer className="h-8 px-2.5 border-t border-[#1E2330] bg-[#0C0E14] flex items-center justify-between gap-2 text-[11px] font-mono overflow-x-auto">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] text-slate-400 pr-1.5 border-r border-[#1E2330] shrink-0">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                streaming ? 'bg-[#00E599] animate-pulse' : 'bg-slate-500'
              }`}
            />
            <span className="text-slate-200 font-semibold">{symbol}</span>
          </span>

          {/* Bottom-Layer Watchlist Drawer Button */}
          <button
            type="button"
            onClick={() => toggleUtility('WATCHLIST')}
            className={`px-2 py-0.5 rounded-sm border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              activeUtility === 'WATCHLIST'
                ? 'border-[#7C5CFF] bg-[#7C5CFF]/20 text-[#C4B5FD]'
                : watchlistAlertCount > 0
                ? 'border-[#FF4D6A]/65 bg-[#FF4D6A]/15 text-[#FF8599]'
                : 'border-[#1E2330] bg-[#08090D] text-slate-200 hover:border-[#7C5CFF]/60 hover:text-white'
            }`}
            title="Open bottom-layer Watchlist to monitor coins and avoid losses"
          >
            <Eye className={`w-3 h-3 ${watchlistAlertCount > 0 ? 'text-[#FF4D6A]' : 'text-[#00E599]'}`} />
            <span>Watchlist</span>
            <span className="text-[10px] text-slate-300 tabular-nums">({watchlist.length})</span>
            {watchlistAlertCount > 0 && (
              <span className="text-[9px] font-bold text-[#FF4D6A] tabular-nums">
                · {watchlistAlertCount} ALERT
              </span>
            )}
            {activeUtility === 'WATCHLIST' ? (
              <ChevronDown className="w-3 h-3" />
            ) : (
              <ChevronUp className="w-3 h-3 text-slate-500" />
            )}
          </button>

          {/* Quick One-Click Watch / Unwatch for Current Coin */}
          <button
            type="button"
            onClick={handleQuickToggleWatchCurrent}
            className={`px-2 py-0.5 rounded-sm border inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
              isCurrentWatched
                ? 'border-[#00E599]/50 bg-[#00E599]/15 text-[#00E599]'
                : 'border-[#1E2330] bg-[#08090D] text-slate-300 hover:border-[#00E599]/50 hover:text-[#00E599]'
            }`}
            title={
              isCurrentWatched
                ? `Remove ${symbol} from loss-guard watchlist`
                : `Add ${symbol} to watchlist (-8% floor & 60% dump guard)`
            }
          >
            {isCurrentWatched ? (
              <BookmarkCheck className="w-3 h-3" />
            ) : (
              <BookmarkPlus className="w-3 h-3" />
            )}
            <span>{isCurrentWatched ? `Watching ${symbol}` : `+ Watch ${symbol}`}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleUtility('HOLDERS')}
            className={`px-2 py-0.5 rounded-sm border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              activeUtility === 'HOLDERS'
                ? 'border-[#7C5CFF] bg-[#7C5CFF]/20 text-[#C4B5FD]'
                : 'border-[#1E2330] bg-[#08090D] text-slate-300 hover:border-[#2C3448] hover:text-white'
            }`}
          >
            <Users className="w-3 h-3 text-[#C4B5FD]" />
            <span>Holders</span>
            <span className="text-[10px] text-slate-400 tabular-nums">
              {holders.holder_count.toLocaleString()} · Top10 {holders.top_10_concentration_pct}%
            </span>
            {activeUtility === 'HOLDERS' ? (
              <ChevronDown className="w-3 h-3" />
            ) : (
              <ChevronUp className="w-3 h-3 text-slate-500" />
            )}
          </button>

          <button
            type="button"
            onClick={() => toggleUtility('SOCIAL_TRACKER')}
            className={`px-2 py-0.5 rounded-sm border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              activeUtility === 'SOCIAL_TRACKER'
                ? 'border-[#7C5CFF] bg-[#7C5CFF]/20 text-[#C4B5FD]'
                : 'border-[#1E2330] bg-[#08090D] text-slate-300 hover:border-[#2C3448] hover:text-white'
            }`}
          >
            <Radio className={`w-3 h-3 ${socialStreaming ? 'text-[#00E599]' : 'text-slate-500'}`} />
            <span>Social Tracker</span>
            <span className="text-[10px] text-[#00E599] tabular-nums">({socialEvents.length})</span>
          </button>

          <button
            type="button"
            onClick={() => toggleUtility('LIVE_TWEETS')}
            className={`px-2 py-0.5 rounded-sm border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              activeUtility === 'LIVE_TWEETS'
                ? 'border-sky-500/70 bg-sky-500/15 text-sky-200'
                : 'border-[#1E2330] bg-[#08090D] text-slate-300 hover:border-sky-500/40 hover:text-white'
            }`}
          >
            <Globe className="w-3 h-3 text-sky-400" />
            <span>Live Tweets</span>
            <span className="text-[10px] text-sky-300 tabular-nums">({tweetCount})</span>
          </button>

          <button
            type="button"
            onClick={() => toggleUtility('REDDIT_POSTS')}
            className={`px-2 py-0.5 rounded-sm border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              activeUtility === 'REDDIT_POSTS'
                ? 'border-orange-500/70 bg-orange-500/15 text-orange-200'
                : 'border-[#1E2330] bg-[#08090D] text-slate-300 hover:border-orange-500/40 hover:text-white'
            }`}
          >
            <MessageSquare className="w-3 h-3 text-orange-400" />
            <span>Reddit Posts</span>
            <span className="text-[10px] text-orange-300 tabular-nums">({redditCount})</span>
          </button>

          <button
            type="button"
            onClick={() => toggleUtility('BUBBLE_2D')}
            className={`hidden md:inline-flex px-2 py-0.5 rounded-sm border items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
              activeUtility === 'BUBBLE_2D'
                ? 'border-[#7C5CFF] bg-[#7C5CFF]/20 text-[#C4B5FD]'
                : 'border-[#1E2330] bg-[#08090D] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Network className="w-3 h-3" />
            <span>2D Map</span>
          </button>

          <button
            type="button"
            onClick={() => toggleUtility('BUBBLE_3D')}
            className={`hidden md:inline-flex px-2 py-0.5 rounded-sm border items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
              activeUtility === 'BUBBLE_3D'
                ? 'border-[#7C5CFF] bg-[#7C5CFF]/20 text-[#C4B5FD]'
                : 'border-[#1E2330] bg-[#08090D] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Network className="w-3 h-3" />
            <span>3D Map</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
