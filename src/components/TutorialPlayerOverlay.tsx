import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  GripHorizontal,
  Library,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Subtitles,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  SUBTITLE_LANGUAGES,
  TUTORIAL_CHAPTER_CATALOG,
  type SubtitleLanguageCode,
  type TutorialChapterScript,
  type TutorialProgressState,
  type TutorialStep,
  type TutorialUiAction,
  type TutorialUserPrefs,
} from '../shared/tutorialCatalog';
import {
  cancelTutorialSpeech,
  isSpeechSupported,
  speakTutorialNarration,
  type VoiceOption,
} from '../shared/tutorialSpeech';
import { unlockNotificationAudio } from '../shared/tutorialAudio';

interface TutorialPlayerOverlayProps {
  script: TutorialChapterScript | null;
  loading: boolean;
  initialElapsedSec: number;
  prefs: TutorialUserPrefs;
  onChangePrefs: (next: TutorialUserPrefs) => void;
  voices: VoiceOption[];
  progress: TutorialProgressState;
  onSavePosition: (chapterId: string, sec: number, completed: boolean) => void;
  onSelectChapter: (chapterId: string, resume?: boolean) => void;
  onOpenLibrary: () => void;
  onClose: () => void;
  onExecuteUiActions: (actions: TutorialUiAction[]) => void;
}

interface TargetBox {
  left: number;
  top: number;
  width: number;
  height: number;
  visible: boolean;
}

const SPEEDS: Array<0.75 | 1 | 1.25 | 1.5> = [0.75, 1, 1.25, 1.5];

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function resolveStepIndex(steps: TutorialStep[], sec: number): number {
  if (steps.length === 0) return 0;
  let idx = 0;
  for (let i = 0; i < steps.length; i++) {
    if (sec >= steps[i].atSec) idx = i;
  }
  return idx;
}

export const TutorialPlayerOverlay: React.FC<TutorialPlayerOverlayProps> = ({
  script,
  loading,
  initialElapsedSec,
  prefs,
  onChangePrefs,
  voices,
  progress,
  onSavePosition,
  onSelectChapter,
  onOpenLibrary,
  onClose,
  onExecuteUiActions,
}) => {
  const [playing, setPlaying] = useState(true);
  const [elapsedSec, setElapsedSec] = useState<number>(initialElapsedSec);
  const [targetBox, setTargetBox] = useState<TargetBox>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    visible: false,
  });
  const [clickPulseKey, setClickPulseKey] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [dockCompact, setDockCompact] = useState(false);
  const [voiceSpeaking, setVoiceSpeaking] = useState(false);
  const [holdingForVoice, setHoldingForVoice] = useState(false);

  // Draggable Pop-up Video Screen offset (resets cleanly if user taps Auto)
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number } | null>(null);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const popupCardRef = useRef<HTMLDivElement | null>(null);

  // Strict synchronization & zero-stacking refs
  const lastTriggeredStepKeyRef = useRef<string>('');
  const lastSpokenKeyRef = useRef<string>('');
  const lastSavedSecRef = useRef<number>(-1);
  const isScrubbingRef = useRef<boolean>(false);
  const voiceDoneForStepRef = useRef<boolean>(true);
  const voiceFinishedAtMsRef = useRef<number>(0);
  const holdStartedAtMsRef = useRef<number>(0);

  // Sync elapsedSec cleanly whenever a new chapter script loads
  useEffect(() => {
    if (!script) return;
    cancelTutorialSpeech();
    const clamped = Math.max(0, Math.min(script.durationSec - 0.5, initialElapsedSec));
    setElapsedSec(clamped);
    setPlaying(true);
    setVoiceSpeaking(false);
    setHoldingForVoice(false);
    lastTriggeredStepKeyRef.current = '';
    lastSpokenKeyRef.current = '';
    lastSavedSecRef.current = -1;
    voiceDoneForStepRef.current = true;
    holdStartedAtMsRef.current = 0;
  }, [script?.id, initialElapsedSec]);

  // Cancel speech cleanly on unmount
  useEffect(() => {
    return () => {
      cancelTutorialSpeech();
    };
  }, []);

  // Track browser fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const currentStepIdx = useMemo(() => {
    if (!script) return 0;
    return resolveStepIndex(script.steps, elapsedSec);
  }, [script, elapsedSec]);

  const currentStep: TutorialStep | null = script?.steps[currentStepIdx] ?? null;

  // Voice-locked smooth timeline ticker (prevents premature step jumps & voice stacking)
  useEffect(() => {
    if (!script || !playing || loading) return;

    const intervalMs = 100;
    const timer = window.setInterval(() => {
      if (isScrubbingRef.current) return;

      setElapsedSec((prev) => {
        const idx = resolveStepIndex(script.steps, prev);
        const step = script.steps[idx];
        const delta = (intervalMs / 1000) * prefs.playbackRate;
        let next = prev + delta;

        if (step) {
          const holdPoint = Math.max(step.atSec + 0.4, step.endSec - 0.12);

          // If voice narration is still active for this step, hold smoothly at step end
          if (!voiceDoneForStepRef.current && next >= holdPoint) {
            if (holdStartedAtMsRef.current === 0) {
              holdStartedAtMsRef.current = Date.now();
              setHoldingForVoice(true);
            }
            const waitedMs = Date.now() - holdStartedAtMsRef.current;
            if (waitedMs < 11_000) {
              return holdPoint;
            }
            // Safety fallback if browser speech engine drops onend
            voiceDoneForStepRef.current = true;
            setHoldingForVoice(false);
          }

          // When voice finishes early, trim long silent tail cleanly (~0.45s natural breath)
          if (
            voiceDoneForStepRef.current &&
            voiceFinishedAtMsRef.current > 0 &&
            Date.now() - voiceFinishedAtMsRef.current > 450 &&
            prev < step.endSec - 0.2 &&
            step.endSec - prev > 0.55
          ) {
            next = step.endSec - 0.15;
          }
        }

        if (next >= script.durationSec) {
          setPlaying(false);
          setHoldingForVoice(false);
          onSavePosition(script.id, script.durationSec, true);
          return script.durationSec;
        }
        return next;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [script, playing, loading, prefs.playbackRate, onSavePosition]);

  // Persist position periodically
  useEffect(() => {
    if (!script) return;
    const whole = Math.floor(elapsedSec);
    if (whole !== lastSavedSecRef.current && (whole % 2 === 0 || whole >= script.durationSec)) {
      lastSavedSecRef.current = whole;
      onSavePosition(script.id, elapsedSec, whole >= script.durationSec);
    }
  }, [script, elapsedSec, onSavePosition]);

  // Trigger real Brigg UI actions + cursor click indicator on step transition
  useEffect(() => {
    if (!script || !currentStep) return;
    const stepKey = `${script.id}:${currentStep.id}`;
    if (lastTriggeredStepKeyRef.current !== stepKey) {
      lastTriggeredStepKeyRef.current = stepKey;
      holdStartedAtMsRef.current = 0;
      setHoldingForVoice(false);
      if (currentStep.uiActions && currentStep.uiActions.length > 0) {
        onExecuteUiActions(currentStep.uiActions);
      }
      if (currentStep.cursorClick) {
        setClickPulseKey((k) => k + 1);
      }
    }
  }, [script, currentStep, onExecuteUiActions]);

  // Choose spoken narration text matching selected voice language when available
  const getNarrationTextForStep = useCallback(
    (step: TutorialStep): string => {
      if (prefs.voiceURI) {
        const picked = voices.find((v) => v.voiceURI === prefs.voiceURI);
        const voiceLangPrefix = picked?.lang.slice(0, 2).toLowerCase() as
          | SubtitleLanguageCode
          | undefined;
        if (
          voiceLangPrefix &&
          voiceLangPrefix !== 'en' &&
          step.subtitles?.[voiceLangPrefix]
        ) {
          return step.subtitles[voiceLangPrefix]!;
        }
      }
      return step.narration;
    },
    [prefs.voiceURI, voices]
  );

  // Trigger voice cleanly once per step (never stacked while scrubbing or mid-utterance)
  const triggerStepSpeech = useCallback(
    (step: TutorialStep, scriptId: string) => {
      if (!playing || isScrubbingRef.current) return;

      const speechEnabled =
        isSpeechSupported() && !prefs.muted && prefs.volume > 0.01;
      const speakKey = `${scriptId}:${step.id}:${prefs.voiceURI}:${prefs.playbackRate}:${
        prefs.muted ? 'M' : 'U'
      }`;

      if (lastSpokenKeyRef.current === speakKey) return;
      lastSpokenKeyRef.current = speakKey;

      if (!speechEnabled) {
        cancelTutorialSpeech();
        voiceDoneForStepRef.current = true;
        voiceFinishedAtMsRef.current = 0;
        setVoiceSpeaking(false);
        return;
      }

      voiceDoneForStepRef.current = false;
      voiceFinishedAtMsRef.current = 0;
      holdStartedAtMsRef.current = 0;
      setHoldingForVoice(false);

      const textToSpeak = getNarrationTextForStep(step);
      speakTutorialNarration({
        text: textToSpeak,
        voiceURI: prefs.voiceURI,
        rate: prefs.playbackRate,
        volume: prefs.volume,
        muted: prefs.muted,
        onStart: () => {
          setVoiceSpeaking(true);
        },
        onEnd: () => {
          voiceDoneForStepRef.current = true;
          voiceFinishedAtMsRef.current = Date.now();
          holdStartedAtMsRef.current = 0;
          setVoiceSpeaking(false);
          setHoldingForVoice(false);
        },
      });
    },
    [
      playing,
      prefs.voiceURI,
      prefs.playbackRate,
      prefs.volume,
      prefs.muted,
      getNarrationTextForStep,
    ]
  );

  useEffect(() => {
    if (!script || !currentStep) return;
    if (!playing) {
      cancelTutorialSpeech();
      voiceDoneForStepRef.current = true;
      setVoiceSpeaking(false);
      setHoldingForVoice(false);
      return;
    }
    triggerStepSpeech(currentStep, script.id);
  }, [script, currentStep, playing, triggerStepSpeech]);

  // Real DOM element measurement for Live Spotlight + Guided Cursor
  useEffect(() => {
    if (!currentStep) {
      setTargetBox((b) => ({ ...b, visible: false }));
      return;
    }

    let rafId = 0;
    let scrolledOnce = false;

    const measure = () => {
      const el = document.querySelector<HTMLElement>(
        `[data-tutorial-target="${currentStep.targetId}"]`
      );
      if (!el) {
        setTargetBox((b) => ({ ...b, visible: false }));
        return;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        setTargetBox((b) => ({ ...b, visible: false }));
        return;
      }
      if (!scrolledOnce) {
        scrolledOnce = true;
        const offScreen =
          rect.top < 48 ||
          rect.bottom > window.innerHeight - 130 ||
          rect.left < 0 ||
          rect.right > window.innerWidth;
        if (offScreen) {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
        }
      }
      setTargetBox({
        left: Math.max(4, rect.left),
        top: Math.max(4, rect.top),
        width: Math.min(window.innerWidth - 8, rect.width),
        height: Math.min(window.innerHeight - 8, rect.height),
        visible: true,
      });
    };

    const t1 = window.setTimeout(measure, 40);
    const t2 = window.setTimeout(measure, 240);
    const interval = window.setInterval(() => {
      rafId = window.requestAnimationFrame(measure);
    }, 350);

    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearInterval(interval);
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [currentStep]);

  // Pop-up window drag handlers
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragStartRef.current) return;
      const dx = e.clientX - dragStartRef.current.pointerX;
      const dy = e.clientY - dragStartRef.current.pointerY;
      setDragOffset({
        x: Math.max(8, Math.min(window.innerWidth - 260, dragStartRef.current.originX + dx)),
        y: Math.max(8, Math.min(window.innerHeight - 140, dragStartRef.current.originY + dy)),
      });
    };
    const onUp = () => {
      dragStartRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  if (!script && !loading) return null;

  if (!script && loading) {
    return (
      <div
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[75] px-4 py-2.5 rounded-sm border border-[#7C5CFF]/50 bg-[#0C0E14]/95 shadow-2xl font-mono text-xs text-slate-200 flex items-center gap-2"
        role="status"
      >
        <span className="w-2 h-2 rounded-full bg-[#00E599] animate-pulse" />
        <span>Loading real-UI video chapter...</span>
      </div>
    );
  }

  const currentCatalogIdx = script
    ? TUTORIAL_CHAPTER_CATALOG.findIndex((c) => c.id === script.id)
    : 0;
  const prevChapter =
    currentCatalogIdx > 0 ? TUTORIAL_CHAPTER_CATALOG[currentCatalogIdx - 1] : null;
  const nextChapter =
    currentCatalogIdx >= 0 && currentCatalogIdx < TUTORIAL_CHAPTER_CATALOG.length - 1
      ? TUTORIAL_CHAPTER_CATALOG[currentCatalogIdx + 1]
      : null;

  const activeSubtitle = currentStep
    ? (prefs.subtitleLang !== 'en' && currentStep.subtitles?.[prefs.subtitleLang]) ||
      currentStep.narration
    : '';

  // Smart Auto-Avoid placement so the Pop-up Video Screen stays away from the live spotlighted DOM box
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const targetCenterX = targetBox.left + targetBox.width / 2;
  const targetBottom = targetBox.top + targetBox.height;

  const autoDockClass = !targetBox.visible
    ? 'bottom-3 right-3'
    : targetBottom > vh - 250
    ? targetCenterX > vw / 2
      ? 'top-14 left-3'
      : 'top-14 right-3'
    : targetCenterX < vw * 0.45
    ? 'bottom-3 right-3'
    : targetCenterX > vw * 0.58
    ? 'bottom-3 left-3'
    : 'bottom-3 right-3';

  const annotationAbove = targetBox.visible && targetBox.top > 96;

  const cursorX = targetBox.visible
    ? Math.min(vw - 28, targetBox.left + Math.min(targetBox.width * 0.65, 160))
    : vw / 2;
  const cursorY = targetBox.visible
    ? Math.min(vh - 120, targetBox.top + Math.min(targetBox.height * 0.45, 42))
    : vh / 2;

  const handleTogglePlay = () => {
    unlockNotificationAudio();
    if (script && elapsedSec >= script.durationSec) {
      lastSpokenKeyRef.current = '';
      lastTriggeredStepKeyRef.current = '';
      setElapsedSec(0);
      setPlaying(true);
      return;
    }
    setPlaying((p) => {
      const next = !p;
      if (!next) cancelTutorialSpeech();
      else lastSpokenKeyRef.current = '';
      return next;
    });
  };

  const handleSeekBy = (deltaSec: number) => {
    if (!script) return;
    cancelTutorialSpeech();
    lastSpokenKeyRef.current = '';
    lastTriggeredStepKeyRef.current = '';
    const next = Math.max(0, Math.min(script.durationSec, elapsedSec + deltaSec));
    setElapsedSec(next);
  };

  const handleJumpToStep = (stepAtSec: number) => {
    cancelTutorialSpeech();
    lastSpokenKeyRef.current = '';
    lastTriggeredStepKeyRef.current = '';
    setElapsedSec(stepAtSec);
  };

  const handleReplaySection = () => {
    if (!currentStep) return;
    unlockNotificationAudio();
    cancelTutorialSpeech();
    lastSpokenKeyRef.current = '';
    lastTriggeredStepKeyRef.current = '';
    setElapsedSec(currentStep.atSec);
    setPlaying(true);
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => undefined);
    } else {
      document.exitFullscreen?.().catch(() => undefined);
    }
  };

  const startPopupDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, select, input')) return;
    const rect = popupCardRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      originX: rect.left,
      originY: rect.top,
    };
  };

  const progressPct = script
    ? Math.max(0, Math.min(100, (elapsedSec / Math.max(1, script.durationSec)) * 100))
    : 0;

  return (
    <div
      className="fixed inset-0 z-[70] pointer-events-none select-none"
      role="region"
      aria-label="Brigg Live Real-UI Pop-up Video Player"
    >
      {/* Non-blocking Spotlight Focus Ring directly on the real live DOM element */}
      {targetBox.visible && (
        <div
          className="fixed rounded-sm border-2 border-[#00E599] shadow-[0_0_0_9999px_rgba(4,6,11,0.46),0_0_24px_rgba(0,229,153,0.45)] transition-all duration-300 ease-out pointer-events-none"
          style={{
            left: `${targetBox.left - 3}px`,
            top: `${targetBox.top - 3}px`,
            width: `${targetBox.width + 6}px`,
            height: `${targetBox.height + 6}px`,
          }}
        >
          {currentStep && (
            <div
              className={`absolute left-0 max-w-[min(92vw,340px)] px-2.5 py-1 rounded-sm bg-[#0C0E14] border border-[#00E599]/60 shadow-lg text-[11px] font-mono text-slate-100 whitespace-nowrap truncate ${
                annotationAbove ? '-top-8' : 'top-full mt-2'
              }`}
            >
              <span className="text-[#00E599] font-semibold mr-1.5">
                Step {currentStepIdx + 1}/{script?.steps.length ?? 1}
              </span>
              <span className="text-slate-300">· {currentStep.annotation}</span>
            </div>
          )}
        </div>
      )}

      {/* Animated Guided Cursor & Click Indicator */}
      {targetBox.visible && (
        <div
          className="fixed top-0 left-0 pointer-events-none transition-transform duration-500 ease-out"
          style={{
            transform: `translate3d(${cursorX}px, ${cursorY}px, 0)`,
          }}
        >
          {currentStep?.cursorClick && (
            <span
              key={clickPulseKey}
              className="absolute -left-3 -top-3 w-7 h-7 rounded-full border-2 border-[#00E599] animate-ping opacity-75"
            />
          )}
          <svg
            viewBox="0 0 24 24"
            className="w-5 h-5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
            fill="#00E599"
            stroke="#07080C"
            strokeWidth="1.6"
          >
            <path d="M5 3l14 9-6.2 1.8L10 20z" />
          </svg>
        </div>
      )}

      {/* Pop-Up Screen Video Player Window */}
      <div
        ref={popupCardRef}
        role="dialog"
        aria-modal="false"
        aria-label={`Tutorial Video Player: ${script?.title ?? ''}`}
        style={
          dragOffset
            ? { left: `${dragOffset.x}px`, top: `${dragOffset.y}px` }
            : undefined
        }
        className={`fixed z-[75] pointer-events-auto transition-all duration-200 ${
          dragOffset ? '' : autoDockClass
        } ${
          dockCompact
            ? 'w-[min(94vw,430px)]'
            : 'w-[min(95vw,560px)]'
        }`}
      >
        <div className="rounded-sm border border-[#7C5CFF]/60 bg-[#0C0E14]/96 backdrop-blur-md shadow-[0_20px_60px_rgba(0,0,0,0.88)] overflow-hidden text-xs">
          {/* Pop-Up Window Title Bar (Draggable) */}
          <div
            onPointerDown={startPopupDrag}
            className="px-3 py-2 border-b border-[#1E2330] bg-[#08090D] flex items-center justify-between gap-2 cursor-move"
          >
            <div className="flex items-center gap-2 min-w-0">
              <GripHorizontal className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-[#00E599]/15 border border-[#00E599]/40 font-mono text-[9px] font-semibold text-[#00E599] shrink-0">
                <Video className="w-2.5 h-2.5" />
                LIVE UI VIDEO
              </span>
              <span className="font-display text-xs font-semibold text-slate-100 truncate">
                Ch.{script?.chapterNumber} · {script?.title}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {dragOffset && (
                <button
                  type="button"
                  onClick={() => setDragOffset(null)}
                  className="px-1.5 py-0.5 rounded-sm border border-[#1E2330] bg-[#12151E] text-slate-300 hover:text-white font-mono text-[10px]"
                  title="Snap pop-up away from highlighted UI"
                >
                  Auto
                </button>
              )}
              <button
                type="button"
                onClick={() => setDockCompact((v) => !v)}
                className="px-1.5 py-0.5 rounded-sm border border-[#1E2330] bg-[#12151E] text-slate-300 hover:text-white font-mono text-[10px]"
                title={dockCompact ? 'Expand pop-up video screen' : 'Minimize pop-up screen'}
              >
                {dockCompact ? 'Expand' : 'Mini'}
              </button>
              <button
                type="button"
                onClick={onOpenLibrary}
                className="px-1.5 py-0.5 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#7C5CFF]/50 text-[#C4B5FD] font-mono text-[10px] inline-flex items-center gap-1"
                title="Browse all 10 tutorial chapters"
              >
                <Library className="w-3 h-3" />
                <span className="hidden sm:inline">Chapters</span>
              </button>
              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="p-1 rounded-sm border border-[#1E2330] bg-[#12151E] text-slate-300 hover:text-white"
                title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3 h-3" />
                ) : (
                  <Maximize2 className="w-3 h-3" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  cancelTutorialSpeech();
                  onClose();
                }}
                className="p-1 rounded-sm border border-[#FF4D6A]/40 bg-[#FF4D6A]/10 text-[#FF8599] hover:text-white"
                title="Close video pop-up"
                aria-label="Close tutorial video"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Pop-Up Video Screen Viewport: Active Step, Voice Sync Status & Subtitles */}
          {!dockCompact && currentStep && (
            <div className="p-3 bg-[#07080C] border-b border-[#1E2330] space-y-2">
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      !playing
                        ? 'bg-slate-500'
                        : voiceSpeaking
                        ? 'bg-[#00E599] animate-pulse'
                        : 'bg-[#7C5CFF]'
                    }`}
                  />
                  <span className="text-[#00E599] font-semibold truncate">
                    Step {currentStepIdx + 1}/{script?.steps.length ?? 1} · {currentStep.heading}
                  </span>
                </div>

                <span className="text-slate-400 shrink-0 tabular-nums">
                  {!playing
                    ? 'Paused'
                    : prefs.muted
                    ? 'Muted · Captions'
                    : holdingForVoice
                    ? 'Finishing voice...'
                    : voiceSpeaking
                    ? 'Voice Synced'
                    : 'Synced'}
                </span>
              </div>

              {/* Active Target Bar */}
              <div className="px-2.5 py-1.5 rounded-sm bg-[#0C0E14] border border-[#1E2330] flex items-center justify-between gap-2 text-[10px] font-mono text-slate-300">
                <span className="truncate">{currentStep.annotation}</span>
                <span className="text-[#C4B5FD] shrink-0">
                  {targetBox.visible ? 'Screen Highlighted' : 'Updating View'}
                </span>
              </div>

              {/* Synchronized Caption / Subtitle Display inside the Pop-Up Screen */}
              {prefs.captionsEnabled && activeSubtitle && (
                <div className="px-3 py-2 rounded-sm bg-[#0C0E14] border border-[#282F42] text-center">
                  <p className="text-xs sm:text-[13px] text-slate-100 leading-snug">
                    {activeSubtitle}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Interactive Progress Track + Clickable Step Markers */}
          <div className="relative h-2 bg-[#1A1E2B] cursor-pointer group">
            <div
              className="h-full bg-[#7C5CFF] transition-all duration-100"
              style={{ width: `${progressPct}%` }}
            />
            {script?.steps.map((st) => {
              const markerPct = (st.atSec / Math.max(1, script.durationSec)) * 100;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleJumpToStep(st.atSec)}
                  style={{ left: `${markerPct}%` }}
                  className="absolute top-0 bottom-0 w-1.5 -ml-0.5 bg-[#00E599]/80 hover:bg-[#00E599]"
                  title={`${formatClock(st.atSec)} · ${st.heading}`}
                  aria-label={`Jump to ${st.heading}`}
                />
              );
            })}
            <input
              type="range"
              min={0}
              max={script?.durationSec ?? 30}
              step={0.5}
              value={elapsedSec}
              onPointerDown={() => {
                isScrubbingRef.current = true;
                cancelTutorialSpeech();
                setVoiceSpeaking(false);
              }}
              onChange={(e) => {
                setElapsedSec(Number(e.target.value));
              }}
              onPointerUp={() => {
                isScrubbingRef.current = false;
                lastSpokenKeyRef.current = '';
                lastTriggeredStepKeyRef.current = '';
                if (script && playing) {
                  const landed = script.steps[resolveStepIndex(script.steps, elapsedSec)];
                  if (landed) triggerStepSpeech(landed, script.id);
                }
              }}
              aria-label="Tutorial timeline progress"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>

          {/* Primary Transport & Chapter Switcher Row */}
          <div className="px-2.5 py-2 flex flex-wrap items-center justify-between gap-2 bg-[#0C0E14]">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="px-2.5 py-1.5 rounded-sm bg-[#7C5CFF] hover:bg-[#6D4AFF] text-white font-mono text-[11px] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                aria-label={playing ? 'Pause tutorial' : 'Play tutorial'}
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{playing ? 'Pause' : 'Play'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleSeekBy(-5)}
                className="p-1.5 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#2C3448] text-slate-300 hover:text-white shrink-0"
                title="Seek backward 5s"
                aria-label="Seek backward 5 seconds"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => handleSeekBy(5)}
                className="p-1.5 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#2C3448] text-slate-300 hover:text-white shrink-0"
                title="Seek forward 5s"
                aria-label="Seek forward 5 seconds"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={handleReplaySection}
                className="p-1.5 rounded-sm border border-[#1E2330] bg-[#12151E] hover:border-[#2C3448] text-slate-300 hover:text-white shrink-0"
                title="Replay current step"
                aria-label="Replay current step"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <span className="font-mono text-[11px] text-slate-300 tabular-nums px-1 whitespace-nowrap shrink-0">
                {formatClock(elapsedSec)} / {formatClock(script?.durationSec ?? 0)}
              </span>
            </div>

            {/* Chapter Switcher */}
            <div className="flex items-center gap-1 min-w-0">
              <button
                type="button"
                disabled={!prevChapter}
                onClick={() => prevChapter && onSelectChapter(prevChapter.id, false)}
                className="p-1.5 rounded-sm border border-[#1E2330] bg-[#12151E] text-slate-300 hover:text-white disabled:opacity-35 shrink-0"
                title={prevChapter ? `Previous: ${prevChapter.title}` : 'First chapter'}
                aria-label="Previous chapter"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <select
                value={script?.id ?? ''}
                onChange={(e) => onSelectChapter(e.target.value, false)}
                className="max-w-[140px] sm:max-w-[195px] bg-[#08090D] border border-[#1E2330] rounded-sm px-2 py-1 text-[11px] font-mono text-slate-100 truncate focus:outline-none focus:border-[#7C5CFF]"
                aria-label="Select tutorial chapter"
              >
                {TUTORIAL_CHAPTER_CATALOG.map((c) => {
                  const done = progress.completedIds.includes(c.id);
                  return (
                    <option key={c.id} value={c.id}>
                      {done ? '✓ ' : ''}Ch.{c.chapterNumber} — {c.libraryLabel}
                    </option>
                  );
                })}
              </select>

              <button
                type="button"
                disabled={!nextChapter}
                onClick={() => nextChapter && onSelectChapter(nextChapter.id, false)}
                className="p-1.5 rounded-sm border border-[#1E2330] bg-[#12151E] text-slate-300 hover:text-white disabled:opacity-35 shrink-0"
                title={nextChapter ? `Next: ${nextChapter.title}` : 'Final chapter'}
                aria-label="Next chapter"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Audio, Speed, Voice & CC Controls Row */}
          {!dockCompact && (
            <div className="px-2.5 py-1.5 border-t border-[#1E2330] bg-[#08090D] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onChangePrefs({ ...prefs, muted: !prefs.muted })}
                  className={`p-1 rounded-sm border ${
                    prefs.muted
                      ? 'border-[#FF4D6A]/50 text-[#FF8599]'
                      : 'border-[#1E2330] text-slate-300 hover:text-white'
                  }`}
                  title={prefs.muted ? 'Unmute voice & chimes' : 'Mute'}
                  aria-label={prefs.muted ? 'Unmute' : 'Mute'}
                >
                  {prefs.muted ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={prefs.muted ? 0 : prefs.volume}
                  onChange={(e) =>
                    onChangePrefs({
                      ...prefs,
                      muted: Number(e.target.value) <= 0.01,
                      volume: Number(e.target.value),
                    })
                  }
                  aria-label="Tutorial volume"
                  className="w-14 sm:w-16 accent-[#7C5CFF] cursor-pointer"
                />

                <div className="flex items-center bg-[#0C0E14] border border-[#1E2330] rounded-sm p-0.5">
                  {SPEEDS.map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => {
                        lastSpokenKeyRef.current = '';
                        onChangePrefs({ ...prefs, playbackRate: sp });
                      }}
                      className={`px-1.5 py-0.5 rounded-sm text-[10px] whitespace-nowrap ${
                        prefs.playbackRate === sp
                          ? 'bg-[#7C5CFF]/25 text-[#C4B5FD] font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onChangePrefs({ ...prefs, captionsEnabled: !prefs.captionsEnabled })
                  }
                  className={`px-2 py-0.5 rounded-sm border inline-flex items-center gap-1 text-[10px] whitespace-nowrap ${
                    prefs.captionsEnabled
                      ? 'border-[#00E599]/50 bg-[#00E599]/15 text-[#00E599] font-semibold'
                      : 'border-[#1E2330] text-slate-400'
                  }`}
                >
                  <Subtitles className="w-3 h-3" />
                  <span>CC {prefs.captionsEnabled ? 'ON' : 'OFF'}</span>
                </button>

                {prefs.captionsEnabled && (
                  <select
                    value={prefs.subtitleLang}
                    onChange={(e) =>
                      onChangePrefs({
                        ...prefs,
                        subtitleLang: e.target.value as SubtitleLanguageCode,
                      })
                    }
                    className="bg-[#0C0E14] border border-[#1E2330] rounded-sm px-1.5 py-0.5 text-[10px] text-slate-200"
                    aria-label="Subtitle language"
                  >
                    {SUBTITLE_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.code.toUpperCase()}
                      </option>
                    ))}
                  </select>
                )}

                <select
                  value={prefs.voiceURI}
                  onChange={(e) => {
                    lastSpokenKeyRef.current = '';
                    onChangePrefs({ ...prefs, voiceURI: e.target.value });
                  }}
                  className="max-w-[130px] sm:max-w-[165px] bg-[#0C0E14] border border-[#1E2330] rounded-sm px-1.5 py-0.5 text-[10px] text-slate-200 truncate"
                  aria-label="Change narration voice"
                  title="Change tutorial narration voice"
                >
                  {voices.length === 0 ? (
                    <option value="">System Voice</option>
                  ) : (
                    <>
                      <option value="">Default Voice</option>
                      {voices.map((v) => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </>
                  )}
                </select>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
