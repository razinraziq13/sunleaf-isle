import type { AudioSystem } from './AudioSystem';

// F-major pentatonic kalimba tine frequencies (warm cozy feel!)
export const KALIMBA_NOTES = [
  { key: '1', note: 'F4', freq: 349.23, label: 'F', color: '#f2b880' },
  { key: '2', note: 'G4', freq: 392.0, label: 'G', color: '#f4d37d' },
  { key: '3', note: 'A4', freq: 440.0, label: 'A', color: '#b5d99c' },
  { key: '4', note: 'C5', freq: 523.25, label: 'C', color: '#9cd3d9' },
  { key: '5', note: 'D5', freq: 587.33, label: 'D', color: '#c8b6e2' },
] as const;

export class InstrumentSystem {
  private ctx: AudioContext | null = null;
  public lastPlayedAt = 0;

  constructor(private readonly audio?: AudioSystem) {}

  public playNote(index: number): { label: string; freq: number } | null {
    const n = KALIMBA_NOTES[index];
    if (!n) return null;
    this.lastPlayedAt = performance.now();
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return n;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, now);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(n.freq * 2.98, now);

      const ovGain = this.ctx.createGain();
      ovGain.gain.setValueAtTime(0.06, now);
      ovGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);

      osc.connect(gain);
      overtone.connect(ovGain).connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      overtone.start(now);
      osc.stop(now + 0.9);
      overtone.stop(now + 0.2);
      void this.audio;
    } catch { /* audio optional */ }
    return n;
  }
}
