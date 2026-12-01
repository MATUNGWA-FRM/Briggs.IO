import React, { useState } from 'react';
import { ChevronDown, Eye, EyeOff, Trash2, Upload, Volume2, VolumeX } from 'lucide-react';
import {
  BRIGG_NOTIFICATION_CATEGORIES,
  BRIGG_SOUND_EVENTS,
  MAX_CUSTOM_AUDIO_DATA_URL_CHARS,
  NOTIFICATION_CHIME_OPTIONS,
  NOTIFICATION_POSITION_OPTIONS,
  type BriggNotificationCategory,
  type BriggSoundEventKey,
  type NotificationChimeId,
  type NotificationPosition,
  type NotificationPrefs,
  type SoundEffectMode,
} from '../shared/notificationConfig';
import {
  playBriggEventSound,
  playPadreNotificationSound,
  unlockNotificationAudio,
} from '../shared/tutorialAudio';

interface NotificationSettingsControlsProps {
  prefs: NotificationPrefs;
  onChangePrefs: (next: NotificationPrefs) => void;
  activeBarCount: number;
  onClearAll?: () => void;
  compact?: boolean;
  showExtendedBriggControls?: boolean;
}

const DURATION_OPTIONS_MS = [1500, 2500, 4000, 6000, 8000, 10000];
const MAX_VISIBLE_OPTIONS = [1, 2, 3, 4, 5];

export const NotificationSettingsControls: React.FC<NotificationSettingsControlsProps> = ({
  prefs,
  onChangePrefs,
  activeBarCount,
  onClearAll,
  compact = false,
  showExtendedBriggControls = !compact,
}) => {
  const [ringtoneOpen, setRingtoneOpen] = useState(false);
  const [positionOpen, setPositionOpen] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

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
    onChangePrefs({
      ...prefs,
      soundEnabled: true,
      chimeId,
      eventSounds: {
        ...prefs.eventSounds,
        BUY_SIGNAL: {
          ...(prefs.eventSounds?.BUY_SIGNAL || { mode: 'BRIGG_DEFAULT', chimeId }),
          mode: 'BRIGG_DEFAULT',
          chimeId,
        },
      },
    });
    playPadreNotificationSound({
      volume: prefs.soundVolume,
      muted: false,
      chimeId,
      bypassThrottle: true,
    });
    setRingtoneOpen(false);
  };

  const toggleCategory = (catId: BriggNotificationCategory) => {
    onChangePrefs({
      ...prefs,
      categories: {
        ...prefs.categories,
        [catId]: !prefs.categories[catId],
      },
    });
  };

  const updateEventSound = (
    eventKey: BriggSoundEventKey,
    patch: Partial<NotificationPrefs['eventSounds'][BriggSoundEventKey]>
  ) => {
    onChangePrefs({
      ...prefs,
      eventSounds: {
        ...prefs.eventSounds,
        [eventKey]: {
          ...prefs.eventSounds[eventKey],
          ...patch,
        },
      },
    });
  };

  const handleCustomAudioUpload = (eventKey: BriggSoundEventKey, file: File | null) => {
    setUploadError(null);
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
      setUploadError('Please select a valid audio file (.mp3, .wav, .ogg, .webm).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result.startsWith('data:audio/') || result.length > MAX_CUSTOM_AUDIO_DATA_URL_CHARS) {
        setUploadError('Audio clip must be under 400 KB for reliable offline terminal storage.');
        return;
      }
      unlockNotificationAudio();
      const nextPrefs: NotificationPrefs = {
        ...prefs,
        soundEnabled: true,
        eventSounds: {
          ...prefs.eventSounds,
          [eventKey]: {
            ...prefs.eventSounds[eventKey],
            mode: 'CUSTOM',
            customAudioUrl: result,
            customFileName: file.name.slice(0, 60),
          },
        },
      };
      onChangePrefs(nextPrefs);
      playBriggEventSound({ prefs: nextPrefs, eventKey, bypassThrottle: true });
    };
    reader.readAsDataURL(file);
  };

  const activeChimeMeta =
    NOTIFICATION_CHIME_OPTIONS.find((c) => c.id === prefs.chimeId) ??
    NOTIFICATION_CHIME_OPTIONS[0];
  const activePosMeta =
    NOTIFICATION_POSITION_OPTIONS.find((o) => o.id === prefs.position) ??
    NOTIFICATION_POSITION_OPTIONS[NOTIFICATION_POSITION_OPTIONS.length - 1];

  const enabledCategoryCount = BRIGG_NOTIFICATION_CATEGORIES.filter(
    (c) => prefs.categories?.[c.id] ?? true
  ).length;

  return (
    <div data-tutorial-target="alerts-sound-controls" className="space-y-3 text-xs">
      {/* Core Global Toggle, Volume, Compact Ringtone & 6-Position Dropdown */}
      <div className="p-3 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="font-display font-semibold text-slate-100">
              Brigg Notification Pop-Ups &amp; 2m Bar
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
              On-screen for <span className="font-mono text-[#00E599]">{(prefs.displayDurationMs / 1000).toFixed(1)}s</span> · max{' '}
              <span className="font-mono text-slate-200">{prefs.maxVisible}</span> visible · stays in Notification Bar for{' '}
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
            title={prefs.popupsEnabled ? 'Disable global notification pop-ups' : 'Enable global notification pop-ups'}
          >
            {prefs.popupsEnabled ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            {prefs.popupsEnabled ? 'POP-UP SHOWN' : 'POP-UP HIDDEN'}
          </button>
        </div>

        {/* Display Behavior Strip: Max Visible · Duration · Auto-Dismiss Related */}
        <div className="pt-2 border-t border-[#1E2330] grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[10px]">
          <div className="px-2 py-1.5 rounded-sm border border-[#1E2330] bg-[#0C0E14] flex items-center justify-between gap-2">
            <span className="text-slate-400 font-sans text-[11px]">Max Visible</span>
            <div className="flex items-center gap-0.5">
              {MAX_VISIBLE_OPTIONS.map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => onChangePrefs({ ...prefs, maxVisible: count })}
                  className={`px-1.5 py-0.5 rounded-sm transition-colors ${
                    prefs.maxVisible === count
                      ? 'bg-[#7C5CFF]/25 text-[#C4B5FD] font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {count}
                </button>
              ))}
            </div>
          </div>

          <div className="px-2 py-1.5 rounded-sm border border-[#1E2330] bg-[#0C0E14] flex items-center justify-between gap-2">
            <label htmlFor="brigg-notif-duration" className="text-slate-400 font-sans text-[11px]">
              Duration
            </label>
            <select
              id="brigg-notif-duration"
              value={prefs.displayDurationMs}
              onChange={(e) =>
                onChangePrefs({ ...prefs, displayDurationMs: Number(e.target.value) })
              }
              className="bg-[#08090D] border border-[#1E2330] rounded-sm px-1.5 py-0.5 text-slate-200 tabular-nums"
            >
              {DURATION_OPTIONS_MS.map((ms) => (
                <option key={ms} value={ms}>
                  {(ms / 1000).toFixed(1)}s
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() =>
              onChangePrefs({ ...prefs, autoDismissRelated: !prefs.autoDismissRelated })
            }
            className={`px-2 py-1.5 rounded-sm border flex items-center justify-between gap-2 transition-colors ${
              prefs.autoDismissRelated
                ? 'border-[#00E599]/40 bg-[#00E599]/8 text-slate-200'
                : 'border-[#1E2330] bg-[#0C0E14] text-slate-400'
            }`}
            title="Dismissing one alert automatically clears related toasts for the same token or category"
          >
            <span className="font-sans text-[11px]">Dismiss Related</span>
            <span
              className={`font-semibold ${
                prefs.autoDismissRelated ? 'text-[#00E599]' : 'text-slate-500'
              }`}
            >
              {prefs.autoDismissRelated ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>

        {/* Master Audio Volume & Test */}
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
                title="Mute or unmute all notification sound effects"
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
                aria-label="Notification master volume"
                className="w-24 accent-[#7C5CFF] cursor-pointer disabled:opacity-40"
              />
              <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                {Math.round(prefs.soundVolume * 100)}%
              </span>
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

          {/* Compact Expandable / Collapsible Notification Ringtone Control */}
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

        {/* Compact Expandable / Collapsible 6-Position Popup Screen Placement Control */}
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
            <div className="p-1.5 rounded-sm border border-[#1E2330] bg-[#0C0E14] grid grid-cols-3 gap-1.5">
              {NOTIFICATION_POSITION_OPTIONS.map((opt) => {
                const active = prefs.position === opt.id;
                const isTop = opt.id.startsWith('TOP');
                const horizClass = opt.id.endsWith('LEFT')
                  ? 'left-0.5'
                  : opt.id.endsWith('CENTER')
                  ? 'left-1/2 -translate-x-1/2'
                  : 'right-0.5';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPosition(opt.id)}
                    className={`px-2 py-1.5 rounded-sm border text-left transition-colors flex items-center justify-between gap-1.5 ${
                      active
                        ? 'border-[#7C5CFF]/60 bg-[#7C5CFF]/20 text-[#C4B5FD]'
                        : 'border-[#1E2330] bg-[#08090D] text-slate-300 hover:border-[#2C3448]'
                    }`}
                  >
                    <span className="font-mono text-[10px] font-medium truncate">{opt.label}</span>
                    <span
                      className="w-5 h-3.5 rounded-[2px] border border-[#282F42] bg-[#07080C] relative shrink-0"
                      aria-hidden="true"
                    >
                      <span
                        className={`absolute w-1.5 h-1 rounded-[1px] ${
                          active ? 'bg-[#00E599]' : 'bg-slate-500'
                        } ${isTop ? 'top-0.5' : 'bottom-0.5'} ${horizClass}`}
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

      {/* Brigg-Specific Notification Categories & Per-Event Sound Studio (full view inside Settings -> Alerts) */}
      {showExtendedBriggControls && (
        <>
          <div className="p-3.5 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="font-display font-semibold text-slate-100">
                  Brigg Alert Categories
                </h4>
                <p className="text-[11px] text-slate-400">
                  Choose which Brigg workflow signals trigger screen pop-ups ({enabledCategoryCount}/{BRIGG_NOTIFICATION_CATEGORIES.length} active).
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const allOn = enabledCategoryCount === BRIGG_NOTIFICATION_CATEGORIES.length;
                  const nextCats = { ...prefs.categories };
                  for (const c of BRIGG_NOTIFICATION_CATEGORIES) {
                    nextCats[c.id] = !allOn;
                  }
                  onChangePrefs({ ...prefs, categories: nextCats });
                }}
                className="px-2 py-1 rounded-sm border border-[#1E2330] bg-[#0C0E14] hover:border-[#7C5CFF]/50 font-mono text-[10px] text-slate-300 shrink-0"
              >
                {enabledCategoryCount === BRIGG_NOTIFICATION_CATEGORIES.length ? 'Disable All' : 'Enable All'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              {BRIGG_NOTIFICATION_CATEGORIES.map((cat) => {
                const active = prefs.categories?.[cat.id] ?? true;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    title={cat.desc}
                    className={`px-2.5 py-2 rounded-sm border text-left transition-colors flex items-center justify-between gap-2 ${
                      active
                        ? 'border-[#00E599]/40 bg-[#00E599]/8 text-slate-100'
                        : 'border-[#1E2330] bg-[#0C0E14] text-slate-400'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-[11px] truncate">{cat.label}</div>
                      <div className="text-[9px] text-slate-400 truncate">{cat.desc}</div>
                    </div>
                    <span
                      className={`font-mono text-[10px] font-semibold shrink-0 ${
                        active ? 'text-[#00E599]' : 'text-slate-500'
                      }`}
                    >
                      {active ? 'ON' : 'OFF'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-3.5 rounded-sm border border-[#1E2330] bg-[#08090D] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-display font-semibold text-slate-100">
                  Per-Event Sound Effects
                </h4>
                <p className="text-[11px] text-slate-400">
                  Assign None, a Brigg built-in tone, or a custom audio clip (&le;400 KB) to each Brigg event.
                </p>
              </div>
              {uploadError && (
                <span className="font-mono text-[10px] text-[#FF4D6A]">{uploadError}</span>
              )}
            </div>

            <div className="divide-y divide-[#1E2330]/70 border border-[#1E2330] rounded-sm bg-[#0C0E14]">
              {BRIGG_SOUND_EVENTS.map((ev) => {
                const pref = prefs.eventSounds?.[ev.key] ?? {
                  mode: 'BRIGG_DEFAULT' as SoundEffectMode,
                  chimeId: ev.defaultChimeId,
                };
                return (
                  <div
                    key={ev.key}
                    className="px-2.5 py-2 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-[140px]">
                      <div className="font-medium text-slate-100 text-[11px]">{ev.label}</div>
                      {pref.mode === 'CUSTOM' && pref.customFileName && (
                        <div className="font-mono text-[9px] text-[#00E599] truncate max-w-[180px]">
                          Clip: {pref.customFileName}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                      <div className="inline-flex items-center p-0.5 rounded-sm border border-[#1E2330] bg-[#08090D]">
                        {(['NONE', 'BRIGG_DEFAULT', 'CUSTOM'] as SoundEffectMode[]).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => updateEventSound(ev.key, { mode: m })}
                            className={`px-2 py-0.5 rounded-sm transition-colors ${
                              pref.mode === m
                                ? m === 'NONE'
                                  ? 'bg-slate-700/50 text-slate-200 font-semibold'
                                  : 'bg-[#7C5CFF]/25 text-[#C4B5FD] font-semibold'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {m === 'NONE' ? 'None' : m === 'BRIGG_DEFAULT' ? 'Brigg' : 'Custom'}
                          </button>
                        ))}
                      </div>

                      {pref.mode === 'BRIGG_DEFAULT' && (
                        <select
                          aria-label={`${ev.label} built-in sound`}
                          value={pref.chimeId}
                          onChange={(e) => {
                            const nextChime = e.target.value as NotificationChimeId;
                            updateEventSound(ev.key, { chimeId: nextChime });
                            unlockNotificationAudio();
                            playPadreNotificationSound({
                              volume: prefs.soundVolume,
                              muted: false,
                              chimeId: nextChime,
                              bypassThrottle: true,
                            });
                          }}
                          className="bg-[#08090D] border border-[#1E2330] rounded-sm px-1.5 py-1 text-slate-200"
                        >
                          {NOTIFICATION_CHIME_OPTIONS.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      )}

                      {pref.mode === 'CUSTOM' && (
                        <label className="px-2 py-1 rounded-sm border border-[#1E2330] bg-[#08090D] hover:border-[#7C5CFF]/50 text-slate-200 inline-flex items-center gap-1 cursor-pointer">
                          <Upload className="w-3 h-3 text-[#C4B5FD]" />
                          <span>{pref.customAudioUrl ? 'Replace' : 'Upload'}</span>
                          <input
                            type="file"
                            accept="audio/*"
                            className="sr-only"
                            onChange={(e) =>
                              handleCustomAudioUpload(ev.key, e.target.files?.[0] ?? null)
                            }
                          />
                        </label>
                      )}

                      <button
                        type="button"
                        disabled={pref.mode === 'NONE'}
                        onClick={() => {
                          unlockNotificationAudio();
                          playBriggEventSound({
                            prefs: { ...prefs, soundEnabled: true },
                            eventKey: ev.key,
                            bypassThrottle: true,
                          });
                        }}
                        className="px-2 py-1 rounded-sm border border-[#1E2330] bg-[#08090D] hover:border-[#00E599]/50 text-slate-300 hover:text-[#00E599] disabled:opacity-40"
                      >
                        Play
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
