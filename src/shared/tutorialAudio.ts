// Original Web Audio API synthesizer for Brigg's selectable terminal notification ringtones.
// Short, crisp, distinct, non-fatiguing, and synchronized cleanly with visual notifications.

import type {
  BriggSoundEventKey,
  NotificationChimeId,
  NotificationPrefs,
} from './notificationConfig';

let sharedAudioCtx: AudioContext | null = null;
let lastChimeAtMs = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => undefined);
  }
  return sharedAudioCtx;
}

export function unlockNotificationAudio(): void {
  getAudioContext();
}

export interface PadreSoundOptions {
  volume?: number; // 0..1
  muted?: boolean;
  chimeId?: NotificationChimeId;
  bypassThrottle?: boolean;
}

/**
 * Plays one of 9 original, short terminal notification ringtones.
 * Controlled peak gain ensures zero clipping or fatigue during active markets.
 */
export function playPadreNotificationSound(options: PadreSoundOptions = {}): boolean {
  if (options.muted) return false;
  const vol = Math.max(0, Math.min(1, options.volume ?? 0.7));
  if (vol <= 0.01) return false;

  const nowMs = Date.now();
  if (!options.bypassThrottle && nowMs - lastChimeAtMs < 850) {
    return false;
  }
  lastChimeAtMs = nowMs;

  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    const start = ctx.currentTime + 0.008;
    const peakGain = 0.14 * vol;
    const master = ctx.createGain();
    master.gain.setValueAtTime(1, start);
    master.connect(ctx.destination);

    const chimeId: NotificationChimeId = options.chimeId ?? 'PADRE_DOUBLE';

    switch (chimeId) {
      case 'TRENCH_PING': {
        // Sharp high-clarity sonar radar ping (E6 + octave overtone)
        playTonePartial(ctx, master, 1318.51, start, 0.2, peakGain, 'sine');
        playTonePartial(ctx, master, 2637.02, start, 0.11, peakGain * 0.25, 'sine');
        break;
      }
      case 'SNIPER_CHORD': {
        // Fast three-note ascending terminal triad (C6 -> E6 -> G6)
        playTonePartial(ctx, master, 1046.5, start, 0.1, peakGain * 0.9, 'triangle');
        playTonePartial(ctx, master, 1318.51, start + 0.075, 0.11, peakGain * 0.95, 'triangle');
        playTonePartial(ctx, master, 1567.98, start + 0.15, 0.17, peakGain * 1.05, 'sine');
        break;
      }
      case 'COIN_DROP': {
        // Bright percussive two-tone metallic plink (A5 -> E6)
        playTonePartial(ctx, master, 880.0, start, 0.1, peakGain * 0.95, 'triangle');
        playTonePartial(ctx, master, 1760.0, start, 0.07, peakGain * 0.3, 'sine');
        playTonePartial(ctx, master, 1318.51, start + 0.08, 0.17, peakGain * 1.05, 'sine');
        break;
      }
      case 'ALPHA_CHIME': {
        // Warm balanced two-note harmonic bell (F5 -> C6)
        playTonePartial(ctx, master, 698.46, start, 0.16, peakGain * 0.9, 'sine');
        playTonePartial(ctx, master, 1046.5, start + 0.105, 0.22, peakGain, 'sine');
        playTonePartial(ctx, master, 1567.98, start + 0.105, 0.13, peakGain * 0.22, 'triangle');
        break;
      }
      case 'STEALTH_TICK': {
        // Ultra-short, soft low-profile precision desk click (B5)
        playTonePartial(ctx, master, 987.77, start, 0.09, peakGain * 0.65, 'triangle');
        break;
      }
      case 'DRAGON': {
        // Deep resonant dragon growl + low harmonic brass swell
        playSweepPartial(ctx, master, 165, 78, start, 0.36, peakGain * 1.1, 'sawtooth', 520);
        playSweepPartial(ctx, master, 247, 117, start + 0.02, 0.32, peakGain * 0.65, 'triangle', 680);
        playNoiseBurst(ctx, master, start + 0.03, 0.28, peakGain * 0.55, 360, 140);
        break;
      }
      case 'WIND': {
        // Soft airy filtered breeze sweep
        playNoiseBurst(ctx, master, start, 0.34, peakGain * 0.85, 420, 1450, 0.09);
        playSweepPartial(ctx, master, 440, 660, start + 0.04, 0.28, peakGain * 0.25, 'sine');
        break;
      }
      case 'GUNSHOT': {
        // Short punchy percussive transient snap + tight tail
        playNoiseBurst(ctx, master, start, 0.16, peakGain * 1.25, 1900, 260, 0.003);
        playSweepPartial(ctx, master, 220, 52, start, 0.11, peakGain * 1.15, 'triangle');
        break;
      }
      case 'PADRE_DOUBLE':
      default: {
        // Classic Padre double-bell (G5 -> D6)
        playTonePartial(ctx, master, 783.99, start, 0.14, peakGain, 'sine');
        playTonePartial(ctx, master, 1567.98, start, 0.09, peakGain * 0.28, 'sine');
        const note2 = start + 0.095;
        playTonePartial(ctx, master, 1174.66, note2, 0.19, peakGain * 1.05, 'sine');
        playTonePartial(ctx, master, 2349.32, note2, 0.12, peakGain * 0.25, 'sine');
        break;
      }
    }

    return true;
  } catch {
    return false;
  }
}

export function playBriggEventSound(params: {
  prefs: NotificationPrefs;
  eventKey: BriggSoundEventKey;
  bypassThrottle?: boolean;
}): boolean {
  const { prefs, eventKey, bypassThrottle = false } = params;
  if (!prefs.soundEnabled) return false;
  const vol = Math.max(0, Math.min(1, prefs.soundVolume));
  if (vol <= 0.01) return false;

  const eventPref = prefs.eventSounds?.[eventKey];
  if (eventPref?.mode === 'NONE') {
    return false;
  }

  if (
    eventPref?.mode === 'CUSTOM' &&
    eventPref.customAudioUrl &&
    eventPref.customAudioUrl.startsWith('data:audio/') &&
    typeof Audio !== 'undefined'
  ) {
    const nowMs = Date.now();
    if (!bypassThrottle && nowMs - lastChimeAtMs < 850) {
      return false;
    }
    lastChimeAtMs = nowMs;
    try {
      const audio = new Audio(eventPref.customAudioUrl);
      audio.volume = vol;
      void audio.play().catch(() => {
        playPadreNotificationSound({
          volume: vol,
          muted: false,
          chimeId: eventPref.chimeId || prefs.chimeId,
          bypassThrottle: true,
        });
      });
      return true;
    } catch {
      // Fallback safely to built-in synthesized chime
    }
  }

  const chimeId = eventPref?.chimeId || prefs.chimeId;
  return playPadreNotificationSound({
    volume: vol,
    muted: false,
    chimeId,
    bypassThrottle,
  });
}

function playTonePartial(
  ctx: AudioContext,
  destination: AudioNode,
  freqHz: number,
  startSec: number,
  durationSec: number,
  gainAmount: number,
  wave: OscillatorType
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = wave;
  osc.frequency.setValueAtTime(freqHz, startSec);

  gain.gain.setValueAtTime(0.0001, startSec);
  gain.gain.linearRampToValueAtTime(gainAmount, startSec + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startSec + durationSec);

  osc.connect(gain);
  gain.connect(destination);

  osc.start(startSec);
  osc.stop(startSec + durationSec + 0.02);
}

function playSweepPartial(
  ctx: AudioContext,
  destination: AudioNode,
  startFreqHz: number,
  endFreqHz: number,
  startSec: number,
  durationSec: number,
  gainAmount: number,
  wave: OscillatorType,
  lowpassHz?: number
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = wave;
  osc.frequency.setValueAtTime(startFreqHz, startSec);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreqHz), startSec + durationSec);

  gain.gain.setValueAtTime(0.0001, startSec);
  gain.gain.linearRampToValueAtTime(gainAmount, startSec + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, startSec + durationSec);

  if (lowpassHz) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(lowpassHz, startSec);
    osc.connect(filter);
    filter.connect(gain);
  } else {
    osc.connect(gain);
  }

  gain.connect(destination);
  osc.start(startSec);
  osc.stop(startSec + durationSec + 0.02);
}

function playNoiseBurst(
  ctx: AudioContext,
  destination: AudioNode,
  startSec: number,
  durationSec: number,
  gainAmount: number,
  startFilterHz: number,
  endFilterHz: number,
  attackSec = 0.015
): void {
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * (durationSec + 0.02)));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(1.4, startSec);
  filter.frequency.setValueAtTime(startFilterHz, startSec);
  filter.frequency.exponentialRampToValueAtTime(Math.max(60, endFilterHz), startSec + durationSec);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startSec);
  gain.gain.linearRampToValueAtTime(gainAmount, startSec + attackSec);
  gain.gain.exponentialRampToValueAtTime(0.0001, startSec + durationSec);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(destination);

  noise.start(startSec);
  noise.stop(startSec + durationSec + 0.02);
}
