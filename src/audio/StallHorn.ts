import { KNOT } from '../sim/AircraftStore';
import type { AircraftState } from '../sim/AircraftStore';

// Fixed clean reference: 47 KIAS, documented in the project's 1978 C172N POH references.
// Intentional airspeed-only training aid; independent of the existing aerodynamic stall flag.
export const STALL_HORN = { referenceKias: 47, activationKias: 47 + 5, resetKias: 47 + 5 + 3,
  frequencyHz: 800, gain: .045 } as const;
type HornState = Pick<AircraftState, 'speed' | 'paused' | 'airborne' | 'finished'>;
export function hornActive(previous: boolean, s: HornState) {
  if (s.paused || s.finished || !s.airborne || !Number.isFinite(s.speed)) return false;
  return previous ? s.speed / KNOT < STALL_HORN.resetKias : s.speed / KNOT <= STALL_HORN.activationKias;
}
export class StallHorn {
  context: AudioContext | null = null;
  private oscillator: OscillatorNode | null = null;
  private gain: GainNode | null = null;
  private active = false;
  private sounding = false;
  private exited = false;
  constructor(private host: Window = window, private page: Document = document) {
    host.addEventListener('pointerdown', this.gesture);
    host.addEventListener('keydown', this.gesture);
    host.addEventListener('pagehide', this.exit);
    host.addEventListener('pageshow', this.enter);
    host.addEventListener('blur', this.stop);
    page.addEventListener('visibilitychange', this.visibility);
  }
  private gesture = () => { void this.unlock(); };
  async unlock() {
    if (this.exited) return;
    try {
      if (!this.context) {
        this.context = new AudioContext();
        this.gain = this.context.createGain(); this.gain.gain.value = 0;
        this.oscillator = this.context.createOscillator();
        this.oscillator.type = 'sawtooth'; this.oscillator.frequency.value = STALL_HORN.frequencyHz;
        this.oscillator.connect(this.gain); this.gain.connect(this.context.destination); this.oscillator.start();
      }
      if (this.context.state === 'suspended') await this.context.resume();
    } catch { this.stop(); } // A later user gesture can retry when audio is available.
  }
  update(s: HornState) {
    const next = !this.exited && !this.page.hidden && hornActive(this.active, s);
    this.active = next;
    const audible = next && this.context?.state === 'running';
    if (audible === this.sounding) return;
    this.sounding = audible;
    if (this.gain && this.context) {
      this.gain.gain.cancelScheduledValues(this.context.currentTime);
      this.gain.gain.setValueAtTime(audible ? STALL_HORN.gain : 0, this.context.currentTime);
    }
  }
  stop = () => {
    this.active = false; this.sounding = false;
    if (this.gain && this.context) { this.gain.gain.cancelScheduledValues(this.context.currentTime); this.gain.gain.setValueAtTime(0, this.context.currentTime); }
  };
  private visibility = () => { if (this.page.hidden) this.stop(); };
  private exit = () => { this.exited = true; this.stop(); };
  private enter = () => { this.exited = false; };
  dispose() {
    this.exit(); this.oscillator?.stop(); void this.context?.close();
    this.host.removeEventListener('pointerdown', this.gesture); this.host.removeEventListener('keydown', this.gesture);
    this.host.removeEventListener('pagehide', this.exit); this.host.removeEventListener('pageshow', this.enter);
    this.host.removeEventListener('blur', this.stop); this.page.removeEventListener('visibilitychange', this.visibility);
  }
}
