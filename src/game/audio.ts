import type { GameEventKind, GameSettings } from './types';

/**
 * Procedural Web Audio synthesizer tailored for Legenda Mah Gunung:
 * - Warm bamboo percussion, thrust, parry clang & whoosh SFX
 * - Heavy low-frequency rhino stomps & snorts
 * - Sundanese pentatonic (pelog/slendro-inspired) chimes on rescues & victory
 * - Independent music & SFX volume controls
 */
export class GameAudio {
  private ctx: AudioContext | null = null;
  private settings: GameSettings;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambienceTimer: number | null = null;
  private unlocked = false;

  constructor(settings: GameSettings) {
    this.settings = { ...settings };
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = { ...settings };
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(
        Math.max(0, Math.min(1, settings.musicVolume)) * 0.14,
        this.ctx.currentTime,
        0.15,
      );
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(
        Math.max(0, Math.min(1, settings.sfxVolume)),
        this.ctx.currentTime,
        0.08,
      );
    }
    if (settings.musicVolume <= 0.01) {
      this.stopAmbienceLoop();
    } else if (this.unlocked) {
      this.startAmbienceLoop();
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.unlocked) {
      this.unlocked = true;
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = Math.max(0, Math.min(1, this.settings.musicVolume)) * 0.14;
      this.musicGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = Math.max(0, Math.min(1, this.settings.sfxVolume));
      this.sfxGain.connect(this.ctx.destination);

      if (this.settings.musicVolume > 0.01) {
        this.startAmbienceLoop();
      }
    }
  }

  public dispose(): void {
    this.stopAmbienceLoop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.unlocked = false;
  }

  private startAmbienceLoop(): void {
    if (this.ambienceTimer !== null || !this.ctx || !this.musicGain) return;
    const notes = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33];
    let step = 0;
    this.ambienceTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.settings.musicVolume <= 0.01) return;
      if (this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = step % 3 === 0 ? 'sine' : 'triangle';
      const freq = notes[(step * 3 + Math.floor(Math.random() * 2)) % notes.length];
      osc.frequency.setValueAtTime(step % 4 === 0 ? freq * 0.5 : freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.32, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 2.3);
      step += 1;
    }, 1850);
  }

  private stopAmbienceLoop(): void {
    if (this.ambienceTimer !== null) {
      clearInterval(this.ambienceTimer);
      this.ambienceTimer = null;
    }
  }

  public playEvent(kind: GameEventKind): void {
    if (this.settings.sfxVolume <= 0.01 || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16;

    switch (kind) {
      case 'attack_swing':
        this.noiseBurst(now, 0.09, 650 * jitter, 1400 * jitter, 0.12);
        break;
      case 'attack_hit':
        this.tone(now, 190 * jitter, 95, 0.12, 'triangle', 0.24);
        this.noiseBurst(now, 0.07, 420, 900, 0.16);
        break;
      case 'attack_heavy':
        this.tone(now, 150 * jitter, 52, 0.22, 'sawtooth', 0.24);
        this.tone(now, 520 * jitter, 260, 0.16, 'triangle', 0.14);
        this.vibrate(35);
        break;
      case 'parry_start':
        this.tone(now, 420 * jitter, 680 * jitter, 0.08, 'triangle', 0.14);
        break;
      case 'parry_block':
        this.tone(now, 740, 320, 0.18, 'triangle', 0.32);
        this.tone(now, 1080, 540, 0.14, 'sine', 0.22);
        this.noiseBurst(now, 0.11, 900, 2200, 0.18);
        this.vibrate(55);
        break;
      case 'dash':
        this.noiseBurst(now, 0.16, 260, 920, 0.11);
        break;
      case 'trap_place':
        this.tone(now, 310 * jitter, 190, 0.08, 'triangle', 0.18);
        this.tone(now + 0.05, 420 * jitter, 280, 0.08, 'triangle', 0.12);
        break;
      case 'trap_snap':
        this.noiseBurst(now, 0.18, 220, 1100, 0.28);
        this.tone(now, 240, 68, 0.25, 'square', 0.2);
        this.vibrate(65);
        break;
      case 'player_hurt':
        this.tone(now, 165, 58, 0.24, 'sawtooth', 0.28);
        this.noiseBurst(now, 0.14, 150, 420, 0.22);
        this.vibrate(80);
        break;
      case 'rhino_aim':
        this.tone(now, 110, 148, 0.36, 'sawtooth', 0.12);
        break;
      case 'rhino_charge':
        this.tone(now, 92, 46, 0.32, 'sawtooth', 0.22);
        this.noiseBurst(now, 0.26, 90, 260, 0.16);
        break;
      case 'rhino_enrage':
        this.tone(now, 130, 72, 0.55, 'sawtooth', 0.24);
        this.tone(now + 0.08, 195, 90, 0.5, 'triangle', 0.16);
        this.vibrate(95);
        break;
      case 'house_hit':
        this.noiseBurst(now, 0.28, 120, 560, 0.32);
        this.tone(now, 88, 36, 0.32, 'triangle', 0.34);
        this.vibrate(70);
        break;
      case 'villager_follow':
        this.tone(now, 440, 587.33, 0.18, 'triangle', 0.16);
        break;
      case 'villager_rescue':
        this.tone(now, 392, 392, 0.24, 'triangle', 0.18);
        this.tone(now + 0.09, 523.25, 523.25, 0.28, 'triangle', 0.18);
        this.tone(now + 0.18, 659.25, 659.25, 0.42, 'triangle', 0.16);
        break;
      case 'phase_boss':
        this.tone(now, 146.83, 146.83, 0.65, 'triangle', 0.24);
        this.tone(now + 0.22, 220, 110, 0.72, 'sawtooth', 0.16);
        this.vibrate(100);
        break;
      case 'fish_start':
        this.noiseBurst(now, 0.14, 480, 1150, 0.14);
        this.tone(now, 520, 320, 0.1, 'sine', 0.1);
        break;
      case 'fish_catch':
        this.noiseBurst(now, 0.18, 520, 1400, 0.18);
        this.tone(now, 440, 587.33, 0.18, 'triangle', 0.18);
        this.tone(now + 0.1, 659.25, 880, 0.28, 'triangle', 0.18);
        this.vibrate(30);
        break;
      case 'fish_miss':
        this.tone(now, 260, 175, 0.18, 'triangle', 0.12);
        break;
      case 'water_fill':
        this.noiseBurst(now, 0.22, 650, 1500, 0.14);
        this.tone(now, 330, 523.25, 0.22, 'sine', 0.16);
        this.tone(now + 0.12, 523.25, 659.25, 0.25, 'sine', 0.14);
        break;
      case 'exit_unlock':
        this.tone(now, 392, 392, 0.35, 'triangle', 0.2);
        this.tone(now + 0.14, 523.25, 523.25, 0.4, 'triangle', 0.2);
        this.tone(now + 0.28, 783.99, 783.99, 0.65, 'triangle', 0.2);
        break;
      case 'victory': {
        const chord = [293.66, 392.0, 440.0, 587.33, 783.99];
        chord.forEach((f, i) => {
          this.tone(now + i * 0.11, f, f, 0.9, 'triangle', 0.18);
        });
        break;
      }
      case 'defeat':
        this.tone(now, 220, 146.83, 0.55, 'triangle', 0.2);
        this.tone(now + 0.28, 146.83, 98, 0.85, 'sawtooth', 0.14);
        break;
      default:
        break;
    }
  }

  public playUiClick(): void {
    if (this.settings.sfxVolume <= 0.01 || !this.ctx || this.ctx.state !== 'running') return;
    this.tone(this.ctx.currentTime, 520, 340, 0.055, 'triangle', 0.1);
  }

  private vibrate(ms: number): void {
    if (!this.settings.vibrationEnabled) return;
    try {
      navigator.vibrate?.(ms);
    } catch {
      // Not supported on desktop browsers
    }
  }

  private tone(
    startTime: number,
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private noiseBurst(
    startTime: number,
    duration: number,
    filterStart: number,
    filterEnd: number,
    volume: number,
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    const sampleCount = Math.max(128, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(filterStart, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, filterEnd), startTime + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(startTime);
  }
}
