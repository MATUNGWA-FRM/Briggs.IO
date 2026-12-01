import React, { useState } from 'react';
import { ChevronDown, Eye, EyeOff, Trash2, Volume2, VolumeX } from 'lucide-react';
import {
  NOTIFICATION_CHIME_OPTIONS,
  NOTIFICATION_POSITION_OPTIONS,
  type NotificationChimeId,
  type NotificationPosition,
  type NotificationPrefs,
} from '../shared/notificationConfig';
import { playPadreNotificationSound, unlockNotificationAudio } from '../shared/tutorialAudio';

interface NotificationSettingsControlsProps {
  prefs: NotificationPrefs;
  onChangePrefs: (next: NotificationPrefs) => void;
  activeBarCount: number;
  onClearAll?: () => void;
  compact?: boolean;
}

export const NotificationSettingsControls: React.FC<NotificationSettingsControlsProps> = ({
  prefs,
  onChangePrefs,
  activeBarCount,
  onClearAll,
  compact = false,
}) => {
  const [ringtoneOpen, setRingtoneOpen] = useState(false);
  const [positionOpen, setPositionOpen] = useState(false);

  const setPosition = (position: NotificationPosition) => {
    onChangePrefs({ ...prefs, position });
    setPositionOpen(false);
  };

  const toggleEnabled = () => {
    onChangePrefs({ ...prefs, popupsEnabled: !prefs.popupsEnabled });
  };

  const toggleSound = () => {
    unlockNotificationAudio();
    const nextSound = !prefs.soundEnabled;
    onChangePrefs({ ...prefs, soundEnabled: nextSound });
    if (nextSound) {
      playPadreNotificationSound({
        volume: prefs.soundVolume,
        muted: false,
        chimeId: prefs.chimeId,
        bypassThrottle: true,
      });
    }
  };

  const selectChime = (chimeId: NotificationChimeId) => {
    unlockNotificationAudio();
    onChangePrefs({ ...prefs, soundEnabled: true, chimeId });
    playPadreNotificationSound({
      volume: prefs.soundVolume,
      muted: false,
      chimeId,
      bypassThrottle: true,
    });
    setRingtoneOpen(false);
  };

  const activeChimeMeta =
    NOTIFICATION_CHIME_OPTIONS.find((c) => c.id === prefs.chimeId) ??
    NOTIFICATION_CHIME_OPTIONS[0];
  const activePosMeta =
    NOTIFICATION_POSITION_OPTIONS.find((o) => o.id === prefs.position) ??
    NOTIFICATION_POSITION_OPTIONS[3];

  return (
    <div
      data-tutorial-target="alerts-sound-controls"
      className="p-3 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-2.5 text-xs"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-display font-semibold text-slate-100">
            Buy Notification Pop-Up &amp; Bar
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Pop-up shows on screen for <span className="font-mono text-[#00E599]">2.5s</span> (or hide) · stays in Notification Bar for{' '}
            <span className="font-mono text-[#C4B5FD]">2m</span>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleEnabled}
          className={`px-2.5 py-1 rounded-sm border font-mono text-[11px] inline-flex items-center gap-1.5 shrink-0 transition-colors ${
            prefs.popupsEnabled
              ? 'border-[#00E599]/50 bg-[#00E599]/15 text-[#00E599]'
              : 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:text-amber-200'
          }`}
          title={prefs.popupsEnabled ? 'Click to hide on-screen pop-ups' : 'Click to show on-screen pop-ups'}
        >
          {prefs.popupsEnabled ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
          {prefs.popupsEnabled ? 'POP-UP SHOWN' : 'POP-UP HIDDEN'}
        </button>
      </div>

      {/* Padre-Style Notification Chime Volume & Toggle */}
      <div className="pt-2 border-t border-[#1E2330] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSound}
              className={`px-2 py-1 rounded-sm border font-mono text-[11px] inline-flex items-center gap-1.5 transition-colors ${
                prefs.soundEnabled
                  ? 'border-[#7C5CFF]/50 bg-[#7C5CFF]/15 text-[#C4B5FD]'
                  : 'border-[#1E2330] bg-[#0C0E14] text-slate-400'
              }`}
              title="Toggle notification ringtone on buy alerts"
            >
              {prefs.soundEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
              <span>{prefs.soundEnabled ? 'Chime ON' : 'Chime OFF'}</span>
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={prefs.soundVolume}
              disabled={!prefs.soundEnabled}
              onChange={(e) =>
                onChangePrefs({ ...prefs, soundVolume: Number(e.target.value) })
              }
              aria-label="Notification chime volume"
              className="w-20 accent-[#7C5CFF] cursor-pointer disabled:opacity-40"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              unlockNotificationAudio();
              playPadreNotificationSound({
                volume: prefs.soundVolume,
                muted: false,
                chimeId: prefs.chimeId,
                bypassThrottle: true,
              });
            }}
            className="px-2 py-1 rounded-sm border border-[#1E2330] bg-[#0C0E14] hover:border-[#7C5CFF]/50 text-slate-300 hover:text-white font-mono text-[10px]"
          >
            Test Chime
          </button>
        </div>

        {/* 1. Compact Expandable / Collapsible Notification Ringtone Control */}
        <div className="space-y-1.5">
          <button
            type="button"
            aria-expanded={ringtoneOpen}
            onClick={() => setRingtoneOpen((v) => !v)}
            className={`w-full px-2.5 py-1.5 rounded-sm border bg-[#0C0E14] flex items-center justify-between gap-2 text-left transition-colors ${
              ringtoneOpen
                ? 'border-[#7C5CFF]/60 text-slate-100'
                : 'border-[#1E2330] text-slate-300 hover:border-[#2C3448]'
            }`}
          >
            <span className="font-mono text-[11px] truncate">
              <span className="text-slate-400">Notification Ringtone</span>
              <span className="text-slate-500 mx-1.5">—</span>
              <span className="text-[#00E599] font-semibold">{activeChimeMeta.label}</span>
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${
                ringtoneOpen ? 'rotate-180 text-[#C4B5FD]' : ''
              }`}
            />
          </button>

          {ringtoneOpen && (
            <div
              className={`p-1.5 rounded-sm border border-[#1E2330] bg-[#0C0E14] grid ${
                compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'
              } gap-1.5`}
            >
              {NOTIFICATION_CHIME_OPTIONS.map((chime) => {
                const selected = prefs.chimeId === chime.id;
                return (
                  <button
                    key={chime.id}
                    type="button"
                    onClick={() => selectChime(chime.id)}
                    title={chime.desc}
                    className={`px-2 py-1.5 rounded-sm border text-left transition-colors ${
                      selected
                        ? 'border-[#00E599]/60 bg-[#00E599]/12 text-[#00E599]'
                        : 'border-[#1E2330] bg-[#08090D] text-slate-300 hover:border-[#2C3448]'
                    }`}
                  >
                    <div className="font-mono text-[11px] font-semibold truncate">
                      {chime.label}
                    </div>
                    {!compact && (
                      <div className="text-[9px] text-slate-400 truncate mt-0.5">
                        {chime.desc}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 2. Compact Expandable / Collapsible Popup Screen Position Control */}
      <div className="space-y-1.5">
        <button
          type="button"
          aria-expanded={positionOpen}
          onClick={() => setPositionOpen((v) => !v)}
          className={`w-full px-2.5 py-1.5 rounded-sm border bg-[#0C0E14] flex items-center justify-between gap-2 text-left transition-colors ${
            positionOpen
              ? 'border-[#7C5CFF]/60 text-slate-100'
              : 'border-[#1E2330] text-slate-300 hover:border-[#2C3448]'
          }`}
        >
          <span className="font-mono text-[11px] truncate">
            <span className="text-slate-400">Popup Position</span>
            <span className="text-slate-500 mx-1.5">—</span>
            <span className="text-[#C4B5FD] font-semibold">{activePosMeta.label}</span>
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${
              positionOpen ? 'rotate-180 text-[#C4B5FD]' : ''
            }`}
          />
        </button>

        {positionOpen && (
          <div className={`p-1.5 rounded-sm border border-[#1E2330] bg-[#0C0E14] grid grid-cols-2 gap-1.5 ${compact ? '' : 'sm:max-w-sm'}`}>
            {NOTIFICATION_POSITION_OPTIONS.map((opt) => {
              const active = prefs.position === opt.id;
              const isTop = opt.id.startsWith('TOP');
              const isLeft = opt.id.endsWith('LEFT');
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPosition(opt.id)}
                  className={`px-2.5 py-1.5 rounded-sm border text-left transition-colors flex items-center justify-between gap-2 ${
                    active
                      ? 'border-[#7C5CFF]/60 bg-[#7C5CFF]/20 text-[#C4B5FD]'
                      : 'border-[#1E2330] bg-[#08090D] text-slate-300 hover:border-[#2C3448]'
                  }`}
                >
                  <span className="font-mono text-[11px] font-medium">{opt.label}</span>
                  {/* Mini Screen Corner Visual Indicator */}
                  <span
                    className="w-6 h-4 rounded-[2px] border border-[#282F42] bg-[#07080C] relative shrink-0"
                    aria-hidden="true"
                  >
                    <span
                      className={`absolute w-2 h-1 rounded-[1px] ${
                        active ? 'bg-[#00E599]' : 'bg-slate-500'
                      } ${isTop ? 'top-0.5' : 'bottom-0.5'} ${isLeft ? 'left-0.5' : 'right-0.5'}`}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {onClearAll && activeBarCount > 0 && (
        <div className="pt-2 border-t border-[#1E2330] flex items-center justify-between text-[11px]">
          <span className="font-mono text-slate-400">
            Active in 2m bar: <strong className="text-slate-200">{activeBarCount}</strong>
          </span>
          <button
            type="button"
            onClick={onClearAll}
            className="px-2 py-1 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#FF4D6A]/50 text-slate-300 hover:text-[#FF4D6A] font-mono inline-flex items-center gap-1 transition-colors"
          >
            <Trash2 className="w-3 h-3" />
            Clear 2m Bar
          </button>
        </div>
      )}
    </div>
  );
};
