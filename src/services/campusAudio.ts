/**
 * Procedural Web Audio API Campus Soundscape & Footstep Synthesizer
 * Zero external audio files required — 100% procedural synthesis.
 */
class CampusSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private breezeGain: GainNode | null = null;
  private fountainGain: GainNode | null = null;
  private murmurGain: GainNode | null = null;
  private conferenceGain: GainNode | null = null;
  private stadiumGain: GainNode | null = null;
  private enabled = false;
  private curHour = 10.5;
  private curConferenceProx = 0;
  private curStadiumProx = 0;
  private curCampusOpen = true;
  private ambientTimer: number | null = null;
  private lastStepTime = 0;
  private trailerActive = false;
  private trailerMuted = false;
  private trailerGain: GainNode | null = null;
  private trailerPadOsc1: OscillatorNode | null = null;
  private trailerPadOsc2: OscillatorNode | null = null;
  private trailerTimer: number | null = null;
  private trailerNoteIdx = 0;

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
      if (this.masterGain && this.ctx && !this.trailerActive) {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
      }
    }
  }

  public setTrailerScore(active: boolean, muted = false): void {
    this.trailerActive = active;
    this.trailerMuted = muted;

    if (active && !muted) {
      this.ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.55, now, 0.3);

      if (!this.trailerGain) {
        const tGain = this.ctx.createGain();
        tGain.gain.setValueAtTime(0.0001, now);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 340;
        filter.Q.value = 0.8;

        const osc1 = this.ctx.createOscillator();
        osc1.type = 'triangle';
        osc1.frequency.setValueAtTime(55, now); // Deep A1 bass pad

        const osc2 = this.ctx.createOscillator();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(110, now); // Warm A2 harmonic

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(tGain);
        tGain.connect(this.masterGain);
        osc1.start(now);
        osc2.start(now);

        this.trailerGain = tGain;
        this.trailerPadOsc1 = osc1;
        this.trailerPadOsc2 = osc2;
      }

      this.trailerGain.gain.cancelScheduledValues(now);
      this.trailerGain.gain.setTargetAtTime(0.24, now, 0.45);
      this.startTrailerArp();
    } else {
      this.stopTrailerArp();
      if (this.ctx && this.trailerGain) {
        const now = this.ctx.currentTime;
        this.trailerGain.gain.cancelScheduledValues(now);
        this.trailerGain.gain.setTargetAtTime(0.0001, now, 0.2);
      }
      if (!this.enabled && this.ctx && this.masterGain) {
        this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.25);
      }
    }
  }

  private startTrailerArp(): void {
    if (this.trailerTimer !== null) return;
    // Cinematic D-minor / A-minor uplifting progression (Hz)
    const chords = [
      [220.0, 261.63, 329.63, 440.0],
      [196.0, 246.94, 293.66, 392.0],
      [174.61, 220.0, 261.63, 349.23],
      [164.81, 246.94, 329.63, 493.88],
    ];
    const tickNote = () => {
      if (!this.trailerActive || this.trailerMuted || !this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const chord = chords[Math.floor(this.trailerNoteIdx / 4) % chords.length];
      const freq = chord[this.trailerNoteIdx % chord.length];
      this.trailerNoteIdx++;

      if (this.trailerPadOsc1 && this.trailerPadOsc2) {
        const bassHz = chord[0] * 0.25;
        this.trailerPadOsc1.frequency.setTargetAtTime(bassHz, now, 0.25);
        this.trailerPadOsc2.frequency.setTargetAtTime(bassHz * 2, now, 0.25);
      }

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.065, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.5);

      this.trailerTimer = window.setTimeout(tickNote, 820);
    };
    this.trailerTimer = window.setTimeout(tickNote, 120);
  }

  private stopTrailerArp(): void {
    if (this.trailerTimer !== null) {
      window.clearTimeout(this.trailerTimer);
      this.trailerTimer = null;
    }
  }

  public updateEnvironment(
    timeHours: number,
    fountainProximity: number,
    conferenceProximity = 0,
    stadiumProximity = 0,
    isCampusOpen = true,
    isBreakMode = false
  ): void {
    this.curHour = timeHours;
    this.curConferenceProx = Math.max(0, Math.min(1, conferenceProximity));
    this.curStadiumProx = Math.max(0, Math.min(1, stadiumProximity));
    this.curCampusOpen = isCampusOpen;

    if (
      !this.enabled ||
      !this.ctx ||
      !this.breezeGain ||
      !this.fountainGain ||
      !this.murmurGain ||
      !this.conferenceGain ||
      !this.stadiumGain
    ) {
      return;
    }

    const now = this.ctx.currentTime;
    const isDayBreeze = timeHours >= 6.5 && timeHours < 19.5;
    const targetBreeze = isDayBreeze ? 0.05 : 0.022;
    const clampedFountain = Math.max(0, Math.min(1, fountainProximity));
    const targetFountain = clampedFountain * clampedFountain * 0.22;

    const targetMurmur = isCampusOpen ? (isBreakMode ? 0.042 : 0.018) : 0.0001;
    const targetConf = isCampusOpen
      ? this.curConferenceProx * this.curConferenceProx * 0.09
      : 0.0001;
    const targetStadium = isCampusOpen
      ? this.curStadiumProx * this.curStadiumProx * 0.11
      : 0.0001;

    this.breezeGain.gain.setTargetAtTime(targetBreeze, now, 0.35);
    this.fountainGain.gain.setTargetAtTime(targetFountain, now, 0.2);
    this.murmurGain.gain.setTargetAtTime(targetMurmur, now, 0.4);
    this.conferenceGain.gain.setTargetAtTime(targetConf, now, 0.25);
    this.stadiumGain.gain.setTargetAtTime(targetStadium, now, 0.25);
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

      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.05 * white) / 1.05;
        lastOut = data[i];
        data[i] *= 2.4;
      }

      const createFilteredBed = (
        type: BiquadFilterType,
        freq: number,
        q: number,
        initialGain: number
      ): GainNode => {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        src.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = type;
        filter.frequency.value = freq;
        filter.Q.value = q;

        const gain = ctx.createGain();
        gain.gain.value = initialGain;

        src.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        src.start();
        return gain;
      };

      // 1. Daytime Gentle Breeze
      this.breezeGain = createFilteredBed('lowpass', 440, 0.7, 0.045);
      // 2. Water Fountain Splash
      this.fountainGain = createFilteredBed('bandpass', 1150, 0.75, 0.0);
      // 3. Daytime Campus Student Murmur
      this.murmurGain = createFilteredBed('bandpass', 620, 1.1, 0.0);
      // 4. Rectorate F6 Conference Hall Room Tone
      this.conferenceGain = createFilteredBed('bandpass', 480, 1.4, 0.0);
      // 5. Stadium & Sports Hall Crowd Bed
      this.stadiumGain = createFilteredBed('bandpass', 880, 0.9, 0.0);
    } catch {
      // Ignore Web Audio restriction errors
    }
  }

  private startAmbientScheduler(): void {
    if (this.ambientTimer !== null) return;
    const scheduleNext = () => {
      if (!this.enabled) return;
      const isNightCrickets = this.curHour >= 19.5 || this.curHour < 6.5;

      if (this.curCampusOpen && this.curStadiumProx > 0.2 && !isNightCrickets) {
        if (Math.random() > 0.45) {
          this.playRefereeWhistle(this.curStadiumProx);
        } else {
          this.playBallKick(this.curStadiumProx);
        }
      }

      if (this.curCampusOpen && this.curConferenceProx > 0.25 && !isNightCrickets) {
        this.playConferenceCadence(this.curConferenceProx);
      }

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
          2200 + Math.random() * 3200
        );
      }
    };
    this.ambientTimer = window.setTimeout(scheduleNext, 850);
  }

  private stopAmbientScheduler(): void {
    if (this.ambientTimer !== null) {
      window.clearTimeout(this.ambientTimer);
      this.ambientTimer = null;
    }
  }

  private playRefereeWhistle(prox: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(0.036, 0.038 * prox);
    for (const freq of [2840, 3060]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq + 90, now + 0.08);
      osc.frequency.linearRampToValueAtTime(freq - 40, now + 0.24);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.28);
    }
  }

  private playBallKick(prox: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055 * prox, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  private playConferenceCadence(prox: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const base = 155 + Math.random() * 45;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.linearRampToValueAtTime(base + 28, now + 0.24);
    osc.frequency.linearRampToValueAtTime(base - 14, now + 0.55);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.018 * prox, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.62);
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
      gain.gain.linearRampToValueAtTime(0.016, start + 0.02);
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
