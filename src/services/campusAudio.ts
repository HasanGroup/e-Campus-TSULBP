/**
 * Procedural Web Audio API Campus Soundscape & Footstep Synthesizer
 * Zero external audio files required — 100% procedural synthesis.
 */
class CampusSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private breezeGain: GainNode | null = null;
  private fountainGain: GainNode | null = null;
  private enabled = false;
  private curHour = 10.5;
  private ambientTimer: number | null = null;
  private lastStepTime = 0;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      this.ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.setTargetAtTime(0.48, this.ctx.currentTime, 0.25);
      }
      this.startAmbientScheduler();
    } else {
      this.stopAmbientScheduler();
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
      }
    }
  }

  public updateEnvironment(timeHours: number, fountainProximity: number): void {
    this.curHour = timeHours;
    if (!this.enabled || !this.ctx || !this.breezeGain || !this.fountainGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const isDayBreeze = timeHours >= 6.5 && timeHours < 19.5;
    const targetBreeze = isDayBreeze ? 0.055 : 0.022;
    const clampedProx = Math.max(0, Math.min(1, fountainProximity));
    const targetFountain = clampedProx * clampedProx * 0.22;

    this.breezeGain.gain.setTargetAtTime(targetBreeze, now, 0.35);
    this.fountainGain.gain.setTargetAtTime(targetFountain, now, 0.2);
  }

  public triggerFootstep(isRunning: boolean): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const nowMs = performance.now();
    const interval = isRunning ? 295 : 445;
    if (nowMs - this.lastStepTime < interval) return;
    this.lastStepTime = nowMs;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 115 + Math.random() * 28;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.065);

    const vol = isRunning ? 0.065 : 0.042;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  private ensureContext(): void {
    if (this.ctx) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.connect(ctx.destination);
      this.masterGain = master;

      // Create 2-second seamless noise buffer
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // Soft pink/brown tilt
        data[i] = (lastOut + 0.05 * white) / 1.05;
        lastOut = data[i];
        data[i] *= 2.4;
      }

      // 1. Daytime Gentle Breeze Node
      const breezeSrc = ctx.createBufferSource();
      breezeSrc.buffer = noiseBuffer;
      breezeSrc.loop = true;

      const breezeFilter = ctx.createBiquadFilter();
      breezeFilter.type = 'lowpass';
      breezeFilter.frequency.value = 440;
      breezeFilter.Q.value = 0.7;

      const breezeGain = ctx.createGain();
      breezeGain.gain.value = 0.045;

      breezeSrc.connect(breezeFilter);
      breezeFilter.connect(breezeGain);
      breezeGain.connect(master);
      breezeSrc.start();
      this.breezeGain = breezeGain;

      // 2. Water Fountain Splash Node (modulated by distance)
      const fountainSrc = ctx.createBufferSource();
      fountainSrc.buffer = noiseBuffer;
      fountainSrc.loop = true;

      const fountainFilter = ctx.createBiquadFilter();
      fountainFilter.type = 'bandpass';
      fountainFilter.frequency.value = 1150;
      fountainFilter.Q.value = 0.75;

      const fountainGain = ctx.createGain();
      fountainGain.gain.value = 0.0;

      fountainSrc.connect(fountainFilter);
      fountainFilter.connect(fountainGain);
      fountainGain.connect(master);
      fountainSrc.start();
      this.fountainGain = fountainGain;
    } catch {
      // Ignore Web Audio restriction errors
    }
  }

  private startAmbientScheduler(): void {
    if (this.ambientTimer !== null) return;
    const scheduleNext = () => {
      if (!this.enabled) return;
      const isNightCrickets = this.curHour >= 19.5 || this.curHour < 6.5;
      if (isNightCrickets) {
        this.playCricketPulse();
        this.ambientTimer = window.setTimeout(
          scheduleNext,
          1300 + Math.random() * 1900
        );
      } else {
        this.playDistantBird();
        this.ambientTimer = window.setTimeout(
          scheduleNext,
          2600 + Math.random() * 4200
        );
      }
    };
    this.ambientTimer = window.setTimeout(scheduleNext, 900);
  }

  private stopAmbientScheduler(): void {
    if (this.ambientTimer !== null) {
      window.clearTimeout(this.ambientTimer);
      this.ambientTimer = null;
    }
  }

  private playDistantBird(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = Math.random() > 0.45 ? 2 : 3;
    const baseFreq = 2100 + Math.random() * 900;

    for (let i = 0; i < notes; i++) {
      const start = now + i * 0.14;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq + i * 180, start);
      osc.frequency.exponentialRampToValueAtTime(
        baseFreq + 420 + i * 90,
        start + 0.06
      );
      osc.frequency.exponentialRampToValueAtTime(baseFreq - 120, start + 0.11);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.018, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.115);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.12);
    }
  }

  private playCricketPulse(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const chirps = 3;
    const freq = 4100 + Math.random() * 240;

    for (let i = 0; i < chirps; i++) {
      const start = now + i * 0.07;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.012, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.048);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.052);
    }
  }
}

export const campusAudio = new CampusSoundEngine();
