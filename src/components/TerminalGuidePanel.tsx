import React, { useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  CheckCircle2,
  Play,
  RotateCcw,
  Search,
  Subtitles,
  Video,
  Volume2,
} from 'lucide-react';
import { TERMINAL_GUIDE_SECTIONS, type TerminalGuideSection } from '../shared/guidesData';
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

function renderSectionDiagram(key: TerminalGuideSection['diagramKey']): React.ReactNode {
  switch (key) {
    case 'SCANNER':
      return (
        <svg viewBox="0 0 320 110" className="w-full h-28 bg-[#07080C] rounded-sm border border-[#1E2330]">
          <rect x="8" y="8" width="96" height="94" rx="3" fill="#0C0E14" stroke="#7C5CFF" strokeWidth="1.2" />
          <text x="15" y="21" fill="#C4B5FD" fontSize="8" fontFamily="monospace" fontWeight="700">TRENCHES</text>
          <rect x="13" y="27" width="86" height="19" rx="2" fill="#171B2A" />
          <text x="17" y="38" fill="#E2E8F0" fontSize="7.5" fontFamily="monospace">NEWP · 38m · SHIT</text>
          <text x="17" y="44" fill="#00E599" fontSize="6.5" fontFamily="monospace">Opp 78 / Risk 54</text>
          <rect x="13" y="50" width="86" height="19" rx="2" fill="#12151E" />
          <text x="17" y="61" fill="#E2E8F0" fontSize="7.5" fontFamily="monospace">BONK · 380d · MEME</text>
          <text x="17" y="67" fill="#38BDF8" fontSize="6.5" fontFamily="monospace">Opp 74 / Risk 28</text>
          <rect x="13" y="73" width="86" height="19" rx="2" fill="#12151E" stroke="#FF4D6A" strokeDasharray="2 2" />
          <text x="17" y="85" fill="#FF8599" fontSize="6.5" fontFamily="monospace">Stale slot replaced</text>
          <text x="120" y="34" fill="#94A3B8" fontSize="8" fontFamily="monospace">ML Cohort Classifier:</text>
          <text x="120" y="48" fill="#00E599" fontSize="8" fontFamily="monospace">• Shitcoin &lt;= 3 days</text>
          <text x="120" y="62" fill="#38BDF8" fontSize="8" fontFamily="monospace">• Memecoin &gt; 1 month</text>
          <text x="120" y="78" fill="#CBD5E1" fontSize="7.5" fontFamily="monospace">Auto-cleans dead/stale pairs</text>
        </svg>
      );
    case 'ACTION_STATE':
      return (
        <svg viewBox="0 0 320 110" className="w-full h-28 bg-[#07080C] rounded-sm border border-[#1E2330]">
          <rect x="14" y="14" width="142" height="36" rx="3" fill="rgba(245,158,11,0.12)" stroke="#F59E0B" />
          <text x="85" y="27" textAnchor="middle" fill="#94A3B8" fontSize="7" fontFamily="monospace">ACTION STATE</text>
          <text x="85" y="42" textAnchor="middle" fill="#FCD34D" fontSize="9.5" fontFamily="monospace" fontWeight="700">HIGH-RISK OPPORTUNITY</text>
          <rect x="166" y="14" width="140" height="36" rx="3" fill="rgba(255,77,106,0.12)" stroke="#FF4D6A" />
          <text x="236" y="27" textAnchor="middle" fill="#94A3B8" fontSize="7" fontFamily="monospace">SAFETY GATE</text>
          <text x="236" y="42" textAnchor="middle" fill="#FF8599" fontSize="9.5" fontFamily="monospace" fontWeight="700">NO-TRADE OVERRIDE</text>
          <text x="16" y="72" fill="#CBD5E1" fontSize="8" fontFamily="monospace">NOT a raw Buy/Sell order — reflects setup</text>
          <text x="16" y="85" fill="#94A3B8" fontSize="8" fontFamily="monospace">quality vs structural liquidity/bundle risk.</text>
        </svg>
      );
    case 'LIVE_SIGNAL':
      return (
        <svg viewBox="0 0 320 110" className="w-full h-28 bg-[#07080C] rounded-sm border border-[#1E2330]">
          <rect x="12" y="12" width="136" height="86" rx="3" fill="#0C0E14" stroke="#00E599" />
          <text x="20" y="26" fill="#94A3B8" fontSize="7.5" fontFamily="monospace">LIVE DECISION SIGNAL</text>
          <text x="20" y="43" fill="#00E599" fontSize="13" fontFamily="monospace" fontWeight="700">BUY · 71%</text>
          <text x="20" y="56" fill="#C4B5FD" fontSize="7" fontFamily="monospace">Updated: 14:22:08</text>
          <text x="20" y="71" fill="#CBD5E1" fontSize="6.8" fontFamily="monospace">+ Buy flow 63% 5M</text>
          <text x="20" y="82" fill="#CBD5E1" fontSize="6.8" fontFamily="monospace">+ Above VWAP &amp; EMA9</text>
          <text x="162" y="28" fill="#00E599" fontSize="8" fontFamily="monospace" fontWeight="700">Toggle in Social Engine</text>
          <text x="162" y="45" fill="#CBD5E1" fontSize="7.5" fontFamily="monospace">BUY | HOLD | PARTIAL SELL | SELL</text>
          <text x="162" y="61" fill="#94A3B8" fontSize="7.5" fontFamily="monospace">Reacts to real live market ticks</text>
          <text x="162" y="75" fill="#94A3B8" fontSize="7.5" fontFamily="monospace">Separate from ML Action State</text>
        </svg>
      );
    case 'PUMP_DUMP':
      return (
        <svg viewBox="0 0 320 110" className="w-full h-28 bg-[#07080C] rounded-sm border border-[#1E2330]">
          <rect x="10" y="10" width="300" height="26" fill="rgba(0,229,153,0.12)" stroke="#00E599" strokeDasharray="3 3" />
          <text x="18" y="26" fill="#00E599" fontSize="8" fontFamily="monospace" fontWeight="700">PUMP ZONE · 68% est. (Sniper Target)</text>
          <line x1="10" y1="54" x2="310" y2="54" stroke="#22D3EE" strokeDasharray="3 2" />
          <text x="18" y="50" fill="#22D3EE" fontSize="7.5" fontFamily="monospace">SNIPER IN · Entry Zone</text>
          <rect x="10" y="72" width="300" height="26" fill="rgba(255,77,106,0.12)" stroke="#FF4D6A" strokeDasharray="3 3" />
          <text x="18" y="88" fill="#FF4D6A" fontSize="8" fontFamily="monospace" fontWeight="700">DUMP ZONE · 32% est. (Invalidation Stop)</text>
        </svg>
      );
    case 'FULLSCREEN':
      return (
        <svg viewBox="0 0 320 110" className="w-full h-28 bg-[#07080C] rounded-sm border border-[#1E2330]">
          <rect x="12" y="12" width="296" height="86" rx="3" fill="#0C0E14" stroke="#7C5CFF" strokeWidth="1.5" />
          <path d="M22 28 V20 H30 M290 20 H298 V28 M22 82 V90 H30 M298 82 V90 H290" stroke="#00E599" strokeWidth="2" fill="none" />
          <polyline points="30,72 80,62 125,68 175,44 225,49 282,28" fill="none" stroke="#00E599" strokeWidth="2" />
          <text x="160" y="80" textAnchor="middle" fill="#C4B5FD" fontSize="8.5" fontFamily="monospace" fontWeight="700">
            FULLSCREEN LIVE CHART · SAME SSE STREAM &amp; OBJECTS
          </text>
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 320 110" className="w-full h-28 bg-[#07080C] rounded-sm border border-[#1E2330]">
          <rect x="10" y="10" width="190" height="90" rx="2" fill="#0C0E14" stroke="#1E2330" />
          <line x1="20" y1="35" x2="190" y2="35" stroke="#FF4D6A" strokeDasharray="3 3" strokeWidth="1" />
          <line x1="20" y1="80" x2="190" y2="80" stroke="#00E599" strokeDasharray="3 3" strokeWidth="1" />
          <polyline points="24,74 54,66 84,70 114,50 144,56 178,38" fill="none" stroke="#22D3EE" strokeWidth="1.8" />
          <polyline points="24,78 70,68 125,58 178,46" fill="none" stroke="#9D7BFF" strokeWidth="1.2" strokeDasharray="2 2" />
          <rect x="208" y="10" width="102" height="90" rx="2" fill="#0C0E14" stroke="#1E2330" />
          <text x="216" y="28" fill="#C4B5FD" fontSize="8" fontFamily="monospace" fontWeight="700">{key}</text>
          <text x="216" y="44" fill="#00E599" fontSize="7.5" fontFamily="monospace">Bullish / Support</text>
          <text x="216" y="58" fill="#FF4D6A" fontSize="7.5" fontFamily="monospace">Risk / Resistance</text>
          <text x="216" y="74" fill="#94A3B8" fontSize="7" fontFamily="monospace">Live Telemetry</text>
        </svg>
      );
  }
}

const VIDEO_CATEGORIES: Array<'ALL' | TutorialChapterMeta['category']> = [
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

interface TerminalGuidePanelProps {
  tutorialProgress?: TutorialProgressState;
  tutorialPrefs?: TutorialUserPrefs;
  onChangeTutorialPrefs?: (next: TutorialUserPrefs) => void;
  tutorialVoices?: VoiceOption[];
  onStartTutorialChapter?: (chapterId: string, resumeFromSaved?: boolean) => void;
  onResetTutorialProgress?: () => void;
  notificationChimeId?: NotificationChimeId;
}

export const TerminalGuidePanel: React.FC<TerminalGuidePanelProps> = ({
  tutorialProgress,
  tutorialPrefs,
  onChangeTutorialPrefs,
  tutorialVoices = [],
  onStartTutorialChapter,
  onResetTutorialProgress,
  notificationChimeId,
}) => {
  const [subMode, setSubMode] = useState<'GUIDE' | 'VIDEOS'>('GUIDE');
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<'ALL' | TerminalGuideSection['category']>('ALL');
  const [selectedId, setSelectedId] = useState<string>(TERMINAL_GUIDE_SECTIONS[0].id);
  const [videoCategoryFilter, setVideoCategoryFilter] =
    useState<'ALL' | TutorialChapterMeta['category']>('ALL');

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TERMINAL_GUIDE_SECTIONS.filter((sec) => {
      if (catFilter !== 'ALL' && sec.category !== catFilter) return false;
      if (!q) return true;
      return (
        sec.title.toLowerCase().includes(q) ||
        sec.whatItIs.toLowerCase().includes(q) ||
        sec.whatItMeans.toLowerCase().includes(q) ||
        sec.number.includes(q)
      );
    });
  }, [query, catFilter]);

  const activeSection =
    filteredSections.find((s) => s.id === selectedId) ||
    filteredSections[0] ||
    TERMINAL_GUIDE_SECTIONS[0];

  const filteredChapters = useMemo(() => {
    if (videoCategoryFilter === 'ALL') return TUTORIAL_CHAPTER_CATALOG;
    return TUTORIAL_CHAPTER_CATALOG.filter((c) => c.category === videoCategoryFilter);
  }, [videoCategoryFilter]);

  const completedSet = new Set(tutorialProgress?.completedIds ?? []);
  const completedCount = tutorialProgress?.completedIds.length ?? 0;
  const totalCount = TUTORIAL_CHAPTER_CATALOG.length;

  const continueChapter =
    (tutorialProgress?.lastChapterId &&
      TUTORIAL_CHAPTER_CATALOG.find((c) => c.id === tutorialProgress.lastChapterId)) ||
    TUTORIAL_CHAPTER_CATALOG.find((c) => !completedSet.has(c.id)) ||
    TUTORIAL_CHAPTER_CATALOG[0];
  const savedSec = Math.floor(
    tutorialProgress?.lastPositionByChapter[continueChapter.id] || 0
  );
  const hasSavedResume =
    savedSec > 1 && savedSec < continueChapter.durationSec - 1;

  return (
    <div className="space-y-3">
      {/* Sub-navigation: 22 Illustrated Sections vs 10 Real-UI Interactive Video Tutorials */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1E2330]">
        <div>
          <h3 className="font-display font-semibold text-slate-100">
            Terminal Guide &amp; Interactive Real-UI Video Tutorials
          </h3>
          <p className="text-[11px] text-slate-400">
            Plain-language reference and voice-narrated pop-up walkthroughs on the live Brigg interface.
          </p>
        </div>

        <div className="flex items-center bg-[#07080C] border border-[#1E2330] rounded-sm p-0.5 font-mono text-[11px]">
          <button
            type="button"
            onClick={() => setSubMode('GUIDE')}
            className={`px-2.5 py-1 rounded-sm inline-flex items-center gap-1.5 ${
              subMode === 'GUIDE'
                ? 'bg-[#7C5CFF]/25 text-[#C4B5FD] font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-3 h-3" />
            <span>Guide ({TERMINAL_GUIDE_SECTIONS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubMode('VIDEOS')}
            className={`px-2.5 py-1 rounded-sm inline-flex items-center gap-1.5 ${
              subMode === 'VIDEOS'
                ? 'bg-[#00E599]/20 text-[#00E599] font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Video className="w-3 h-3" />
            <span>Video Tutorials ({totalCount})</span>
          </button>
        </div>
      </div>

      {subMode === 'GUIDE' ? (
        <div className="space-y-3">
          {/* Search + Category Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any panel or concept (e.g. Action State, Live Signal, Liquidity)..."
                className="w-full bg-[#08090D] border border-[#1E2330] rounded-sm pl-8 pr-3 py-1.5 text-xs font-mono text-slate-200 focus:outline-none focus:border-[#7C5CFF]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 font-mono text-[10px]">
              {(['ALL', 'DISCOVERY', 'CHARTING', 'SCORING', 'EXECUTION_CONTEXT'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`px-2 py-1 rounded-sm border ${
                    catFilter === cat
                      ? 'border-[#7C5CFF]/60 bg-[#7C5CFF]/20 text-[#C4B5FD]'
                      : 'border-[#1E2330] bg-[#08090D] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {cat === 'EXECUTION_CONTEXT' ? 'CONTEXT' : cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            {/* 22-Topic Directory */}
            <div className="md:col-span-4 border border-[#1E2330] bg-[#08090D] rounded-sm max-h-[420px] overflow-y-auto divide-y divide-[#1E2330]/60">
              {filteredSections.map((sec) => {
                const active = sec.id === activeSection.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setSelectedId(sec.id)}
                    className={`w-full text-left px-2.5 py-2 text-[11px] flex items-center justify-between gap-2 transition-colors ${
                      active ? 'bg-[#7C5CFF]/20 text-[#C4B5FD] font-semibold' : 'text-slate-300 hover:bg-[#12151E]'
                    }`}
                  >
                    <span className="truncate">
                      <span className="font-mono text-slate-500 mr-1.5">{sec.number}.</span>
                      {sec.title}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Illustrated Explanation Card */}
            <div className="md:col-span-8 p-3.5 border border-[#1E2330] bg-[#08090D] rounded-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-sm font-bold text-slate-100">
                  {activeSection.number}. {activeSection.title}
                </h4>
                <span className="text-[10px] font-mono text-[#C4B5FD]">{activeSection.category}</span>
              </div>

              {renderSectionDiagram(activeSection.diagramKey)}

              <div className="space-y-2 text-[11px] leading-relaxed">
                <div className="p-2 rounded-sm bg-[#0C0E14] border border-[#1E2330]">
                  <span className="font-mono text-[10px] uppercase text-[#C4B5FD] block">What it is</span>
                  <span className="text-slate-200">{activeSection.whatItIs}</span>
                </div>
                <div className="p-2 rounded-sm bg-[#0C0E14] border border-[#1E2330]">
                  <span className="font-mono text-[10px] uppercase text-[#00E599] block">What it means</span>
                  <span className="text-slate-200">{activeSection.whatItMeans}</span>
                </div>
                <div className="p-2 rounded-sm bg-[#0C0E14] border border-[#1E2330]">
                  <span className="font-mono text-[10px] uppercase text-cyan-300 block">How Brigg calculates it</span>
                  <span className="text-slate-300">{activeSection.howBriggCalculates}</span>
                </div>
                <div className="p-2 rounded-sm bg-[#0C0E14] border border-[#1E2330]">
                  <span className="font-mono text-[10px] uppercase text-slate-400 block">Example</span>
                  <span className="font-mono text-slate-200">{activeSection.example}</span>
                </div>
                <div className="p-2 rounded-sm bg-amber-500/10 border border-amber-500/30">
                  <span className="font-mono text-[10px] uppercase text-amber-300 block">What to pay attention to</span>
                  <span className="text-amber-100">{activeSection.payAttentionTo}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Voice-Narrated Interactive Real-UI Video Tutorials (Replaces Legacy Static Videos) */
        <div className="space-y-3">
          {/* Quick Continue / Launch Pop-Up Video Banner */}
          <div className="p-3 rounded-sm border border-[#7C5CFF]/40 bg-[#08090D] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-mono text-[#C4B5FD]">
                {hasSavedResume
                  ? `RESUME FROM LAST POSITION · ${completedCount}/${totalCount} COMPLETED`
                  : `POP-UP REAL-UI VIDEO PLAYER · ${completedCount}/${totalCount} COMPLETED`}
              </div>
              <div className="font-display text-sm font-semibold text-slate-100 mt-0.5 truncate">
                {continueChapter.chapterNumber}. {continueChapter.title}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                {continueChapter.summary}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {completedCount > 0 && onResetTutorialProgress && (
                <button
                  type="button"
                  onClick={onResetTutorialProgress}
                  className="px-2 py-1.5 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#2C3448] text-slate-400 hover:text-slate-200 font-mono text-[10px] inline-flex items-center gap-1"
                  title="Reset completion progress"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
              {onStartTutorialChapter && (
                <button
                  type="button"
                  onClick={() => {
                    unlockNotificationAudio();
                    onStartTutorialChapter(continueChapter.id, hasSavedResume);
                  }}
                  className="px-3.5 py-2 rounded-sm bg-[#7C5CFF] hover:bg-[#6D4AFF] text-white font-medium text-xs inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>
                    {hasSavedResume
                      ? `Continue (${formatDuration(savedSec)})`
                      : completedCount === totalCount
                      ? 'Replay Walkthrough'
                      : 'Launch Pop-Up Video'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Voice, Subtitle & Chime Controls */}
          {tutorialPrefs && onChangeTutorialPrefs && (
            <div className="p-3 rounded-sm border border-[#1E2330] bg-[#08090D] grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <label className="space-y-1 block">
                <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                  <Volume2 className="w-3 h-3 text-[#9D7BFF]" />
                  Narration Voice
                </span>
                <select
                  value={tutorialPrefs.voiceURI}
                  onChange={(e) =>
                    onChangeTutorialPrefs({ ...tutorialPrefs, voiceURI: e.target.value })
                  }
                  className="w-full bg-[#0C0E14] border border-[#1E2330] rounded-sm px-2 py-1.5 text-[11px] font-mono text-slate-200 focus:outline-none focus:border-[#7C5CFF]"
                  aria-label="Select narration voice"
                >
                  {tutorialVoices.length === 0 ? (
                    <option value="">Default Browser Voice</option>
                  ) : (
                    <>
                      <option value="">Auto (Default System Voice)</option>
                      {tutorialVoices.map((v) => (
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
                      onChangeTutorialPrefs({
                        ...tutorialPrefs,
                        captionsEnabled: !tutorialPrefs.captionsEnabled,
                      })
                    }
                    className={`px-2.5 py-1.5 rounded-sm border font-mono text-[11px] whitespace-nowrap shrink-0 transition-colors ${
                      tutorialPrefs.captionsEnabled
                        ? 'border-[#00E599]/50 bg-[#00E599]/15 text-[#00E599] font-semibold'
                        : 'border-[#1E2330] bg-[#0C0E14] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    CC {tutorialPrefs.captionsEnabled ? 'ON' : 'OFF'}
                  </button>
                  <select
                    value={tutorialPrefs.subtitleLang}
                    onChange={(e) =>
                      onChangeTutorialPrefs({
                        ...tutorialPrefs,
                        subtitleLang: e.target.value as SubtitleLanguageCode,
                      })
                    }
                    disabled={!tutorialPrefs.captionsEnabled}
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
                        volume: tutorialPrefs.volume,
                        muted: tutorialPrefs.muted,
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
                    onClick={() =>
                      onChangeTutorialPrefs({
                        ...tutorialPrefs,
                        muted: !tutorialPrefs.muted,
                      })
                    }
                    className={`px-2.5 py-1.5 rounded-sm border font-mono text-[11px] whitespace-nowrap transition-colors ${
                      tutorialPrefs.muted
                        ? 'border-[#FF4D6A]/50 bg-[#FF4D6A]/10 text-[#FF8599]'
                        : 'border-[#1E2330] bg-[#0C0E14] text-slate-300'
                    }`}
                  >
                    {tutorialPrefs.muted
                      ? 'Audio Muted'
                      : `Vol ${Math.round(tutorialPrefs.volume * 100)}%`}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Category Filters */}
          <div className="flex flex-wrap items-center gap-1">
            {VIDEO_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setVideoCategoryFilter(cat)}
                className={`px-2.5 py-1 rounded-sm border font-mono text-[11px] whitespace-nowrap transition-colors ${
                  videoCategoryFilter === cat
                    ? 'border-[#7C5CFF]/60 bg-[#7C5CFF]/20 text-[#C4B5FD] font-semibold'
                    : 'border-[#1E2330] bg-[#08090D] text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat === 'ALL' ? `All Chapters (${totalCount})` : cat}
              </button>
            ))}
          </div>

          {/* 10 Real-UI Interactive Video Tutorial Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {filteredChapters.map((chap) => {
              const isCompleted = completedSet.has(chap.id);
              const pos = Math.floor(
                tutorialProgress?.lastPositionByChapter[chap.id] || 0
              );
              const inProgress =
                !isCompleted && pos > 1 && pos < chap.durationSec - 1;
              const pct = isCompleted
                ? 100
                : Math.min(
                    100,
                    Math.round((pos / Math.max(1, chap.durationSec)) * 100)
                  );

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
                        Chapter {String(chap.chapterNumber).padStart(2, '0')} ·{' '}
                        {chap.libraryLabel}
                      </span>
                      <span className="text-slate-400">
                        {formatDuration(chap.durationSec)}
                      </span>
                    </div>

                    <h4 className="font-display text-sm font-semibold text-slate-100">
                      {chap.title}
                    </h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      {chap.summary}
                    </p>
                  </div>

                  <div className="space-y-2">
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
                        {inProgress && onStartTutorialChapter && (
                          <button
                            type="button"
                            onClick={() => {
                              unlockNotificationAudio();
                              onStartTutorialChapter(chap.id, false);
                            }}
                            className="px-2 py-1 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#2C3448] text-slate-300 font-mono text-[10px] whitespace-nowrap"
                          >
                            Restart
                          </button>
                        )}
                        {onStartTutorialChapter && (
                          <button
                            type="button"
                            onClick={() => {
                              unlockNotificationAudio();
                              onStartTutorialChapter(chap.id, inProgress);
                            }}
                            className="px-2.5 py-1 rounded-sm border border-[#7C5CFF]/50 bg-[#7C5CFF]/20 hover:bg-[#7C5CFF]/30 text-[#C4B5FD] font-mono text-[11px] inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                          >
                            <Play className="w-3 h-3" />
                            <span>
                              {inProgress
                                ? 'Continue'
                                : isCompleted
                                ? 'Replay'
                                : 'Watch'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
