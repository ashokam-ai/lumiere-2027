import {
  buildCrackleSchedule,
  generateBrownNoiseSamples,
  generatePinkNoiseSamples,
  generateWarmHallImpulse,
} from './foleyDsp';

/**
 * Warm, realistic acoustic Foley & orchestral Web Audio API engine for Lumière 2027:
 * - Always-on Foley SFX bus (works reliably whether BGM is OFF or ON) mastered through
 *   a gentle analog warmth EQ, soft limiter/compressor, and stereo darkened concert-hall
 *   convolution reverb so NO interaction ever sounds like a cheap beep or cartoon noise.
 * - Acoustic families:
 *   1. Tower Lights & Jewel Orbs: Soft acoustic concert-harp plucks & crystal glass resonance.
 *   2. Gift Box Open (Paper Blast): Layered filtered pink-noise tissue-paper rustle & warm pop.
 *   3. Sky-Shots & Fireworks: Muffled mortar puff, layered low-pass noise + sub-bass rumble,
 *      and soft organic ember crackles.
 *   4. Envelope & Buttons: Muffled heavy cotton paper-slide & soft damped mechanical click.
 * - Background music toggle: Gentle 'Auld Lang Syne' acoustic piano, harp, and bronze bell.
 */
interface MelodyStep {
  note: number;
  dur: number;
  chord?: number[];
  towerBell?: number;
  arp?: number[];
}

const AULD_LANG_SYNE_SCORE: MelodyStep[] = [
  { note: 293.66, dur: 1.0, chord: [196.0, 246.94, 293.66], towerBell: 196.0 },
  { note: 392.0, dur: 1.5, arp: [392.0, 493.88, 587.33, 783.99] },
  { note: 392.0, dur: 0.5 },
  { note: 392.0, dur: 1.0, chord: [196.0, 246.94, 293.66] },
  { note: 493.88, dur: 1.0 },
  { note: 440.0, dur: 1.5, chord: [146.83, 220.0, 293.66, 369.99], arp: [440.0, 587.33, 739.99] },
  { note: 392.0, dur: 0.5 },
  { note: 440.0, dur: 1.0 },
  { note: 493.88, dur: 1.0 },

  { note: 392.0, dur: 1.5, chord: [196.0, 246.94, 293.66, 392.0], towerBell: 246.94 },
  { note: 392.0, dur: 0.5 },
  { note: 493.88, dur: 1.0 },
  { note: 587.33, dur: 1.0, arp: [587.33, 739.99, 880.0, 1174.66] },
  { note: 659.25, dur: 2.5, chord: [130.81, 196.0, 261.63, 329.63], arp: [523.25, 659.25, 783.99, 1046.5] },

  { note: 659.25, dur: 1.0, chord: [130.81, 196.0, 261.63, 329.63] },
  { note: 587.33, dur: 1.5, chord: [196.0, 246.94, 293.66], towerBell: 293.66 },
  { note: 493.88, dur: 0.5 },
  { note: 493.88, dur: 1.0 },
  { note: 392.0, dur: 1.0, arp: [392.0, 493.88, 587.33] },
  { note: 440.0, dur: 1.5, chord: [146.83, 220.0, 293.66, 369.99] },
  { note: 392.0, dur: 0.5 },
  { note: 440.0, dur: 1.0 },
  { note: 493.88, dur: 1.0 },

  { note: 392.0, dur: 1.5, chord: [164.81, 196.0, 246.94, 329.63] },
  { note: 329.63, dur: 0.5 },
  { note: 329.63, dur: 1.0, chord: [130.81, 196.0, 261.63, 329.63] },
  { note: 293.66, dur: 1.0, chord: [146.83, 220.0, 293.66, 369.99] },
  { note: 392.0, dur: 2.5, chord: [196.0, 246.94, 293.66, 392.0], towerBell: 196.0, arp: [392.0, 493.88, 587.33, 783.99, 987.77] },

  { note: 659.25, dur: 1.0, chord: [130.81, 196.0, 261.63, 329.63] },
  { note: 587.33, dur: 1.5, chord: [196.0, 246.94, 293.66], towerBell: 293.66 },
  { note: 493.88, dur: 0.5 },
  { note: 493.88, dur: 1.0 },
  { note: 392.0, dur: 1.0, arp: [493.88, 587.33, 783.99] },
  { note: 440.0, dur: 1.5, chord: [146.83, 220.0, 293.66, 369.99] },
  { note: 392.0, dur: 0.5 },
  { note: 440.0, dur: 1.0 },
  { note: 659.25, dur: 1.0 },
  { note: 587.33, dur: 1.5, chord: [196.0, 246.94, 293.66] },
  { note: 493.88, dur: 0.5 },
  { note: 493.88, dur: 1.0 },
  { note: 587.33, dur: 1.0 },
  { note: 659.25, dur: 2.5, chord: [130.81, 196.0, 261.63, 329.63], arp: [523.25, 659.25, 783.99, 1046.5] },

  { note: 783.99, dur: 1.0, chord: [196.0, 246.94, 293.66, 392.0], towerBell: 196.0 },
  { note: 659.25, dur: 1.5, arp: [587.33, 783.99, 987.77] },
  { note: 587.33, dur: 0.5 },
  { note: 493.88, dur: 1.0, chord: [196.0, 246.94, 293.66] },
  { note: 392.0, dur: 1.0 },
  { note: 440.0, dur: 1.5, chord: [146.83, 220.0, 293.66, 369.99] },
  { note: 392.0, dur: 0.5 },
  { note: 440.0, dur: 1.0 },
  { note: 493.88, dur: 1.0 },
  { note: 392.0, dur: 1.5, chord: [164.81, 196.0, 246.94, 329.63] },
  { note: 329.63, dur: 0.5 },
  { note: 293.66, dur: 1.0, chord: [146.83, 220.0, 293.66] },
  { note: 392.0, dur: 3.0, chord: [196.0, 246.94, 293.66, 392.0], towerBell: 196.0, arp: [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66] },
];

class CelebrationAudioEngine {
  private ctx: AudioContext | null = null;
  private musicBus: GainNode | null = null;
  private sfxDryBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private pinkBuffer: AudioBuffer | null = null;
  private brownBuffer: AudioBuffer | null = null;
  private stepTimeout: number | null = null;
  private musicPlaying = false;
  private stepIndex = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      // Soft analog mastering chain (gentle low warmth, silk treble rolloff, zero digital clipping)
      const masterWarmth = ctx.createBiquadFilter();
      masterWarmth.type = 'lowshelf';
      masterWarmth.frequency.value = 180;
      masterWarmth.gain.value = 2.0;

      const masterSilk = ctx.createBiquadFilter();
      masterSilk.type = 'lowpass';
      masterSilk.frequency.value = 7200;
      masterSilk.Q.value = 0.55;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 24;
      compressor.ratio.value = 3.2;
      compressor.attack.value = 0.012;
      compressor.release.value = 0.24;

      masterWarmth.connect(masterSilk);
      masterSilk.connect(compressor);
      compressor.connect(ctx.destination);

      // Stereo darkened Parisian hall convolution reverb for silky acoustic decay
      const convolver = ctx.createConvolver();
      const ir = generateWarmHallImpulse(ctx.sampleRate, 2.35, 202755);
      const irBuf = ctx.createBuffer(2, ir.left.length, ctx.sampleRate);
      irBuf.copyToChannel(ir.left, 0);
      irBuf.copyToChannel(ir.right, 1);
      convolver.buffer = irBuf;

      const reverbReturn = ctx.createGain();
      reverbReturn.gain.value = 0.42;
      convolver.connect(reverbReturn);
      reverbReturn.connect(masterWarmth);

      const reverbSend = ctx.createGain();
      reverbSend.gain.value = 1.0;
      reverbSend.connect(convolver);
      this.reverbSend = reverbSend;

      // Dedicated always-on SFX Foley bus (never muted when BGM is paused!)
      const sfxDryBus = ctx.createGain();
      sfxDryBus.gain.value = 0.85;
      sfxDryBus.connect(masterWarmth);
      this.sfxDryBus = sfxDryBus;

      // Separate background music bus
      const musicBus = ctx.createGain();
      musicBus.gain.value = 0.34;
      musicBus.connect(masterWarmth);
      this.musicBus = musicBus;

      // Cached long acoustic noise textures (generated once!)
      const noiseLen = Math.floor(ctx.sampleRate * 3.0);
      this.pinkBuffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
      this.pinkBuffer.copyToChannel(generatePinkNoiseSamples(noiseLen, 202701), 0);

      this.brownBuffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
      this.brownBuffer.copyToChannel(generateBrownNoiseSamples(noiseLen, 202709), 0);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMusicPlaying(): boolean {
    return this.musicPlaying;
  }

  public startMusic(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicBus) return;
    this.stopTimer();
    this.musicPlaying = true;
    const now = ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setTargetAtTime(0.34, now, 0.08);
    this.stepIndex = 0;
    this.scheduleNextScoreStep();
  }

  private scheduleNextScoreStep(): void {
    if (!this.musicPlaying || !this.ctx || !this.musicBus) return;
    const beatMs = 520;
    const step = AULD_LANG_SYNE_SCORE[this.stepIndex % AULD_LANG_SYNE_SCORE.length];
    this.stepIndex += 1;

    if (this.ctx.state === 'running') {
      const now = this.ctx.currentTime;
      this.playAcousticPianoNote(this.musicBus, step.note, 0.14, Math.max(1.3, step.dur * 0.95), now, 0.28);

      if (step.chord) {
        step.chord.forEach((f, idx) => {
          this.playAcousticPianoNote(this.musicBus!, f, 0.048, 2.9, now + idx * 0.022, 0.34);
        });
      }

      if (step.towerBell) {
        this.playWarmBronzeBell(this.musicBus, step.towerBell, 0.072, 3.6, now, 0.42);
      }

      if (step.arp) {
        step.arp.forEach((f, idx) => {
          this.playAcousticHarpPluck(this.musicBus!, f, 0.062, 1.8, now + 0.08 + idx * 0.092, 0.38);
        });
      }
    }

    this.stepTimeout = window.setTimeout(() => {
      this.scheduleNextScoreStep();
    }, step.dur * beatMs);
  }

  private stopTimer(): void {
    if (this.stepTimeout !== null) {
      window.clearTimeout(this.stepTimeout);
      this.stepTimeout = null;
    }
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    this.stopTimer();
  }

  public toggleMusic(): boolean {
    if (this.musicPlaying) {
      this.stopMusic();
      return false;
    }
    this.startMusic();
    return true;
  }

  // =========================================================================
  // 1. TOWER LIGHTS & JEWEL ORBS: Warm Acoustic Harp Pluck / Crystal Resonance
  // =========================================================================

  /**
   * Tower Sparkle / Ignite Lights: Warm concert-harp glissando chord + velvet crystal resonance.
   * Always plays on click even when BGM is OFF.
   */
  public playIgniteCore(): void {
    const ctx = this.ensureContext();
    const bus = this.sfxDryBus;
    if (!ctx || !bus) return;
    const now = ctx.currentTime;

    // Gentle resonant warm wooden-harp glissando in G major 9
    const harpChord = [196.0, 293.66, 392.0, 493.88, 587.33, 739.99, 987.77];
    harpChord.forEach((freq, idx) => {
      this.playAcousticHarpPluck(bus, freq, 0.115 - idx * 0.008, 2.5, now + idx * 0.058, 0.62);
    });

    // Subtle soft crystal glass shimmer hovering above the harp chord
    this.playCrystalResonance(bus, 783.99, 0.048, 2.8, now + 0.18, 0.72);
    this.playCrystalResonance(bus, 1174.66, 0.036, 2.6, now + 0.3, 0.78);
  }

  /**
   * Jewel / Star / Ornament Tap: Soft rubbed-crystal glass resonance paired with warm harp core.
   * Always plays on click even when BGM is OFF.
   */
  public playGlassChime(frequency: number): void {
    const ctx = this.ensureContext();
    const bus = this.sfxDryBus;
    if (!ctx || !bus) return;
    const now = ctx.currentTime;
    const warmFreq = Math.max(392.0, Math.min(1046.5, frequency));

    // Gentle rounded acoustic harp touch gives natural attack without harsh beep click
    this.playAcousticHarpPluck(bus, warmFreq, 0.095, 2.1, now, 0.56);
    // Smooth warm wineglass crystal resonance decaying in our stereo hall reverb
    this.playCrystalResonance(bus, warmFreq * 1.5, 0.042, 2.45, now + 0.014, 0.78);
  }

  public playChimeBell(freq: number): void {
    this.playGlassChime(freq);
  }

  /**
   * Parachute / Shooting Star Drop: Airy golden silk canopy puff catching breeze + soft harp flutter.
   * Always plays on click even when BGM is OFF.
   */
  public playBirdCatch(): void {
    const ctx = this.ensureContext();
    const bus = this.sfxDryBus;
    if (!ctx || !bus) return;
    const now = ctx.currentTime;

    // Soft silk parachute unfurling breeze (low-pass pink noise swell, zero harsh hiss)
    this.playFilteredNoiseBurst(bus, this.pinkBuffer, {
      startTime: now,
      duration: 0.52,
      filterType: 'bandpass',
      freqStart: 280,
      freqPeak: 720,
      freqEnd: 360,
      q: 0.9,
      gain: 0.16,
      attack: 0.09,
      reverbMix: 0.45,
    });

    // Delicate floating harp harmonic notes
    [523.25, 659.25, 783.99, 987.77].forEach((freq, idx) => {
      this.playAcousticHarpPluck(bus, freq, 0.072, 1.9, now + 0.04 + idx * 0.072, 0.65);
    });
  }

  /**
   * Wish Stars Launch: Ascending warm concert-harp swell into lush Parisian hall decay.
   * Always plays on click even when BGM is OFF.
   */
  public playWishStarsLaunch(): void {
    const ctx = this.ensureContext();
    const bus = this.sfxDryBus;
    if (!ctx || !bus) return;
    const now = ctx.currentTime;

    this.playFilteredNoiseBurst(bus, this.pinkBuffer, {
      startTime: now,
      duration: 0.65,
      filterType: 'lowpass',
      freqStart: 220,
      freqPeak: 880,
      freqEnd: 380,
      q: 0.8,
      gain: 0.12,
      attack: 0.18,
      reverbMix: 0.55,
    });

    [392.0, 493.88, 587.33, 739.99, 987.77].forEach((freq, idx) => {
      this.playAcousticHarpPluck(bus, freq, 0.09, 2.2, now + idx * 0.095, 0.68);
    });
  }

  // =========================================================================
  // 2. GIFT BOX OPEN (PAPER BLAST): Filtered Pink-Noise Tissue Rustle & Warm Pop
  // =========================================================================

  /**
   * Realistic luxury gift-box opening: warm muffled champagne-cork/lid pop + multi-layer
   * filtered pink-noise tissue-paper rustle & crinkles (zero synth lasers!).
   * Always plays on click even when BGM is OFF.
   */
  public playPaperBlastPop(): void {
    const ctx = this.ensureContext();
    const bus = this.sfxDryBus;
    if (!ctx || !bus) return;
    const now = ctx.currentTime;

    // (a) Soft, warm organic lid/cork air-pop (low muffled resonant body puff, NO laser sweep!)
    const popBody = ctx.createOscillator();
    const popGain = ctx.createGain();
    popBody.type = 'sine';
    popBody.frequency.setValueAtTime(168, now);
    popBody.frequency.exponentialRampToValueAtTime(76, now + 0.085);
    popGain.gain.setValueAtTime(0.0001, now);
    popGain.gain.exponentialRampToValueAtTime(0.28, now + 0.007);
    popGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    popBody.connect(popGain);
    popGain.connect(bus);
    this.sendToReverb(popGain, 0.25);
    popBody.start(now);
    popBody.stop(now + 0.14);

    // Warm air burst reinforcing the organic pop
    this.playFilteredNoiseBurst(bus, this.pinkBuffer, {
      startTime: now,
      duration: 0.14,
      filterType: 'bandpass',
      freqStart: 420,
      freqPeak: 780,
      freqEnd: 310,
      q: 1.05,
      gain: 0.32,
      attack: 0.006,
      reverbMix: 0.28,
    });

    // (b) Layered crisp tissue-paper rustle (3 staggered pink-noise frequency bands)
    const rustleLayers = [
      { delay: 0.018, dur: 0.28, freq: 980, q: 1.25, gain: 0.2 },
      { delay: 0.055, dur: 0.36, freq: 1850, q: 1.45, gain: 0.16 },
      { delay: 0.12, dur: 0.34, freq: 2650, q: 1.65, gain: 0.12 },
      { delay: 0.21, dur: 0.26, freq: 1320, q: 1.35, gain: 0.11 },
    ];
    for (const layer of rustleLayers) {
      this.playFilteredNoiseBurst(bus, this.pinkBuffer, {
        startTime: now + layer.delay,
        duration: layer.dur,
        filterType: 'bandpass',
        freqStart: layer.freq * 0.85,
        freqPeak: layer.freq * 1.15,
        freqEnd: layer.freq * 0.72,
        q: layer.q,
        gain: layer.gain,
        attack: 0.032,
        reverbMix: 0.3,
      });
    }

    // (c) Soft acoustic crinkle micro-flutter (tissue paper settling back inside box)
    const crinkles = buildCrackleSchedule(10, 0.34, 202788);
    for (const c of crinkles) {
      this.playFilteredNoiseBurst(bus, this.pinkBuffer, {
        startTime: now + c.delaySec,
        duration: c.durationSec + 0.015,
        filterType: 'bandpass',
        freqStart: c.freqHz * 0.9,
        freqPeak: c.freqHz,
        freqEnd: c.freqHz * 0.8,
        q: 2.1,
        gain: c.gain * 0.95,
        attack: 0.005,
        reverbMix: 0.22,
      });
    }

    // (d) Delicate warm acoustic harp chord blooming gently beneath the tissue rustle
    [392.0, 493.88, 587.33, 783.99].forEach((freq, idx) => {
      this.playAcousticHarpPluck(bus, freq, 0.068, 2.0, now + 0.09 + idx * 0.055, 0.62);
    });
  }

  public playGiftOpen(): void {
    this.playPaperBlastPop();
  }

  // =========================================================================
  // 3. SKY-SHOTS & FIREWORKS: Layered Low-Pass Noise, Sub-Bass Rumble & Crackles
  // =========================================================================

  /**
   * Realistic distant Paris sky-shot firework: muffled mortar thump, soft air ascent,
   * deep layered low-pass noise bloom + sub-bass atmospheric rumble, and gentle ember crackles.
   * ZERO cartoon sine whistles! Always plays even when BGM is OFF.
   */
  public playFireworkLaunchAndBoom(): void {
    const ctx = this.ensureContext();
    const bus = this.sfxDryBus;
    if (!ctx || !bus) return;
    const now = ctx.currentTime;

    // (a) Soft distant mortar launch thump (no electronic whistle!)
    this.playFilteredNoiseBurst(bus, this.brownBuffer, {
      startTime: now,
      duration: 0.16,
      filterType: 'lowpass',
      freqStart: 240,
      freqPeak: 180,
      freqEnd: 70,
      q: 0.8,
      gain: 0.22,
      attack: 0.012,
      reverbMix: 0.35,
    });

    // Subtle airy shell rising trail
    this.playFilteredNoiseBurst(bus, this.pinkBuffer, {
      startTime: now + 0.03,
      duration: 0.32,
      filterType: 'bandpass',
      freqStart: 320,
      freqPeak: 760,
      freqEnd: 460,
      q: 0.75,
      gain: 0.085,
      attack: 0.08,
      reverbMix: 0.4,
    });

    // (b) Realistic distant firework boom (layered low-pass pink noise + rolling brown sub-bass rumble)
    const boomAt = now + 0.28;

    // Low-pass filtered pink noise chest bloom
    this.playFilteredNoiseBurst(bus, this.pinkBuffer, {
      startTime: boomAt,
      duration: 0.95,
      filterType: 'lowpass',
      freqStart: 920,
      freqPeak: 680,
      freqEnd: 140,
      q: 0.7,
      gain: 0.34,
      attack: 0.014,
      reverbMix: 0.65,
    });

    // Deep atmospheric sub-bass rumble rolling off across the Seine
    this.playFilteredNoiseBurst(bus, this.brownBuffer, {
      startTime: boomAt,
      duration: 1.55,
      filterType: 'lowpass',
      freqStart: 150,
      freqPeak: 120,
      freqEnd: 46,
      q: 0.9,
      gain: 0.56,
      attack: 0.02,
      reverbMix: 0.58,
    });

    // Subtle sub-harmonic chest weight
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(78, boomAt);
    subOsc.frequency.exponentialRampToValueAtTime(32, boomAt + 0.48);
    subGain.gain.setValueAtTime(0.0001, boomAt);
    subGain.gain.exponentialRampToValueAtTime(0.24, boomAt + 0.018);
    subGain.gain.exponentialRampToValueAtTime(0.0001, boomAt + 0.55);
    subOsc.connect(subGain);
    subGain.connect(bus);
    subOsc.start(boomAt);
    subOsc.stop(boomAt + 0.58);

    // (c) Soft crackling golden chrysanthemum sparkles drifting in the night air
    const crackles = buildCrackleSchedule(16, 1.25, Math.floor(Math.random() * 99999) + 1);
    for (const c of crackles) {
      this.playFilteredNoiseBurst(bus, this.pinkBuffer, {
        startTime: boomAt + c.delaySec,
        duration: c.durationSec,
        filterType: 'bandpass',
        freqStart: c.freqHz * 0.85,
        freqPeak: c.freqHz,
        freqEnd: c.freqHz * 0.7,
        q: 2.3,
        gain: c.gain * 0.82,
        attack: 0.004,
        reverbMix: 0.48,
      });
    }
  }

  public playFireworkShimmer(): void {
    this.playFireworkLaunchAndBoom();
  }

  // =========================================================================
  // 4. ENVELOPE & BUTTONS: Gentle Muffled Paper-Slide & Soft Mechanical Click
  // =========================================================================

  /**
   * Envelope Seal Tap: Soft muted wax-paper seal release + warm unhurried cotton paper-slide.
   * Always plays on click even when BGM is OFF.
   */
  public playEnvelopeOpen(): void {
    const ctx = this.ensureContext();
    const bus = this.sfxDryBus;
    if (!ctx || !bus) return;
    const now = ctx.currentTime;

    // Gentle muffled wax-seal tactile release (low-mid damped pink noise, no harsh click!)
    this.playFilteredNoiseBurst(bus, this.pinkBuffer, {
      startTime: now,
      duration: 0.075,
      filterType: 'bandpass',
      freqStart: 620,
      freqPeak: 920,
      freqEnd: 460,
      q: 1.5,
      gain: 0.22,
      attack: 0.008,
      reverbMix: 0.2,
    });

    // Warm unhurried heavy cotton-stock envelope paper-slide swoosh
    this.playFilteredNoiseBurst(bus, this.pinkBuffer, {
      startTime: now + 0.065,
      duration: 0.56,
      filterType: 'bandpass',
      freqStart: 310,
      freqPeak: 880,
      freqEnd: 360,
      q: 0.95,
      gain: 0.22,
      attack: 0.14,
      reverbMix: 0.34,
    });

    // Subtle secondary fold glide
    this.playFilteredNoiseBurst(bus, this.pinkBuffer, {
      startTime: now + 0.22,
      duration: 0.42,
      filterType: 'bandpass',
      freqStart: 540,
      freqPeak: 1180,
      freqEnd: 620,
      q: 1.1,
      gain: 0.11,
      attack: 0.12,
      reverbMix: 0.32,
    });

    // Whispered warm acoustic harp sigh opening into the letter
    this.playAcousticHarpPluck(bus, 392.0, 0.048, 2.1, now + 0.24, 0.65);
    this.playAcousticHarpPluck(bus, 587.33, 0.042, 2.3, now + 0.34, 0.68);
  }

  /**
   * Button Clicks: Subtle, warm, muffled mechanical watch-crown / felt-lined clasp click.
   * Zero electronic beep pings! Always plays even when BGM is OFF.
   */
  public playLuxuryClick(): void {
    const ctx = this.ensureContext();
    const bus = this.sfxDryBus;
    if (!ctx || !bus) return;
    const now = ctx.currentTime;

    // Warm wooden/felt body knock (super short damped pink-noise thud)
    this.playFilteredNoiseBurst(bus, this.pinkBuffer, {
      startTime: now,
      duration: 0.032,
      filterType: 'bandpass',
      freqStart: 580,
      freqPeak: 720,
      freqEnd: 380,
      q: 1.6,
      gain: 0.22,
      attack: 0.003,
      reverbMix: 0.14,
    });

    // Delicate soft brushed-brass mechanical detent tick
    this.playFilteredNoiseBurst(bus, this.pinkBuffer, {
      startTime: now + 0.004,
      duration: 0.022,
      filterType: 'bandpass',
      freqStart: 1580,
      freqPeak: 1740,
      freqEnd: 1120,
      q: 2.0,
      gain: 0.095,
      attack: 0.002,
      reverbMix: 0.12,
    });
  }

  // =========================================================================
  // Shared Warm Acoustic Synthesis Primitives
  // =========================================================================

  private sendToReverb(sourceNode: AudioNode, sendLevel: number): void {
    if (!this.ctx || !this.reverbSend || sendLevel <= 0) return;
    const send = this.ctx.createGain();
    send.gain.value = sendLevel;
    sourceNode.connect(send);
    send.connect(this.reverbSend);
  }

  private playFilteredNoiseBurst(
    destination: AudioNode,
    buffer: AudioBuffer | null,
    opts: {
      startTime: number;
      duration: number;
      filterType: BiquadFilterType;
      freqStart: number;
      freqPeak: number;
      freqEnd: number;
      q: number;
      gain: number;
      attack: number;
      reverbMix: number;
    }
  ): void {
    if (!this.ctx || !buffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    // Random offset into cached 3s pink/brown texture so repeated taps sound naturally organic
    const maxOffset = Math.max(0, buffer.duration - opts.duration - 0.05);
    const offset = Math.random() * maxOffset;

    const filter = this.ctx.createBiquadFilter();
    filter.type = opts.filterType;
    filter.Q.value = opts.q;
    filter.frequency.setValueAtTime(Math.max(25, opts.freqStart), opts.startTime);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(25, opts.freqPeak),
      opts.startTime + Math.max(0.01, opts.attack)
    );
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(25, opts.freqEnd),
      opts.startTime + Math.max(0.02, opts.duration)
    );

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, opts.startTime);
    env.gain.linearRampToValueAtTime(opts.gain, opts.startTime + Math.min(opts.attack, opts.duration * 0.45));
    env.gain.exponentialRampToValueAtTime(0.0001, opts.startTime + opts.duration);

    src.connect(filter);
    filter.connect(env);
    env.connect(destination);
    this.sendToReverb(env, opts.reverbMix);

    src.start(opts.startTime, offset, opts.duration + 0.02);
  }

  /**
   * Warm physical-modeling-inspired acoustic concert harp pluck:
   * nylon-finger pluck transient -> warm low-pass swept string body -> smooth hall reverb decay.
   */
  private playAcousticHarpPluck(
    destination: AudioNode,
    frequency: number,
    peakGain: number,
    durationSec: number,
    startTime: number,
    reverbMix = 0.55
  ): void {
    if (!this.ctx) return;

    // Soft nylon-string fundamental + subtle warm 2nd harmonic
    const fund = this.ctx.createOscillator();
    const harm2 = this.ctx.createOscillator();
    fund.type = 'triangle';
    fund.frequency.setValueAtTime(frequency, startTime);
    harm2.type = 'sine';
    harm2.frequency.setValueAtTime(frequency * 2, startTime);

    const bodyFilter = this.ctx.createBiquadFilter();
    bodyFilter.type = 'lowpass';
    bodyFilter.Q.value = 0.7;
    bodyFilter.frequency.setValueAtTime(Math.min(3600, frequency * 4.2), startTime);
    bodyFilter.frequency.exponentialRampToValueAtTime(
      Math.max(260, frequency * 1.15),
      startTime + durationSec * 0.65
    );

    const h2Gain = this.ctx.createGain();
    h2Gain.gain.value = 0.24;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.011); // soft flesh/finger release
    env.gain.exponentialRampToValueAtTime(peakGain * 0.36, startTime + 0.24);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    fund.connect(bodyFilter);
    harm2.connect(h2Gain);
    h2Gain.connect(bodyFilter);
    bodyFilter.connect(env);
    env.connect(destination);
    this.sendToReverb(env, reverbMix);

    fund.start(startTime);
    harm2.start(startTime);
    fund.stop(startTime + durationSec + 0.05);
    harm2.stop(startTime + durationSec + 0.05);

    // Subtle organic fingertip pluck noise transient
    this.playFilteredNoiseBurst(destination, this.pinkBuffer, {
      startTime,
      duration: 0.024,
      filterType: 'bandpass',
      freqStart: Math.min(2200, frequency * 2.4),
      freqPeak: Math.min(2600, frequency * 2.8),
      freqEnd: Math.min(1400, frequency * 1.6),
      q: 1.5,
      gain: peakGain * 0.38,
      attack: 0.004,
      reverbMix: reverbMix * 0.5,
    });
  }

  /**
   * Warm crystal wineglass resonance: soft rounded swell + beating stereo dual-sine fundamental
   * + damped natural glass overtone soaking smoothly in hall reverb (never piercing!).
   */
  private playCrystalResonance(
    destination: AudioNode,
    frequency: number,
    peakGain: number,
    durationSec: number,
    startTime: number,
    reverbMix = 0.72
  ): void {
    if (!this.ctx) return;

    const partials = [
      { ratio: 1.0, amp: 0.72, decay: durationSec },
      { ratio: 1.0024, amp: 0.54, decay: durationSec * 0.96 }, // gentle warm beating resonance
      { ratio: 2.756, amp: 0.14, decay: durationSec * 0.36 }, // true damped glass mode
    ];

    for (const p of partials) {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency * p.ratio, startTime);
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(peakGain * p.amp, startTime + 0.022); // velvety attack
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + p.decay);
      osc.connect(env);
      env.connect(destination);
      this.sendToReverb(env, reverbMix);
      osc.start(startTime);
      osc.stop(startTime + p.decay + 0.05);
    }
  }

  private playAcousticPianoNote(
    destination: AudioNode,
    frequency: number,
    peakGain: number,
    durationSec: number,
    startTime: number,
    reverbMix = 0.32
  ): void {
    if (!this.ctx) return;
    const fundamental = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    fundamental.type = 'triangle';
    fundamental.frequency.setValueAtTime(frequency, startTime);
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(frequency * 2, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(2800, frequency * 4.5), startTime);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(360, frequency * 1.4),
      startTime + durationSec * 0.72
    );

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.02);
    env.gain.exponentialRampToValueAtTime(peakGain * 0.42, startTime + 0.24);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    const overGain = this.ctx.createGain();
    overGain.gain.value = 0.22;

    fundamental.connect(filter);
    overtone.connect(overGain);
    overGain.connect(filter);
    filter.connect(env);
    env.connect(destination);
    this.sendToReverb(env, reverbMix);

    fundamental.start(startTime);
    overtone.start(startTime);
    fundamental.stop(startTime + durationSec + 0.05);
    overtone.stop(startTime + durationSec + 0.05);
  }

  private playWarmBronzeBell(
    destination: AudioNode,
    frequency: number,
    peakGain: number,
    durationSec: number,
    startTime: number,
    reverbMix = 0.45
  ): void {
    if (!this.ctx) return;
    const partials = [
      { ratio: 0.5, amp: 0.45, decay: durationSec },
      { ratio: 1.0, amp: 0.85, decay: durationSec * 0.9 },
      { ratio: 2.0, amp: 0.28, decay: durationSec * 0.52 },
      { ratio: 2.4, amp: 0.14, decay: durationSec * 0.34 },
    ];
    for (const p of partials) {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency * p.ratio, startTime);
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(peakGain * p.amp, startTime + 0.016);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + p.decay);
      osc.connect(env);
      env.connect(destination);
      this.sendToReverb(env, reverbMix);
      osc.start(startTime);
      osc.stop(startTime + p.decay + 0.05);
    }
  }

  public dispose(): void {
    this.stopMusic();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.musicBus = null;
      this.sfxDryBus = null;
      this.reverbSend = null;
      this.pinkBuffer = null;
      this.brownBuffer = null;
    }
  }
}

export const celebrationAudio = new CelebrationAudioEngine();
