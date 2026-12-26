export type FootstepSurface = 'grass' | 'sand' | 'wood' | 'dirt' | 'indoor';

interface WaltzBar {
  readonly bass: number;
  readonly chord: readonly [number, number, number];
}

type MelodyEvent = readonly [midi: number | null, steps: number];

/** 16-bar F-Major 3/4 cozy waltz (96 eighth-note steps per loop). */
export const SUNLEAF_WALTZ: {
  readonly bars: readonly WaltzBar[];
  readonly melody: readonly (readonly MelodyEvent[])[];
} = {
  // Section A: Fmaj7 -> C/E -> Dm7 -> Am7 -> Bbmaj7 -> F/A -> Gm7 -> C7
  // Section B: Bbmaj7 -> C7/Bb -> Am7 -> Dm7 -> Gm7 -> C7 -> Fmaj7 -> F6add9
  bars: [
    { bass: 41, chord: [57, 60, 64] },
    { bass: 40, chord: [55, 60, 64] },
    { bass: 50, chord: [57, 60, 65] },
    { bass: 45, chord: [55, 60, 64] },
    { bass: 46, chord: [57, 62, 65] },
    { bass: 45, chord: [57, 60, 65] },
    { bass: 43, chord: [58, 62, 65] },
    { bass: 48, chord: [58, 60, 64] },
    { bass: 46, chord: [57, 62, 65] },
    { bass: 46, chord: [55, 60, 64] },
    { bass: 45, chord: [55, 60, 64] },
    { bass: 50, chord: [57, 60, 65] },
    { bass: 43, chord: [58, 62, 65] },
    { bass: 48, chord: [58, 60, 64] },
    { bass: 41, chord: [57, 60, 64] },
    { bass: 41, chord: [57, 62, 67] },
  ],
  melody: [
    // Section A
    [[69, 2], [72, 2], [76, 1], [74, 1]],
    [[72, 4], [67, 1], [69, 1]],
    [[74, 2], [72, 1], [69, 1], [65, 2]],
    [[67, 4], [null, 1], [69, 1]],
    [[70, 2], [74, 2], [72, 1], [69, 1]],
    [[72, 3], [69, 1], [65, 1], [67, 1]],
    [[70, 2], [69, 1], [67, 1], [65, 2]],
    [[67, 4], [null, 1], [69, 1]],
    // Section B
    [[77, 2], [74, 2], [72, 1], [74, 1]],
    [[76, 3], [74, 1], [72, 2]],
    [[72, 2], [76, 1], [74, 1], [72, 2]],
    [[74, 3], [72, 1], [69, 2]],
    [[70, 2], [72, 1], [74, 1], [70, 2]],
    [[72, 2], [70, 1], [69, 1], [67, 2]],
    [[69, 3], [72, 1], [69, 2]],
    [[65, 4], [null, 2]],
  ],
};

const STEPS_PER_BAR = 6;
const TOTAL_WALTZ_STEPS = SUNLEAF_WALTZ.bars.length * STEPS_PER_BAR;

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Pre-indexed map from eighth-note step (0..95) to melody event. */
const MELODY_BY_STEP: ReadonlyArray<readonly [number, number] | undefined> = (() => {
  const table: Array<readonly [number, number] | undefined> = new Array(TOTAL_WALTZ_STEPS);
  let cursor = 0;
  for (const barEvents of SUNLEAF_WALTZ.melody) {
    for (const [midi, steps] of barEvents) {
      if (midi !== null) table[cursor] = [midi, steps];
      cursor += steps;
    }
  }
  return table;
})();

export class AudioSystem {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private rainGain: GainNode | null = null;
  private fireGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private muted = false;
  private musicStep = 0;
  private nextStepTime = 0;

  public isMuted(): boolean {
    return this.muted;
  }

  private effects!: GainNode;
  private master!: GainNode;
  private levels = { master: 100, music: 80, sfx: 100, muted: false };

  public setLevels(levels: typeof this.levels): void {
    this.levels = levels;
    this.muted = levels.muted;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(levels.muted ? 0 : levels.master / 100, now, 0.015);
    this.effects.gain.setTargetAtTime(levels.sfx / 100, now, 0.015);
    this.musicBus?.gain.setTargetAtTime(0.85 * levels.music / 100, now, 0.015);
  }

  public setBackgroundPaused(paused: boolean): void {
    if (!this.ctx) return;
    try {
      if (paused && this.ctx.state === 'running') {
        void this.ctx.suspend();
      } else if (!paused && !this.muted && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // Ignore in restricted WebView environments
    }
  }

  public unlock(): void {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0;
        this.master.connect(this.ctx.destination);
        this.effects = this.ctx.createGain();
        this.effects.connect(this.master);
        this.createNoiseBuffer();
        this.createAmbienceNodes();
        this.createMusicBus();
        this.setLevels(this.levels);
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // Gracefully ignore in restricted environments
    }
  }

  private createMusicBus(): void {
    if (!this.ctx) return;
    const bus = this.ctx.createGain();
    bus.gain.value = this.muted ? 0 : 0.85;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2200;
    filter.Q.value = 0.55;

    bus.connect(filter);
    filter.connect(this.master);

    // Subtle warm tape-delay reverb tail
    const delay = this.ctx.createDelay(1.0);
    delay.delayTime.value = 0.29;
    const delayFilter = this.ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 1200;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.24;
    const wet = this.ctx.createGain();
    wet.gain.value = 0.18;

    filter.connect(delay);
    delay.connect(delayFilter);
    delayFilter.connect(feedback);
    feedback.connect(delay);
    delayFilter.connect(wet);
    wet.connect(this.master);

    this.musicBus = bus;
    this.musicFilter = filter;
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      // Soft pink-ish smoothing for cozy natural tones
      data[i] = (last + 0.06 * white) / 1.06;
      last = data[i];
      data[i] *= 2.4;
    }
    this.noiseBuffer = buf;
  }

  private createAmbienceNodes(): void {
    if (!this.ctx || !this.noiseBuffer) return;

    // Gentle rain patter loop
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = this.noiseBuffer;
    rainSrc.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1150;
    rainFilter.Q.value = 0.7;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0;
    rainSrc.connect(rainFilter).connect(this.rainGain).connect(this.effects);
    rainSrc.start();

    // Warm muffled fireplace crackle bed
    const fireSrc = this.ctx.createBufferSource();
    fireSrc.buffer = this.noiseBuffer;
    fireSrc.loop = true;
    const fireFilter = this.ctx.createBiquadFilter();
    fireFilter.type = 'lowpass';
    fireFilter.frequency.value = 340;
    this.fireGain = this.ctx.createGain();
    this.fireGain.gain.value = 0;
    fireSrc.connect(fireFilter).connect(this.fireGain).connect(this.effects);
    fireSrc.start();
  }

  public updateAmbience(isRainingOutdoors: boolean, hasIndoorFireplace: boolean): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const rainTarget = !this.muted && isRainingOutdoors ? 0.055 : 0;
    const fireTarget = !this.muted && hasIndoorFireplace ? 0.045 : 0;
    this.rainGain?.gain.setTargetAtTime(rainTarget, now, 0.25);
    this.fireGain?.gain.setTargetAtTime(fireTarget, now, 0.25);
  }

  private ready(): AudioContext | null {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, delay = 0): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.effects);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private noiseBurst(freq: number, q: number, dur: number, vol: number, delay = 0): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.effects);
    src.start(t0, Math.random() * 1.2, dur + 0.02);
  }

  public playFootstep(surface: FootstepSurface): void {
    const pitchMap: Record<FootstepSurface, number> = {
      grass: 620,
      sand: 980,
      dirt: 440,
      wood: 290,
      indoor: 240,
    };
    const freq = pitchMap[surface] + (Math.random() - 0.5) * 90;
    this.noiseBurst(freq, surface === 'wood' || surface === 'indoor' ? 2.4 : 1.1, 0.055, surface === 'grass' ? 0.045 : 0.06);
  }

  public playTill(): void {
    this.noiseBurst(260, 0.9, 0.11, 0.14);
    this.tone(135, 0.1, 'triangle', 0.08, 72);
  }

  public playWater(): void {
    this.noiseBurst(1250, 1.5, 0.18, 0.08);
    this.tone(520, 0.08, 'sine', 0.045, 760, 0.03);
    this.tone(640, 0.09, 'sine', 0.04, 880, 0.08);
  }

  public playPlant(): void {
    this.tone(392, 0.075, 'sine', 0.07, 460);
    this.tone(523, 0.09, 'sine', 0.065, 587, 0.055);
  }

  public playHarvest(): void {
    this.tone(523, 0.09, 'triangle', 0.085, 659);
    this.tone(784, 0.14, 'sine', 0.08, 880, 0.065);
  }

  public playPlace(): void {
    this.tone(195, 0.08, 'triangle', 0.11, 110);
    this.noiseBurst(420, 1.8, 0.06, 0.09);
  }

  public playPickup(): void {
    this.tone(360, 0.09, 'sine', 0.07, 560);
  }

  public playCast(): void {
    this.noiseBurst(900, 1.4, 0.14, 0.07);
    this.tone(300, 0.12, 'sine', 0.06, 130, 0.14);
  }

  public playBite(): void {
    this.tone(880, 0.08, 'sine', 0.11);
    this.tone(1174, 0.13, 'triangle', 0.11, undefined, 0.075);
  }

  public playRibbit(): void {
    this.tone(165, 0.07, 'triangle', 0.04, 210);
    this.tone(155, 0.09, 'triangle', 0.035, 195, 0.1);
  }

  public playDetectorPing(urgency: number): void {
    const pitch = 680 + Math.min(1, Math.max(0, urgency)) * 560;
    this.tone(pitch, 0.06, 'sine', 0.06);
  }

  public playStoneSkip(skipNum: number): void {
    this.tone(420 + skipNum * 95, 0.07, 'sine', 0.07, 680 + skipNum * 110);
    this.noiseBurst(1100 + skipNum * 150, 1.8, 0.05, 0.04);
  }

  public playCatch(): void {
    this.tone(523, 0.11, 'triangle', 0.09);
    this.tone(659, 0.11, 'triangle', 0.09, undefined, 0.08);
    this.tone(784, 0.22, 'sine', 0.1, undefined, 0.16);
  }

  public playCoin(): void {
    this.tone(988, 0.08, 'sine', 0.075);
    this.tone(1319, 0.16, 'sine', 0.07, undefined, 0.06);
  }

  public playQuestComplete(): void {
    this.tone(523, 0.14, 'triangle', 0.09);
    this.tone(659, 0.14, 'triangle', 0.09, undefined, 0.09);
    this.tone(784, 0.16, 'triangle', 0.09, undefined, 0.18);
    this.tone(1046, 0.28, 'sine', 0.1, undefined, 0.27);
  }

  public playDoor(): void {
    this.tone(180, 0.09, 'triangle', 0.09, 105);
    this.tone(260, 0.08, 'sine', 0.05, 190, 0.07);
  }

  public playUiClick(): void {
    this.tone(680, 0.04, 'sine', 0.045, 760);
  }

  public playDialogueBlip(): void {
    const base = 390 + Math.random() * 140;
    this.tone(base, 0.06, 'sine', 0.055, base * 1.18);
  }

  public playPetBark(): void {
    this.tone(520, 0.075, 'triangle', 0.085, 760);
    this.tone(620, 0.09, 'sine', 0.08, 920, 0.09);
  }

  public playTreeShake(): void {
    this.noiseBurst(760, 0.85, 0.24, 0.11);
    this.tone(180, 0.08, 'triangle', 0.07, 110, 0.08);
    this.tone(240, 0.08, 'sine', 0.05, 140, 0.18);
  }

  public playCook(): void {
    this.noiseBurst(1400, 1.4, 0.2, 0.06);
    this.tone(523, 0.1, 'triangle', 0.08);
    this.tone(659, 0.1, 'triangle', 0.08, undefined, 0.08);
    this.tone(784, 0.16, 'sine', 0.085, undefined, 0.16);
  }

  public playPickaxeHit(): void {
    this.tone(540 + Math.random() * 110, 0.065, 'square', 0.055, 220);
    this.noiseBurst(1800, 2.5, 0.05, 0.09);
  }

  public playRockBreak(): void {
    this.noiseBurst(620, 0.8, 0.16, 0.15);
    this.tone(180, 0.14, 'triangle', 0.1, 75);
    this.tone(360, 0.09, 'sine', 0.06, 520, 0.05);
  }

  public playEat(): void {
    this.noiseBurst(850, 1.2, 0.08, 0.08);
    this.tone(420, 0.07, 'sine', 0.07, 560, 0.06);
    this.tone(587, 0.11, 'triangle', 0.08, 784, 0.14);
  }

  public playChickenChirp(): void {
    this.tone(860, 0.06, 'triangle', 0.07, 1180);
    this.tone(1040, 0.08, 'sine', 0.065, 1340, 0.07);
  }

  public playUpgrade(): void {
    this.tone(440, 0.12, 'triangle', 0.09);
    this.tone(659, 0.12, 'triangle', 0.09, undefined, 0.09);
    this.tone(880, 0.16, 'triangle', 0.095, undefined, 0.18);
    this.tone(1174, 0.28, 'sine', 0.11, undefined, 0.28);
  }

  public playCowMoo(): void {
    this.tone(185, 0.26, 'sawtooth', 0.032, 138);
    this.tone(135, 0.34, 'triangle', 0.055, 112, 0.12);
  }

  public playSheepBaa(): void {
    this.tone(360, 0.11, 'triangle', 0.06, 420);
    this.tone(380, 0.14, 'triangle', 0.055, 310, 0.09);
  }

  public playMachineInsert(): void {
    this.tone(310, 0.08, 'triangle', 0.075, 440);
    this.tone(490, 0.11, 'sine', 0.07, 620, 0.06);
  }

  public playNetWhoosh(): void {
    this.noiseBurst(1600, 1.4, 0.12, 0.09);
    this.tone(420, 0.09, 'sine', 0.04, 720);
  }

  public playOceanWaves(): void {
    this.noiseBurst(420, 0.65, 0.85, 0.11);
    this.noiseBurst(680, 0.7, 0.75, 0.07, 0.25);
  }

  public playShrineBlessing(): void {
    this.tone(523, 0.22, 'sine', 0.085);
    this.tone(659, 0.24, 'sine', 0.085, undefined, 0.1);
    this.tone(784, 0.28, 'sine', 0.09, undefined, 0.2);
    this.tone(1046, 0.45, 'triangle', 0.095, undefined, 0.3);
  }

  public playZoneChime(): void {
    this.tone(587.33, 0.24, 'sine', 0.05);
    this.tone(880, 0.36, 'triangle', 0.045, undefined, 0.09);
  }

  private playBassNote(freq: number, t0: number, dur: number, vol: number): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(380, t0);
    filter.frequency.exponentialRampToValueAtTime(190, t0 + dur * 0.8);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(vol, t0 + 0.022);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, t0);
    const subGain = ctx.createGain();
    subGain.gain.value = 0.72;

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(freq, t0);
    const bodyGain = ctx.createGain();
    bodyGain.gain.value = 0.36;

    sub.connect(subGain).connect(filter);
    body.connect(bodyGain).connect(filter);
    filter.connect(env).connect(bus);

    sub.start(t0);
    body.start(t0);
    sub.stop(t0 + dur + 0.04);
    body.stop(t0 + dur + 0.04);
  }

  private playGuitarPluck(freq: number, t0: number, dur: number, vol: number): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, t0);
    filter.frequency.exponentialRampToValueAtTime(420, t0 + Math.min(dur, 0.32));

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(vol, t0 + 0.007);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    const oscA = ctx.createOscillator();
    oscA.type = 'triangle';
    oscA.frequency.setValueAtTime(freq, t0);

    const oscB = ctx.createOscillator();
    oscB.type = 'sine';
    oscB.frequency.setValueAtTime(freq, t0);
    oscB.detune.setValueAtTime(3, t0);
    const oscBGain = ctx.createGain();
    oscBGain.gain.value = 0.38;

    oscA.connect(filter);
    oscB.connect(oscBGain).connect(filter);
    filter.connect(env).connect(bus);

    oscA.start(t0);
    oscB.start(t0);
    oscA.stop(t0 + dur + 0.04);
    oscB.stop(t0 + dur + 0.04);
  }

  private playLeadVoice(freq: number, t0: number, dur: number, vol: number, isTwilight: boolean): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;

    if (isTwilight) {
      // Lower-octave felt-piano / music-box lullaby
      const noteFreq = freq * 0.5;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1150, t0);
      filter.frequency.exponentialRampToValueAtTime(520, t0 + dur);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(vol, t0 + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.32);

      const fund = ctx.createOscillator();
      fund.type = 'sine';
      fund.frequency.setValueAtTime(noteFreq, t0);

      const shimmer = ctx.createOscillator();
      shimmer.type = 'triangle';
      shimmer.frequency.setValueAtTime(noteFreq * 2, t0);
      const shimmerGain = ctx.createGain();
      shimmerGain.gain.value = 0.12;

      fund.connect(filter);
      shimmer.connect(shimmerGain).connect(filter);
      filter.connect(env).connect(bus);

      fund.start(t0);
      shimmer.start(t0);
      fund.stop(t0 + dur + 0.38);
      shimmer.stop(t0 + dur + 0.38);
      return;
    }

    // Daytime warm wooden ocarina / flute with subtle delayed vibrato
    const env = ctx.createGain();
    const attack = 0.035;
    const release = 0.16;
    const sustainEnd = Math.max(t0 + attack + 0.02, t0 + dur - 0.02);
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(vol, t0 + attack);
    env.gain.setValueAtTime(vol * 0.86, sustainEnd);
    env.gain.exponentialRampToValueAtTime(0.0001, sustainEnd + release);

    const fund = ctx.createOscillator();
    fund.type = 'sine';
    fund.frequency.setValueAtTime(freq, t0);

    const harm = ctx.createOscillator();
    harm.type = 'sine';
    harm.frequency.setValueAtTime(freq * 2, t0);
    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.14;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(4.8, t0);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(0, t0);
    lfoGain.gain.linearRampToValueAtTime(freq * 0.0032, t0 + Math.min(0.24, dur * 0.6));

    lfo.connect(lfoGain);
    lfoGain.connect(fund.frequency);
    lfoGain.connect(harm.frequency);

    fund.connect(env);
    harm.connect(harmGain).connect(env);
    env.connect(bus);

    const stopAt = sustainEnd + release + 0.04;
    fund.start(t0);
    harm.start(t0);
    lfo.start(t0);
    fund.stop(stopAt);
    harm.stop(stopAt);
    lfo.stop(stopAt);
  }

  private scheduleWaltzStep(step: number, t0: number, stepDur: number, isTwilight: boolean): void {
    const barIndex = Math.floor(step / STEPS_PER_BAR);
    const beatStep = step % STEPS_PER_BAR;
    const bar = SUNLEAF_WALTZ.bars[barIndex];
    const dyn = isTwilight ? 0.72 : 1.0;

    // Beat 1: upright bass + soft low root pluck
    if (beatStep === 0) {
      this.playBassNote(midiToFreq(bar.bass), t0, stepDur * 3.4, 0.13 * dyn);
      this.playGuitarPluck(midiToFreq(bar.chord[0]), t0 + 0.006, stepDur * 2.2, 0.032 * dyn);
    }

    // Beats 2 & 3: warm strummed nylon-guitar chord voicings
    if (beatStep === 2 || beatStep === 4) {
      const isTurnaround = barIndex === SUNLEAF_WALTZ.bars.length - 1 && beatStep === 4;
      const chordVol = (beatStep === 2 ? 0.034 : 0.028) * dyn;
      const strum = isTurnaround ? 0.055 : 0.018;
      const chordDur = isTurnaround ? stepDur * 2.6 : stepDur * 1.9;
      bar.chord.forEach((midi, i) => {
        this.playGuitarPluck(midiToFreq(midi), t0 + i * strum, chordDur, chordVol);
      });
    }

    // Lyrical melody voice
    const event = MELODY_BY_STEP[step];
    if (event) {
      const [midi, lenSteps] = event;
      const leadVol = (isTwilight ? 0.072 : 0.064);
      this.playLeadVoice(midiToFreq(midi), t0, stepDur * lenSteps, leadVol, isTwilight);
    }
  }

  private zoneAmbTimer = 2.8;

  /** Plays zone-aware gentle birdsong (farm/woods), ocean surf (coast/reef), or cave drips. */
  public updateZoneAmbience(zoneId: string, dt: number, isIndoors: boolean): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running' || isIndoors) return;
    this.zoneAmbTimer -= dt;
    if (this.zoneAmbTimer > 0) return;

    if (zoneId === 'goldenCoast' || zoneId === 'reef') {
      this.noiseBurst(380, 0.65, 1.35, 0.042);
      this.zoneAmbTimer = 3.8 + Math.random() * 2.4;
    } else if (zoneId === 'cave') {
      const f = 980 + Math.random() * 340;
      this.tone(f, 0.22, 'sine', 0.025, f * 0.78);
      this.zoneAmbTimer = 2.8 + Math.random() * 3.0;
    } else if (zoneId === 'farm' || zoneId === 'pineWoods' || zoneId === 'meadow') {
      const f = 1480 + Math.random() * 480;
      this.tone(f, 0.08, 'sine', 0.014, f * 1.18);
      this.tone(f * 1.15, 0.09, 'sine', 0.012, f * 0.96, 0.11);
      this.zoneAmbTimer = 4.2 + Math.random() * 4.5;
    } else {
      this.zoneAmbTimer = 4.0;
    }
  }

  /** Plays the hand-composed 16-bar F-major cozy waltz ("Sunleaf Waltz"), or hearth/crystal ambience indoors/in caves. */
  public updateMusic(_dt: number, isTwilight: boolean, mode: 'outdoor' | 'interior' | 'cave' = 'outdoor'): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.musicBus) return;
    const now = this.ctx.currentTime;

    if (this.musicFilter) {
      const targetCutoff = mode === 'interior' ? 1250 : mode === 'cave' ? 1500 : isTwilight ? 1100 : 2200;
      this.musicFilter.frequency.setTargetAtTime(targetCutoff, now, 0.4);
    }

    const bpm = mode === 'cave' ? 72 : mode === 'interior' ? 78 : isTwilight ? 80 : 104;
    const stepDur = 60 / bpm / 2;

    if (this.nextStepTime === 0 || now - this.nextStepTime > 0.5) {
      this.nextStepTime = now + 0.08;
    }

    while (this.nextStepTime < now + 0.18) {
      if (mode === 'cave') {
        if (this.musicStep % 3 === 0) {
          const crystalMidi = [72, 76, 79, 81, 84, 79, 74, 72][Math.floor(this.musicStep / 3) % 8];
          this.playLeadVoice(midiToFreq(crystalMidi), this.nextStepTime, stepDur * 3.5, 0.042, true);
        }
      } else {
        this.scheduleWaltzStep(this.musicStep, this.nextStepTime, stepDur, isTwilight || mode === 'interior');
      }
      this.musicStep = (this.musicStep + 1) % TOTAL_WALTZ_STEPS;
      this.nextStepTime += stepDur;
    }
  }
}
