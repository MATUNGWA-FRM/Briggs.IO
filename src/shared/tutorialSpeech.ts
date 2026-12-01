import type { SubtitleLanguageCode } from './tutorialCatalog';

export interface VoiceOption {
  voiceURI: string;
  name: string;
  lang: string;
  localService: boolean;
}

// Monotonic session token + timer guards prevent Chromium cancel/speak stacking
let activeSpeechToken = 0;
let pendingSpeakTimer: number | null = null;
let resumeKeepAliveTimer: number | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;

function clearSpeechTimers(): void {
  if (typeof window === 'undefined') return;
  if (pendingSpeakTimer !== null) {
    window.clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }
  if (resumeKeepAliveTimer !== null) {
    window.clearInterval(resumeKeepAliveTimer);
    resumeKeepAliveTimer = null;
  }
}

function detachActiveUtterance(): void {
  if (!activeUtterance) return;
  activeUtterance.onstart = null;
  activeUtterance.onend = null;
  activeUtterance.onerror = null;
  activeUtterance = null;
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

export function getAvailableTutorialVoices(): VoiceOption[] {
  if (!isSpeechSupported()) return [];
  const raw = window.speechSynthesis.getVoices();
  if (!raw || raw.length === 0) return [];
  const seen = new Set<string>();
  const out: VoiceOption[] = [];
  for (const v of raw) {
    if (seen.has(v.voiceURI)) continue;
    seen.add(v.voiceURI);
    out.push({
      voiceURI: v.voiceURI,
      name: v.name,
      lang: v.lang,
      localService: v.localService,
    });
  }
  return out.sort((a, b) => {
    const aEn = a.lang.toLowerCase().startsWith('en') ? 0 : 1;
    const bEn = b.lang.toLowerCase().startsWith('en') ? 0 : 1;
    if (aEn !== bEn) return aEn - bEn;
    return a.name.localeCompare(b.name);
  });
}

export function cancelTutorialSpeech(): void {
  activeSpeechToken += 1;
  clearSpeechTimers();
  detachActiveUtterance();
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore browser speech cancel errors
  }
}

export function pickDefaultVoiceURI(voices: VoiceOption[], preferredLang: SubtitleLanguageCode): string {
  if (voices.length === 0) return '';
  const langMatch = voices.find((v) => v.lang.toLowerCase().startsWith(preferredLang));
  if (langMatch) return langMatch.voiceURI;
  const enMatch = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
  return (enMatch || voices[0]).voiceURI;
}

export interface SpeakNarrationOptions {
  text: string;
  voiceURI: string;
  rate: number;
  volume: number;
  muted: boolean;
  onStart?: () => void;
  onEnd?: () => void;
}

export function speakTutorialNarration(opts: SpeakNarrationOptions): number {
  cancelTutorialSpeech();
  const myToken = activeSpeechToken;

  if (!isSpeechSupported() || opts.muted || opts.volume <= 0.01 || !opts.text.trim()) {
    opts.onEnd?.();
    return myToken;
  }

  // Short delay after cancel() eliminates Chromium's cancel+speak stacking/drop race
  pendingSpeakTimer = window.setTimeout(() => {
    pendingSpeakTimer = null;
    if (myToken !== activeSpeechToken || !isSpeechSupported()) return;

    try {
      const utter = new window.SpeechSynthesisUtterance(opts.text);
      const voices = window.speechSynthesis.getVoices();
      if (opts.voiceURI) {
        const selected = voices.find((v) => v.voiceURI === opts.voiceURI);
        if (selected) {
          utter.voice = selected;
          utter.lang = selected.lang;
        }
      }
      utter.rate = Math.max(0.65, Math.min(1.75, opts.rate));
      utter.volume = Math.max(0, Math.min(1, opts.volume));
      utter.pitch = 1;

      const finish = () => {
        if (myToken !== activeSpeechToken) return;
        clearSpeechTimers();
        detachActiveUtterance();
        opts.onEnd?.();
      };

      utter.onstart = () => {
        if (myToken !== activeSpeechToken) return;
        opts.onStart?.();
      };
      utter.onend = finish;
      utter.onerror = finish;

      activeUtterance = utter;

      // Guard against Chromium pausing long speech utterances mid-stream
      resumeKeepAliveTimer = window.setInterval(() => {
        if (myToken !== activeSpeechToken || !isSpeechSupported()) {
          clearSpeechTimers();
          return;
        }
        try {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
        } catch {
          // ignore
        }
      }, 3500);

      window.speechSynthesis.speak(utter);
    } catch {
      if (myToken === activeSpeechToken) {
        clearSpeechTimers();
        detachActiveUtterance();
        opts.onEnd?.();
      }
    }
  }, 55);

  return myToken;
}
