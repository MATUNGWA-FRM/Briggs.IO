import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BellRing,
  EyeOff,
  Flame,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  BUY_NOTIFICATION_TTL_MS,
  BUY_POPUP_TTL_MS,
  dismissPopupNotificationById,
  getActivePopupNotifications,
  pruneExpiredBuyNotifications,
  removeBuyNotificationById,
  type BriggNotificationCategory,
  type BuyNotificationItem,
  type NotificationNavTarget,
  type NotificationPosition,
  type NotificationSeverity,
} from '../shared/notificationConfig';

export {
  BUY_NOTIFICATION_TTL_MS,
  BUY_POPUP_TTL_MS,
  dismissPopupNotificationById,
  getActivePopupNotifications,
  pruneExpiredBuyNotifications,
  removeBuyNotificationById,
  type BuyNotificationItem,
};

interface BuyNotificationStackProps {
  notifications: BuyNotificationItem[];
  nowMs: number;
  enabled: boolean;
  position: NotificationPosition;
  maxVisible?: number;
  displayDurationMs?: number;
  onDismissPopup: (id: string) => void;
  onHideAllPopups: () => void;
  onDelete: (id: string) => void;
  onOpenNotificationBar: () => void;
  onSelectToken: (address: string) => void;
  onNavigate?: (target: NotificationNavTarget, address: string) => void;
}

const POSITION_CLASSES: Record<NotificationPosition, string> = {
  TOP_LEFT: 'top-14 left-3',
  TOP_CENTER: 'top-14 left-1/2 -translate-x-1/2',
  TOP_RIGHT: 'top-14 right-3',
  BOTTOM_LEFT: 'bottom-8 left-3',
  BOTTOM_CENTER: 'bottom-8 left-1/2 -translate-x-1/2',
  BOTTOM_RIGHT: 'bottom-8 right-3',
};

const CATEGORY_SHORT_LABEL: Record<BriggNotificationCategory, string> = {
  TOKEN_DISCOVERY: 'Discovery',
  ML_AI_SIGNALS: 'AI / ML',
  PRICE_MOVEMENT: 'Price',
  LIQUIDITY_CHANGES: 'Liquidity',
  WHALE_ACTIVITY: 'Whale Flow',
  RISK_WARNINGS: 'Risk Alert',
  SCAM_RUG_DETECTION: 'Rug Hazard',
  WATCHLIST_ALERTS: 'Watchlist',
  TRADING_EVENTS: 'Orderflow',
};

function getSeverityStyle(severity: NotificationSeverity | undefined): {
  border: string;
  accentText: string;
  barColor: string;
  label: string;
} {
  switch (severity) {
    case 'CRITICAL':
      return {
        border: 'border-[#FF4D6A]/65',
        accentText: 'text-[#FF4D6A]',
        barColor: 'bg-[#FF4D6A]',
        label: 'CRITICAL',
      };
    case 'WARNING':
      return {
        border: 'border-amber-500/60',
        accentText: 'text-amber-300',
        barColor: 'bg-amber-400',
        label: 'WARN',
      };
    case 'INFO':
      return {
        border: 'border-[#7C5CFF]/55',
        accentText: 'text-[#C4B5FD]',
        barColor: 'bg-[#7C5CFF]',
        label: 'INFO',
      };
    case 'OPPORTUNITY':
    default:
      return {
        border: 'border-[#00E599]/55',
        accentText: 'text-[#00E599]',
        barColor: 'bg-[#00E599]',
        label: 'SIGNAL',
      };
  }
}

function renderCategoryIcon(category?: BriggNotificationCategory, severity?: NotificationSeverity) {
  if (severity === 'CRITICAL' || category === 'SCAM_RUG_DETECTION') {
    return <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-[#FF4D6A]" />;
  }
  if (severity === 'WARNING' || category === 'RISK_WARNINGS') {
    return <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-300" />;
  }
  if (category === 'ML_AI_SIGNALS') {
    return <Sparkles className="w-3.5 h-3.5 shrink-0 text-[#C4B5FD]" />;
  }
  if (category === 'TOKEN_DISCOVERY') {
    return <Flame className="w-3.5 h-3.5 shrink-0 text-[#00E599]" />;
  }
  if (category === 'WHALE_ACTIVITY' || category === 'LIQUIDITY_CHANGES' || category === 'PRICE_MOVEMENT') {
    return <Activity className="w-3.5 h-3.5 shrink-0 text-sky-300" />;
  }
  return <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[#00E599]" />;
}

export const BuyNotificationStack: React.FC<BuyNotificationStackProps> = ({
  notifications,
  nowMs,
  enabled,
  position,
  maxVisible = 3,
  displayDurationMs = BUY_POPUP_TTL_MS,
  onDismissPopup,
  onHideAllPopups,
  onDelete,
  onOpenNotificationBar,
  onSelectToken,
  onNavigate,
}) => {
  if (!enabled) return null;

  const allActivePopups = getActivePopupNotifications(notifications, nowMs);
  const clampedMax = Math.max(1, Math.min(5, Math.round(maxVisible)));
  const activePopups = allActivePopups.slice(0, clampedMax);
  if (activePopups.length === 0) return null;

  const overflowCount = Math.max(0, allActivePopups.length - activePopups.length);
  const isTop = position.startsWith('TOP');
  const safeDurationMs = Math.max(1_000, displayDurationMs);

  const handleCardNavigate = (n: BuyNotificationItem) => {
    const target: NotificationNavTarget = n.nav_target || 'TOKEN';
    if (onNavigate) {
      onNavigate(target, n.address);
    } else if (target === 'ALERTS') {
      onOpenNotificationBar();
    } else {
      onSelectToken(n.address);
    }
  };

  return (
    <div
      data-tutorial-target="buy-popup-toast"
      className={`fixed ${POSITION_CLASSES[position]} z-50 w-80 max-w-[calc(100vw-1.5rem)] flex ${
        isTop ? 'flex-col' : 'flex-col-reverse'
      } gap-1.5 pointer-events-none`}
      role="region"
      aria-label="Live Terminal Notifications"
    >
      {overflowCount > 0 && (
        <button
          type="button"
          onClick={onOpenNotificationBar}
          className="pointer-events-auto px-2.5 py-1 rounded-sm border border-[#282F42] bg-[#0C0E14]/95 hover:border-[#7C5CFF]/60 text-[10px] font-mono text-slate-300 flex items-center justify-between shadow-lg"
        >
          <span>+{overflowCount} additional alerts grouped</span>
          <span className="text-[#C4B5FD]">Open Bar</span>
        </button>
      )}

      {activePopups.map((n) => {
        const remainingPopupMs = Math.max(0, n.popup_expires_at_ms - nowMs);
        const remainingSecLabel = `${(remainingPopupMs / 1000).toFixed(1)}s`;
        const pct = Math.max(0, Math.min(100, (remainingPopupMs / safeDurationMs) * 100));
        const sev = getSeverityStyle(n.severity);
        const categoryText = n.category ? CATEGORY_SHORT_LABEL[n.category] : 'Orderflow';
        const timeStr = new Date(n.created_at_ms).toISOString().slice(11, 19);
        const headline = n.title || `NEW BUY · ${n.symbol}`;
        const summaryMsg =
          n.message ||
          `+$${n.amount_usd.toLocaleString()} @ $${n.price_usd} · ${n.maker_short}`;
        const quickAction =
          n.action_label || (n.nav_target === 'ML_CENTER' ? 'Open ML' : 'Inspect');

        return (
          <div
            key={n.id}
            className={`pointer-events-auto rounded-sm border ${sev.border} bg-[#0C0E14]/95 shadow-2xl overflow-hidden text-xs`}
            role="status"
          >
            <div className="p-2.5 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleCardNavigate(n)}
                  className={`inline-flex items-center gap-1.5 font-mono font-bold ${sev.accentText} hover:underline text-left min-w-0 truncate`}
                  title="Jump to relevant Brigg view"
                >
                  {renderCategoryIcon(n.category, n.severity)}
                  <span className="truncate">{headline}</span>
                </button>

                <div className="flex items-center gap-1 shrink-0 font-mono text-[10px] tabular-nums">
                  <span className={sev.accentText}>{sev.label}</span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-slate-400" title="Remaining on screen">
                    {remainingSecLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDelete(n.id)}
                    className="p-0.5 rounded-sm text-slate-400 hover:text-[#FF4D6A] hover:bg-[#171B26] transition-colors"
                    title="Delete notification"
                    aria-label="Delete buy notification"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDismissPopup(n.id)}
                    className="p-0.5 rounded-sm text-slate-400 hover:text-slate-100 hover:bg-[#171B26] transition-colors"
                    title="Dismiss pop-up (respects Auto-Dismiss Related)"
                    aria-label="Hide buy pop-up"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleCardNavigate(n)}
                className="w-full text-left font-mono text-[11px] text-slate-200 leading-snug line-clamp-2 hover:text-white"
              >
                {summaryMsg}
              </button>

              <div className="flex items-center justify-between font-mono text-[10px] text-slate-400 gap-2 pt-0.5">
                <span className="truncate">
                  {categoryText} · {timeStr}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCardNavigate(n)}
                    className="text-[#00E599] hover:underline"
                  >
                    {quickAction}
                  </button>
                  <button
                    type="button"
                    onClick={onHideAllPopups}
                    className="inline-flex items-center gap-0.5 text-slate-400 hover:text-amber-300"
                    title="Mute future screen pop-ups"
                  >
                    <EyeOff className="w-2.5 h-2.5" />
                    <span>Mute</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenNotificationBar}
                    className="inline-flex items-center gap-0.5 text-[#C4B5FD] hover:underline"
                    title="Open Notification Bar"
                  >
                    <BellRing className="w-2.5 h-2.5" />
                    <span>Bar</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="h-0.5 w-full bg-[#1E2330]">
              <div
                className={`h-full ${sev.barColor} transition-all duration-200 linear`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
