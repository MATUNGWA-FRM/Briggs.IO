import React, { useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  CheckCircle2,
  Play,
  RotateCcw,
  Subtitles,
  Volume2,
  X,
} from 'lucide-react';
import {
  SUBTITLE_LANGUAGES,
  TUTORIAL_CHAPTER_CATALOG,
  type SubtitleLanguageCode,
  type TutorialChapterMeta,
  type TutorialProgressState,
  type TutorialUserPrefs,
} from '../shared/tutorialCatalog';
import { playPadreNotificationSound, unlockNotificationAudio } from '../shared/tutorialAudio';
import type { NotificationChimeId } from '../shared/notificationConfig';
import type { VoiceOption } from '../shared/tutorialSpeech';

interface TutorialLibraryModalProps {
  open: boolean;
  onClose: () => void;
  progress: TutorialProgressState;
  prefs: TutorialUserPrefs;
  onChangePrefs: (next: TutorialUserPrefs) => void;
  voices: VoiceOption[];
  onStartChapter: (chapterId: string, resumeFromSaved?: boolean) => void;
  onResetProgress: () => void;
  notificationChimeId?: NotificationChimeId;
}

const CATEGORIES: Array<'ALL' | TutorialChapterMeta['category']> = [
  'ALL',
  'Core',
  'Discovery',
  'Analysis',
  'Risk & Signals',
  'Controls',
];

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export const TutorialLibraryModal: React.FC<TutorialLibraryModalProps> = ({
  open,
  onClose,
  progress,
  prefs,
  onChangePrefs,
  voices,
  onStartChapter,
  onResetProgress,
  notificationChimeId,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | TutorialChapterMeta['category']>('ALL');

  const filteredChapters = useMemo(() => {
    if (categoryFilter === 'ALL') return TUTORIAL_CHAPTER_CATALOG;
    return TUTORIAL_CHAPTER_CATALOG.filter((c) => c.category === categoryFilter);
  }, [categoryFilter]);

  if (!open) return null;

  const completedSet = new Set(progress.completedIds);
  const completedCount = progress.completedIds.length;
  const totalCount = TUTORIAL_CHAPTER_CATALOG.length;

  const continueChapter =
    (progress.lastChapterId &&
      TUTORIAL_CHAPTER_CATALOG.find((c) => c.id === progress.lastChapterId)) ||
    TUTORIAL_CHAPTER_CATALOG.find((c) => !completedSet.has(c.id)) ||
    TUTORIAL_CHAPTER_CATALOG[0];
  const savedSec = Math.floor(progress.lastPositionByChapter[continueChapter.id] || 0);
  const hasSavedResume = savedSec > 1 && savedSec < continueChapter.durationSec - 1;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Brigg Tutorial Library"
    >
      <div className="w-full max-w-4xl max-h-[90dvh] rounded-sm border border-[#282F42] bg-[#0C0E14] shadow-2xl flex flex-col overflow-hidden text-xs">
        {/* Header */}
        <div className="px-4 py-3 border-b border-[#1E2330] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#9D7BFF] shrink-0" />
              <h2 className="font-display text-sm sm:text-base font-bold text-slate-100 truncate">
                Brigg Real-UI Video Tutorials
              </h2>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5 truncate">
              Guided walkthroughs on the live Brigg interface · {completedCount} of {totalCount} completed
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {completedCount > 0 && (
              <button
                type="button"
                onClick={onResetProgress}
                className="px-2 py-1 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#2C3448] text-slate-400 hover:text-slate-200 font-mono text-[10px] inline-flex items-center gap-1 whitespace-nowrap"
                title="Reset tutorial completion progress"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-sm border border-[#1E2330] bg-[#12151E] text-slate-400 hover:text-white"
              aria-label="Close Tutorial Library"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3.5">
          {/* Continue / Quick Launch Bar */}
          <div className="p-3 rounded-sm border border-[#7C5CFF]/40 bg-[#08090D] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-mono text-[#C4B5FD]">
                {hasSavedResume ? 'RESUME FROM LAST POSITION' : 'RECOMMENDED NEXT CHAPTER'}
              </div>
              <div className="font-display text-sm font-semibold text-slate-100 mt-0.5 truncate">
                {continueChapter.chapterNumber}. {continueChapter.title}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                {continueChapter.summary}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  unlockNotificationAudio();
                  onStartChapter(continueChapter.id, hasSavedResume);
                }}
                className="px-3.5 py-2 rounded-sm bg-[#7C5CFF] hover:bg-[#6D4AFF] text-white font-medium text-xs inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Play className="w-3.5 h-3.5" />
                <span>
                  {hasSavedResume
                    ? `Continue (${formatDuration(savedSec)})`
                    : completedCount === totalCount
                    ? 'Replay Walkthrough'
                    : 'Continue Tutorial'}
                </span>
              </button>
            </div>
          </div>

          {/* Voice, Subtitle & Audio Setup Strip */}
          <div className="p-3 rounded-sm border border-[#1E2330] bg-[#08090D] grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <label className="space-y-1 block">
              <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                <Volume2 className="w-3 h-3 text-[#9D7BFF]" />
                Narration Voice
              </span>
              <select
                value={prefs.voiceURI}
                onChange={(e) => onChangePrefs({ ...prefs, voiceURI: e.target.value })}
                className="w-full bg-[#0C0E14] border border-[#1E2330] rounded-sm px-2 py-1.5 text-[11px] font-mono text-slate-200 focus:outline-none focus:border-[#7C5CFF]"
                aria-label="Select narration voice"
              >
                {voices.length === 0 ? (
                  <option value="">Default Browser Voice</option>
                ) : (
                  <>
                    <option value="">Auto (Default System Voice)</option>
                    {voices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </>
                )}
              </select>
            </label>

            <div className="space-y-1">
              <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                <Subtitles className="w-3 h-3 text-[#00E599]" />
                Subtitles / Captions
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onChangePrefs({ ...prefs, captionsEnabled: !prefs.captionsEnabled })
                  }
                  className={`px-2.5 py-1.5 rounded-sm border font-mono text-[11px] whitespace-nowrap shrink-0 transition-colors ${
                    prefs.captionsEnabled
                      ? 'border-[#00E599]/50 bg-[#00E599]/15 text-[#00E599] font-semibold'
                      : 'border-[#1E2330] bg-[#0C0E14] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  CC {prefs.captionsEnabled ? 'ON' : 'OFF'}
                </button>
                <select
                  value={prefs.subtitleLang}
                  onChange={(e) =>
                    onChangePrefs({
                      ...prefs,
                      subtitleLang: e.target.value as SubtitleLanguageCode,
                    })
                  }
                  disabled={!prefs.captionsEnabled}
                  className="flex-1 bg-[#0C0E14] border border-[#1E2330] rounded-sm px-2 py-1.5 text-[11px] font-mono text-slate-200 disabled:opacity-50 focus:outline-none focus:border-[#7C5CFF]"
                  aria-label="Subtitle language"
                >
                  {SUBTITLE_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                <Bell className="w-3 h-3 text-amber-300" />
                Padre Notification Chime
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    unlockNotificationAudio();
                    playPadreNotificationSound({
                      volume: prefs.volume,
                      muted: prefs.muted,
                      chimeId: notificationChimeId,
                      bypassThrottle: true,
                    });
                  }}
                  className="px-2.5 py-1.5 rounded-sm border border-[#1E2330] bg-[#0C0E14] hover:border-[#7C5CFF]/60 text-slate-200 font-mono text-[11px] whitespace-nowrap transition-colors"
                >
                  Test Chime
                </button>
                <button
                  type="button"
                  onClick={() => onChangePrefs({ ...prefs, muted: !prefs.muted })}
                  className={`px-2.5 py-1.5 rounded-sm border font-mono text-[11px] whitespace-nowrap transition-colors ${
                    prefs.muted
                      ? 'border-[#FF4D6A]/50 bg-[#FF4D6A]/10 text-[#FF8599]'
                      : 'border-[#1E2330] bg-[#0C0E14] text-slate-300'
                  }`}
                >
                  {prefs.muted ? 'Audio Muted' : `Vol ${Math.round(prefs.volume * 100)}%`}
                </button>
              </div>
            </div>
          </div>

          {/* Category Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1 rounded-sm border font-mono text-[11px] whitespace-nowrap transition-colors ${
                    categoryFilter === cat
                      ? 'border-[#7C5CFF]/60 bg-[#7C5CFF]/20 text-[#C4B5FD] font-semibold'
                      : 'border-[#1E2330] bg-[#08090D] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {cat === 'ALL' ? `All Chapters (${totalCount})` : cat}
                </button>
              ))}
            </div>
          </div>

          {/* 10-Chapter Tutorial Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {filteredChapters.map((chap) => {
              const isCompleted = completedSet.has(chap.id);
              const pos = Math.floor(progress.lastPositionByChapter[chap.id] || 0);
              const inProgress = !isCompleted && pos > 1 && pos < chap.durationSec - 1;
              const pct = isCompleted
                ? 100
                : Math.min(100, Math.round((pos / Math.max(1, chap.durationSec)) * 100));

              return (
                <div
                  key={chap.id}
                  className={`p-3 rounded-sm border transition-colors flex flex-col justify-between gap-2.5 ${
                    isCompleted
                      ? 'border-[#00E599]/35 bg-[#08090D]'
                      : 'border-[#1E2330] bg-[#08090D] hover:border-[#2C3448]'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                      <span className="text-slate-400">
                        Chapter {String(chap.chapterNumber).padStart(2, '0')} · {chap.libraryLabel}
                      </span>
                      <span className="text-slate-400">{formatDuration(chap.durationSec)}</span>
                    </div>

                    <h3 className="font-display text-sm font-semibold text-slate-100">
                      {chap.title}
                    </h3>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{chap.summary}</p>
                  </div>

                  <div className="space-y-2">
                    {/* Thin Progress Track */}
                    <div className="h-1 w-full rounded-sm bg-[#1A1E2B] overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          isCompleted ? 'bg-[#00E599]' : 'bg-[#7C5CFF]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] tabular-nums">
                        {isCompleted ? (
                          <span className="text-[#00E599] inline-flex items-center gap-1 font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            Completed
                          </span>
                        ) : inProgress ? (
                          <span className="text-[#C4B5FD]">
                            Paused at {formatDuration(pos)}
                          </span>
                        ) : (
                          <span className="text-slate-500">Not started</span>
                        )}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {inProgress && (
                          <button
                            type="button"
                            onClick={() => {
                              unlockNotificationAudio();
                              onStartChapter(chap.id, false);
                            }}
                            className="px-2 py-1 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#2C3448] text-slate-300 font-mono text-[10px] whitespace-nowrap"
                          >
                            Restart
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            unlockNotificationAudio();
                            onStartChapter(chap.id, inProgress);
                          }}
                          className="px-2.5 py-1 rounded-sm border border-[#7C5CFF]/50 bg-[#7C5CFF]/20 hover:bg-[#7C5CFF]/30 text-[#C4B5FD] font-mono text-[11px] inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                        >
                          <Play className="w-3 h-3" />
                          <span>
                            {inProgress
                              ? 'Continue Tutorial'
                              : isCompleted
                              ? 'Replay'
                              : 'Watch'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
