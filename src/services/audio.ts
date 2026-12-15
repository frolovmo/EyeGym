import type { Language } from "../core/models";
import { audioAvailable } from "../config/features";

export interface VoicePlayer {
  play(key: string, language: Language, volume: number): Promise<boolean>;
  stop(): void;
  unlock(): void;
}
class LocalVoicePlayer implements VoicePlayer {
  private audio: HTMLAudioElement | null = null;
  private settle: ((ok: boolean) => void) | null = null;
  unlock() {
    this.audio ??= new Audio();
    if (!this.audio.paused) return;
    this.audio.src = `${import.meta.env.BASE_URL}audio/silence.wav`;
    this.audio.volume = 0;
    void this.audio.play().catch(() => {});
  }
  stop() {
    if (this.audio) {
      this.audio.pause();
      this.audio.onended = null;
      this.audio.onerror = null;
    }
    this.settle?.(false);
    this.settle = null;
  }
  play(key: string, language: Language, volume: number): Promise<boolean> {
    this.stop();
    if (!audioAvailable(key)) return Promise.resolve(false);
    const audio = this.audio ?? new Audio();
    audio.src = `${import.meta.env.BASE_URL}audio/${language}/${key}.wav`;
    audio.volume = volume;
    this.audio = audio;
    return new Promise((resolve) => {
      let done = false;
      const finish = (ok: boolean) => {
        if (done) return;
        done = true;
        clearTimeout(timeout);
        audio.onended = null;
        audio.onerror = null;
        this.settle = null;
        resolve(ok);
      };
      const timeout = window.setTimeout(() => {
        audio.pause();
        finish(false);
      }, 60000);
      this.settle = finish;
      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);
      void audio.play().catch(() => finish(false));
    });
  }
}
export const voicePlayer: VoicePlayer = new LocalVoicePlayer();
export function metronomeTick(volume: number): () => void {
  if (!context || context.state !== "running" || volume <= 0) return () => {};
  const oscillator = context.createOscillator(),
    gain = context.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = 650;
  oscillator.connect(gain);
  gain.connect(context.destination);
  const now = context.currentTime;
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(
    Math.max(0.001, volume * 0.12),
    now + 0.008,
  );
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
  oscillator.start();
  oscillator.stop(now + 0.08);
  oscillator.onended = () => {
    oscillator.disconnect();
    gain.disconnect();
  };
  return () => {
    try {
      oscillator.stop();
    } catch {
      /* Already ended. */
    }
  };
}
let context: AudioContext | null = null;
export function unlockAudio() {
  voicePlayer.unlock();
  try {
    context ??= new AudioContext();
    void context.resume().catch(() => {});
  } catch {
    /* Silent mode or unsupported audio. */
  }
}
export function chime(volume: number) {
  if (!context || context.state !== "running") return;
  const oscillator = context.createOscillator(),
    gain = context.createGain();
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.frequency.setValueAtTime(660, context.currentTime);
  oscillator.frequency.setValueAtTime(880, context.currentTime + 0.15);
  gain.gain.setValueAtTime(volume * 0.15, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.5);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.5);
  oscillator.onended = () => {
    oscillator.disconnect();
    gain.disconnect();
  };
}
