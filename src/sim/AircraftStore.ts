import type { LandingState } from './LandingEvaluation';
export type FuelSelector = 'BOTH' | 'RIGHT' | 'OFF' | 'LEFT';
export type CheckId = 'restraint' | 'fuel' | 'mixture' | 'carb';
export type TrainingControl = CheckId | 'flaps';
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const DEG = Math.PI / 180;
export const KNOT = 0.514444;
export const FT = 0.3048;
export const FIELD_ELEVATION = 50 * FT;
export interface AircraftState {
  time: number; x: number; y: number; z: number;
  pitch: number; roll: number; heading: number; pitchRate: number; rollRate: number; turnRate: number;
  speed: number; groundSpeed: number; gamma: number; verticalSpeed: number; vsi: number;
  throttle: number; mixture: number; carbHeat: boolean; rpm: number;
  flapCommand: number; flapPosition: number; fuelSelector: FuelSelector; fuelLeft: number; fuelRight: number;
  elevator: number; aileron: number; rudder: number; trim: number; slip: number;
  beltSecure: boolean; beltInspected: boolean; seatLocked: boolean; harnessSecure: boolean;
  oilPressure: number; oilTemperature: number; altimeterSetting: number;
  airborne: boolean; paused: boolean; finished: boolean; contactMessage: string;
  landing: LandingState;
  training: { setupComplete: boolean; interactions: Record<TrainingControl, number>; physicalReady: Record<TrainingControl, boolean> } | null;
  radio: { comActive: string; comStandby: string; transponder: string };
  checks: Record<CheckId, boolean>; events: { time: number; message: string }[];
  notice: string; noticeUntil: number; stall: boolean; flapOverspeed: boolean;
}

export function finalApproach(): AircraftState {
  return {
    time: 0, x: 0, y: FIELD_ELEVATION + 118, z: 2200,
    pitch: .036, roll: 0, heading: 0, pitchRate: 0, rollRate: 0, turnRate: 0,
    speed: 65 * KNOT, groundSpeed: 65 * KNOT, gamma: -.0524, verticalSpeed: -1.75, vsi: -345,
    throttle: .43, mixture: 1, carbHeat: true, rpm: 1720, flapCommand: 20, flapPosition: 20,
    fuelSelector: 'BOTH', fuelLeft: 16, fuelRight: 16,
    elevator: 0, aileron: 0, rudder: 0, trim: .036, slip: 0,
    beltSecure: true, beltInspected: false, seatLocked: true, harnessSecure: true,
    oilPressure: 72, oilTemperature: 175, altimeterSetting: 29.92,
    airborne: true, paused: false, finished: false, contactMessage: '',
    training: null,
    landing: { phase: 'approach', touchdown: null, classification: null, reasons: [], elapsed: 0,
      stableSeconds: 0, settledSeconds: 0, unstableSeconds: 0, controlled: true },
    radio: { comActive: '122.800', comStandby: '121.500', transponder: '1200' },
    checks: { restraint: false, fuel: false, mixture: false, carb: false }, events: [],
    notice: '', noticeUntil: 0, stall: false, flapOverspeed: false,
  };
}

export function configurationChallenge(): AircraftState {
  return { ...finalApproach(), paused: true, beltSecure: false, fuelSelector: 'LEFT', mixture: .65,
    carbHeat: false, flapCommand: 0, flapPosition: 0,
    training: { setupComplete: false, interactions: { restraint: 0, fuel: 0, mixture: 0, carb: 0, flaps: 0 },
      physicalReady: { restraint: false, fuel: false, mixture: false, carb: false, flaps: false } } };
}

export class AircraftStore {
  state: AircraftState;
  constructor(private initialState: () => AircraftState = configurationChallenge) { this.state = initialState(); }
  reset() { this.state = this.initialState(); }
  log(message: string) {
    const s = this.state;
    s.events.push({ time: s.time, message });
    if (s.events.length > 100) s.events.shift();
    s.notice = message; s.noticeUntil = performance.now() + 3500;
  }
  throttle(delta: number) { this.state.throttle = clamp(this.state.throttle + delta, 0, 1); }
  flaps(delta: number) {
    const s = this.state;
    if (delta > 0 && s.speed / KNOT > 85) {
      this.log('Flap extension blocked above 85 KIAS · training guard'); return;
    }
    s.flapCommand = clamp(s.flapCommand + delta, 0, 40);
    this.log(`Flaps commanded ${s.flapCommand}°`);
  }
  controlCondition(id: TrainingControl) {
    const s = this.state;
    return { restraint: s.beltSecure && s.harnessSecure && s.seatLocked && s.beltInspected,
      fuel: s.fuelSelector === 'BOTH', mixture: s.mixture === 1, carb: s.carbHeat,
      flaps: s.flapCommand === 20 && s.speed / KNOT <= 85 }[id];
  }
  physicallyConfigured(id: TrainingControl) { return !this.state.training || this.state.training.physicalReady[id]; }
  checkCondition(id: CheckId) { return this.controlCondition(id) && this.physicallyConfigured(id); }
  recordPhysicalInteraction(id: TrainingControl) {
    const t = this.state.training;
    if (t) {
      t.interactions[id]++;
      t.physicalReady[id] = this.controlCondition(id);
      if (id === 'restraint' && t.physicalReady.restraint) {
        t.setupComplete = true;
        this.log('Belt secured · configure the cockpit, then Resume when ready.');
      }
    }
    this.invalidateChecks();
  }
  canResume() { return !this.state.training || (this.state.training.setupComplete && this.checkCondition('restraint')); }
  verify(id: CheckId) {
    this.state.checks[id] = this.checkCondition(id);
    if (!this.state.checks[id]) this.log(id === 'restraint' ? 'Look down and inspect the secured restraint first.' : 'Check the physical cockpit control before verifying.');
  }
  invalidateChecks() {
    const t = this.state.training;
    if (t) for (const id of Object.keys(t.physicalReady) as TrainingControl[]) {
      if (!this.controlCondition(id)) t.physicalReady[id] = false;
    }
    for (const id of Object.keys(this.state.checks) as CheckId[]) {
      if (!this.checkCondition(id)) this.state.checks[id] = false;
    }
  }
}
