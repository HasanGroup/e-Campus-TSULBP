/**
 * Procedural Web Audio API Campus Soundscape & Footstep Synthesizer
 * Zero external audio files required — 100% procedural synthesis.
 */
class CampusSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private speakerGain: GainNode | null = null;
  private recordDest: MediaStreamAudioDestinationNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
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

  public getRecordStream(): MediaStream | null {
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return null;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.recordDest) {
      try {
        this.recordDest = this.ctx.createMediaStreamDestination();
        this.masterGain.connect(this.recordDest);
      } catch {
        return null;
      }
    }
    return this.recordDest.stream;
  }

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
      if (this.masterGain && this.speakerGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.52, now, 0.25);
        this.speakerGain.gain.cancelScheduledValues(now);
        this.speakerGain.gain.setTargetAtTime(1.0, now, 0.2);
      }
      this.startAmbientScheduler();
    } else {
      this.stopAmbientScheduler();
      if (this.speakerGain && this.ctx && !this.trailerActive) {
        this.speakerGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.speakerGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
      }
    }
  }

  public setTrailerScore(active: boolean, muted = false): void {
    this.trailerActive = active;
    this.trailerMuted = muted;

    if (active) {
      this.ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.ctx || !this.masterGain || !this.speakerGain) return;
      const now = this.ctx.currentTime;
      // Keep masterGain active for recording stream; mute speakers independently if needed
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.62, now, 0.25);
      this.speakerGain.gain.cancelScheduledValues(now);
      this.speakerGain.gain.setTargetAtTime(muted ? 0.0001 : 1.0, now, 0.15);

      if (!this.trailerGain) {
        const tGain = this.ctx.createGain();
        tGain.gain.setValueAtTime(0.0001, now);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 380;
        filter.Q.value = 0.9;

        const osc1 = this.ctx.createOscillator();
        osc1.type = 'sawtooth';
        osc1.frequency.setValueAtTime(55, now);

        const osc2 = this.ctx.createOscillator();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(110, now);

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
      this.trailerGain.gain.setTargetAtTime(0.16, now, 0.35);
      this.startTrailerArp();
    } else {
      this.stopTrailerArp();
      if (this.ctx && this.trailerGain) {
        const now = this.ctx.currentTime;
        this.trailerGain.gain.cancelScheduledValues(now);
        this.trailerGain.gain.setTargetAtTime(0.0001, now, 0.2);
      }
      if (!this.enabled && this.ctx && this.speakerGain) {
        this.speakerGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.2);
      }
    }
  }

  private playBeatKick(now: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(132, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.13);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  private playBeatSnare(now: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'highpass';
    bp.frequency.value = 1150;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.15);
  }

  private playBeatHat(now: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5400;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.036, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.055);
  }

  private startTrailerArp(): void {
    if (this.trailerTimer !== null) return;
    this.trailerNoteIdx = 0;
    // 104 BPM Rockstar / GTA West-Coast Minor Groove (8th-note grid = 288ms)
    const chords = [
      [220.0, 261.63, 329.63, 440.0], // Am
      [196.0, 246.94, 293.66, 392.0], // G
      [174.61, 220.0, 261.63, 349.23], // F
      [164.81, 246.94, 329.63, 493.88], // Em
    ];
    const tickStep = () => {
      if (!this.trailerActive || !this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const step = this.trailerNoteIdx % 8;
      const bar = Math.floor(this.trailerNoteIdx / 8) % chords.length;
      const chord = chords[bar];
      this.trailerNoteIdx++;

      if (this.trailerPadOsc1 && this.trailerPadOsc2) {
        const bassHz = chord[0] * 0.25;
        this.trailerPadOsc1.frequency.setTargetAtTime(bassHz, now, 0.16);
        this.trailerPadOsc2.frequency.setTargetAtTime(bassHz * 2, now, 0.16);
      }

      // Kick on 0, 3, 4 · Snare on 2, 6 · Hats on every offbeat
      if (step === 0 || step === 3 || step === 4) {
        this.playBeatKick(now);
      }
      if (step === 2 || step === 6) {
        this.playBeatSnare(now);
      }
      if (step % 2 === 1) {
        this.playBeatHat(now);
      }

      // Deep synth bass pluck on steps 0, 2, 4, 6
      if (step % 2 === 0) {
        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bOsc.type = 'sawtooth';
        const bFreq = chord[0] * (step === 6 ? 0.375 : 0.25);
        bOsc.frequency.setValueAtTime(bFreq, now);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(480, now);
        lp.frequency.exponentialRampToValueAtTime(140, now + 0.22);
        bGain.gain.setValueAtTime(0.0001, now);
        bGain.gain.linearRampToValueAtTime(0.11, now + 0.015);
        bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
        bOsc.connect(lp);
        lp.connect(bGain);
        bGain.connect(this.masterGain);
        bOsc.start(now);
        bOsc.stop(now + 0.26);
      }

      // Bright melodic chime stab on accents
      if (step === 0 || step === 3 || step === 5) {
        const freq = chord[(bar + step) % chord.length];
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.055, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.58);
      }

      this.trailerTimer = window.setTimeout(tickStep, 288);
    };
    this.trailerTimer = window.setTimeout(tickStep, 60);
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
    this.emitFootstepPulse(isRunning);
  }

  public triggerStoryFootstep(isRunning: boolean): void {
    if (!this.trailerActive || !this.ctx || !this.masterGain) return;
    this.emitFootstepPulse(isRunning);
  }

  private emitFootstepPulse(isRunning: boolean): void {
    if (!this.ctx || !this.masterGain) return;
    const nowMs = performance.now();
    const interval = isRunning ? 265 : 430;
    if (nowMs - this.lastStepTime < interval) return;
    this.lastStepTime = nowMs;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 118 + Math.random() * 28;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.065);

    const vol = isRunning ? 0.075 : 0.045;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  public playStoryElevatorDing(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    for (const [idx, freq] of [784, 1046.5].entries()) {
      const t = now + idx * 0.14;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.085, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.58);
    }
  }

  public playStoryElevatorAlertSparks(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // 3 warning beeps
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.36;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.setValueAtTime(620, t + 0.1);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.075, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.22);
    }
    // Electric spark crackle bursts
    if (this.noiseBuffer) {
      for (let s = 0; s < 4; s++) {
        const st = now + s * 0.22 + Math.random() * 0.06;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 2600 + s * 350;
        bp.Q.value = 1.6;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, st);
        g.gain.linearRampToValueAtTime(0.14, st + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 0.11);
        src.connect(bp);
        bp.connect(g);
        g.connect(this.masterGain);
        src.start(st);
        src.stop(st + 0.12);
      }
    }
  }

  public playStoryDroneLaunch(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 1.25);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.07, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.5);
  }

  public playStoryGoalCheer(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Kick punch + double referee whistle + stadium roar swell
    this.playBallKick(1.6);
    this.playRefereeWhistle(1.5);
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(680, now);
      bp.frequency.linearRampToValueAtTime(1250, now + 0.9);
      bp.Q.value = 0.7;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + 0.08);
      g.gain.linearRampToValueAtTime(0.18, now + 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now + 0.08);
      src.stop(now + 2.5);
    }
  }

  public playStoryAwardFanfare(): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const masterGain = this.masterGain;
    const now = ctx.currentTime;
    // Triumphant brass-like chord arpeggio (C5 - E5 - G5 - C6)
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.13;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(t);
      osc.stop(t + 1.2);
    });
    // Warm conference applause burst
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1450;
      bp.Q.value = 0.85;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + 0.05);
      g.gain.linearRampToValueAtTime(0.14, now + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now + 0.05);
      src.stop(now + 2.7);
    }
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
      master.gain.setValueAtTime(0.52, ctx.currentTime);

      const speaker = ctx.createGain();
      speaker.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.connect(speaker);
      speaker.connect(ctx.destination);

      if (this.recordDest) {
        master.connect(this.recordDest);
      }

      this.masterGain = master;
      this.speakerGain = speaker;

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
      this.noiseBuffer = noiseBuffer;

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
