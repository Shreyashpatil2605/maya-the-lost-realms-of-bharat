import type { RegionId } from '../types/game';

export type MusicTrackId =
  | 'menu'
  | RegionId
  | 'tactical';

interface TrackConfig {
  tempoMs: number;
  melody: number[];
  drone: number[];
  wave: OscillatorType;
  harmWave: OscillatorType;
  noteDur: number;
  accentEvery?: number;
}

const TRACKS: Record<MusicTrackId, TrackConfig> = {
  menu: {
    tempoMs: 520,
    // Bhupali pentatonic (D4, E4, F#4, A4, B4, D5)
    melody: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 493.88, 440.0],
    drone: [146.83, 220.0],
    wave: 'triangle',
    harmWave: 'sine',
    noteDur: 0.42,
  },
  forgotten_village: {
    tempoMs: 480,
    // Peaceful flute & folk Bhupali
    melody: [293.66, 369.99, 440.0, 587.33, 493.88, 440.0, 369.99, 329.63],
    drone: [146.83, 220.0],
    wave: 'sine',
    harmWave: 'triangle',
    noteDur: 0.45,
    accentEvery: 4,
  },
  temple_of_echoes: {
    tempoMs: 680,
    // Mysterious spiritual temple bells & tanpura (D, F, G#, A, C#, D5)
    melody: [293.66, 0, 349.23, 415.3, 440.0, 0, 554.37, 440.0],
    drone: [146.83, 220.0],
    wave: 'sine',
    harmWave: 'sine',
    noteDur: 0.72,
    accentEvery: 2,
  },
  desert_kingdom: {
    tempoMs: 390,
    // Desert folk Bhairav / Hijaz (D4, Eb4, F#4, G4, A4, Bb4, F#4, D4)
    melody: [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 369.99, 293.66],
    drone: [146.83, 220.0],
    wave: 'triangle',
    harmWave: 'square',
    noteDur: 0.28,
    accentEvery: 2,
  },
  sky_citadel: {
    tempoMs: 440,
    // Airy celestial high arpeggio (A4, C#5, E5, G#5, B5, E5, C#5, A4)
    melody: [440.0, 554.37, 659.25, 830.61, 987.77, 659.25, 554.37, 440.0],
    drone: [220.0, 329.63],
    wave: 'sine',
    harmWave: 'triangle',
    noteDur: 0.55,
    accentEvery: 3,
  },
  tactical: {
    tempoMs: 280,
    // Energetic battle rhythm
    melody: [220.0, 261.63, 329.63, 293.66, 220.0, 349.23, 329.63, 261.63],
    drone: [110.0, 164.81],
    wave: 'sawtooth',
    harmWave: 'square',
    noteDur: 0.2,
    accentEvery: 2,
  },
};

class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private musicEnabled = true;
  private sfxEnabled = true;
  private musicVolume = 0.65;
  private bgmTimer: number | null = null;
  private fadeTimer: number | null = null;
  private currentTrack: MusicTrackId = 'menu';
  private noteIdx = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.bgmGain && this.ctx) {
      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.setValueAtTime(
        this.musicEnabled ? this.musicVolume : 0,
        this.ctx.currentTime,
      );
      this.bgmGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  getMusicVolume(): number {
    return this.musicVolume;
  }

  getCurrentTrack(): MusicTrackId {
    return this.currentTrack;
  }

  setMusicVolume(volume: number): void {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    if (this.ctx && this.bgmGain && this.musicEnabled) {
      this.bgmGain.gain.setTargetAtTime(
        this.musicVolume,
        this.ctx.currentTime,
        0.08,
      );
    }
  }

  setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (enabled) {
      this.startMusic(this.currentTrack);
    } else {
      this.stopMusic();
    }
  }

  setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
  }

  switchTrack(track: MusicTrackId): void {
    if (this.currentTrack === track && this.bgmTimer !== null) {
      return;
    }
    this.currentTrack = track;
    if (!this.musicEnabled) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.bgmGain) {
      this.startMusic(track);
      return;
    }

    if (this.bgmTimer === null) {
      this.startMusic(track);
      return;
    }

    // Fade out current track, switch loop, fade in new track
    if (this.fadeTimer !== null) {
      window.clearTimeout(this.fadeTimer);
    }
    this.bgmGain.gain.setTargetAtTime(0.001, ctx.currentTime, 0.12);
    this.fadeTimer = window.setTimeout(() => {
      this.fadeTimer = null;
      this.stopIntervalOnly();
      this.startMusic(track);
    }, 320);
  }

  startMusic(track: MusicTrackId = this.currentTrack): void {
    this.currentTrack = track;
    if (!this.musicEnabled) return;
    if (this.bgmTimer !== null) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.bgmGain) return;

    this.bgmGain.gain.setValueAtTime(0.001, ctx.currentTime);
    this.bgmGain.gain.setTargetAtTime(this.musicVolume, ctx.currentTime, 0.25);
    this.noteIdx = 0;

    const cfg = TRACKS[track] || TRACKS.menu;
    this.bgmTimer = window.setInterval(() => {
      if (!this.musicEnabled) return;
      const idx = this.noteIdx;
      this.noteIdx += 1;
      const freq = cfg.melody[idx % cfg.melody.length];
      if (freq > 0) {
        this.playBgmTone(freq, cfg.noteDur, cfg.wave, 0.045);
      }
      if (idx % 4 === 0) {
        const droneFreq = cfg.drone[(idx / 4) % cfg.drone.length];
        this.playBgmTone(droneFreq, cfg.tempoMs / 250, 'sine', 0.028);
      }
      if (cfg.accentEvery && idx % cfg.accentEvery === 0 && freq > 0) {
        this.playBgmTone(freq * 1.5, cfg.noteDur * 0.65, cfg.harmWave, 0.018);
      }
    }, cfg.tempoMs);
  }

  private stopIntervalOnly(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  stopMusic(): void {
    if (this.fadeTimer !== null) {
      window.clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }
    this.stopIntervalOnly();
    if (this.ctx && this.bgmGain) {
      this.bgmGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
    }
  }

  playCoin(): void {
    if (!this.sfxEnabled) return;
    this.playSfxTone(659.25, 0.08, 'square', 0.05);
    window.setTimeout(() => this.playSfxTone(880, 0.14, 'square', 0.05), 70);
  }

  playAttack(): void {
    if (!this.sfxEnabled) return;
    this.playSfxTone(220, 0.09, 'sawtooth', 0.05);
  }

  playSpecial(): void {
    if (!this.sfxEnabled) return;
    this.playSfxTone(329.63, 0.18, 'triangle', 0.07);
    window.setTimeout(() => this.playSfxTone(493.88, 0.22, 'triangle', 0.06), 60);
  }

  playHit(): void {
    if (!this.sfxEnabled) return;
    this.playSfxTone(110, 0.14, 'sawtooth', 0.07);
  }

  playInteract(): void {
    if (!this.sfxEnabled) return;
    this.playSfxTone(523.25, 0.1, 'sine', 0.05);
  }

  playQuestComplete(): void {
    if (!this.sfxEnabled) return;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      window.setTimeout(() => this.playSfxTone(n, 0.16, 'triangle', 0.06), idx * 90);
    });
  }

  playJump(): void {
    if (!this.sfxEnabled) return;
    this.playSfxTone(330, 0.07, 'sine', 0.04);
    window.setTimeout(() => this.playSfxTone(495, 0.08, 'sine', 0.035), 40);
  }

  playTrap(): void {
    if (!this.sfxEnabled) return;
    this.playSfxTone(150, 0.12, 'sawtooth', 0.06);
  }

  playLoot(): void {
    if (!this.sfxEnabled) return;
    this.playSfxTone(587.33, 0.08, 'triangle', 0.05);
    window.setTimeout(() => this.playSfxTone(880, 0.14, 'triangle', 0.055), 65);
  }

  private playBgmTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmGain) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSec);

    osc.connect(gain);
    gain.connect(this.bgmGain);
    osc.start();
    osc.stop(ctx.currentTime + durationSec + 0.02);
  }

  private playSfxTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationSec);
  }
}

export const SoundEngine = new RetroSoundEngine();
