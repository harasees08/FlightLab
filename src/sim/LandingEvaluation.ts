import { clamp, DEG, KNOT } from './AircraftStore';
import type { AircraftState } from './AircraftStore';
import { runwayFrame, runwayLocation, landingSurfaceY as surfaceY } from '../scene/RunwaySurface';

// Development heuristics for this point-mass simulator, NOT certified aircraft limits.
export const LANDING = {
  get runway() { return runwayFrame(); },
  gear: [
    { name: 'left main', x: -.95, y: -1.2, z: .1 },
    { name: 'right main', x: .95, y: -1.2, z: .1 },
    { name: 'nose', x: 0, y: -1.2, z: -1.5 },
  ],
  controlled: { descent: 2, bank: 5 * DEG, heading: 7 * DEG, minPitch: -2 * DEG, maxPitch: 10 * DEG,
    minSpeed: 50 * KNOT, maxSpeed: 75 * KNOT, centerline: 5 },
  failed: { descent: 4, bank: 15 * DEG, heading: 20 * DEG, minPitch: -8 * DEG, maxPitch: 18 * DEG },
  rollout: { finishSpeed: 10 * KNOT, stableSeconds: 3, minimumSeconds: 5, timeout: 60,
    stableHeading: 10 * DEG, stableTurnRate: .08, unstableSeconds: .5,
    rollingDeceleration: .65, brakingDeceleration: 2.8, powerAcceleration: 1.4, steeringRate: .24 },
} as const;
export type LandingClassification = 'successful' | 'rough' | 'failed';
export interface Touchdown {
  time: number; verticalSpeed: number; gearVerticalSpeed: number; airspeed: number; groundSpeed: number;
  bank: number; pitch: number; headingError: number; x: number; z: number;
  centerline: number; fromThreshold: number; toRunwayEnd: number;
  leftClearance: number; rightClearance: number; onRunway: boolean; gear: string;
}
export interface LandingState {
  phase: 'approach' | 'rollout' | 'complete'; touchdown: Touchdown | null;
  classification: LandingClassification | null; reasons: string[];
  elapsed: number; stableSeconds: number; settledSeconds: number; unstableSeconds: number;
  controlled: boolean;
}
type Pose = Pick<AircraftState, 'x' | 'y' | 'z' | 'pitch' | 'roll' | 'heading'>;
export const headingError = (heading: number) => Math.atan2(Math.sin(heading - LANDING.runway.heading), Math.cos(heading - LANDING.runway.heading));
export function onRunway(x: number, z: number) {
  return runwayLocation(x, z).inside;
}
function failOffRunway(s: AircraftState, excursion = false) {
  s.landing.classification = 'failed'; s.landing.controlled = false;
  s.landing.phase = 'complete'; s.finished = true;
  s.contactMessage = excursion ? 'Landing Failed — Runway Excursion.' : 'Landing Failed — Off-Runway Touchdown.';
  reason(s, excursion ? 'Runway excursion during rollout' : 'Gear contact outside runway boundaries', 'failed');
}
export function gearPoints(s: Pose) {
  const cr = Math.cos(s.roll), sr = Math.sin(s.roll), cp = Math.cos(s.pitch), sp = Math.sin(s.pitch);
  const ch = Math.cos(s.heading), sh = Math.sin(s.heading);
  return LANDING.gear.map(g => {
    // Match the aircraft's intrinsic Y-X-Z rotation (pitch, -heading, -roll).
    const x = cr * g.x + sr * g.y, y = -sr * g.x + cr * g.y;
    const yp = cp * y - sp * g.z, z = sp * y + cp * g.z;
    return { name: g.name, x: s.x + ch * x - sh * z, y: s.y + yp, z: s.z + sh * x + ch * z };
  });
}
function reason(s: AircraftState, message: string, severity: LandingClassification) {
  if (!s.landing.reasons.includes(message)) s.landing.reasons.push(message);
  if (severity === 'failed' || s.landing.classification === 'successful') s.landing.classification = severity;
}
function gradeTouchdown(s: AircraftState, t: Touchdown) {
  const good = LANDING.controlled, bad = LANDING.failed;
  // Rotation can drive a wheel down faster than the aircraft reference point.
  const descent = Math.max(0, -t.verticalSpeed, -t.gearVerticalSpeed);
  s.landing.classification = 'successful';
  if (!t.onRunway) reason(s, 'Gear contact outside runway boundaries', 'failed');
  if (descent > good.descent) reason(s, 'Hard touchdown', descent > bad.descent ? 'failed' : 'rough');
  if (Math.abs(t.bank) > good.bank) reason(s, 'Excessive bank at touchdown', Math.abs(t.bank) > bad.bank ? 'failed' : 'rough');
  if (Math.abs(t.headingError) > good.heading) reason(s, 'Heading misaligned with runway', Math.abs(t.headingError) > bad.heading ? 'failed' : 'rough');
  if (t.pitch < good.minPitch || t.pitch > good.maxPitch) reason(s, 'Unstable touchdown pitch', t.pitch < bad.minPitch || t.pitch > bad.maxPitch ? 'failed' : 'rough');
  if (t.airspeed < good.minSpeed || t.airspeed > good.maxSpeed) reason(s, 'Touchdown airspeed outside training target', 'rough');
  if (Math.abs(t.centerline) > good.centerline) reason(s, 'Touchdown far from centerline', 'rough');
}
export function detectTouchdown(s: AircraftState, previous: AircraftState, dt: number) {
  const before = gearPoints(previous), after = gearPoints(s);
  let fraction = Infinity, index = -1;
  for (let i = 0; i < after.length; i++) {
    const a = before[i], b = after[i];
    // A descending wheel must cross the actual surface, not just a body-altitude threshold.
    if (b.y >= a.y || a.y < surfaceY(a.x, a.z) - .001 || b.y > surfaceY(b.x, b.z)) continue;
    let lo = 0, hi = 1;
    for (let j = 0; j < 16; j++) {
      const m = (lo + hi) / 2, x = a.x + (b.x - a.x) * m, z = a.z + (b.z - a.z) * m;
      if (a.y + (b.y - a.y) * m > surfaceY(x, z)) lo = m; else hi = m;
    }
    if (hi < fraction) { fraction = hi; index = i; }
  }
  if (index < 0) return;
  const lerp = (a: number, b: number) => a + (b - a) * fraction;
  for (const key of ['x', 'y', 'z', 'pitch', 'roll'] as const) s[key] = lerp(previous[key], s[key]);
  s.heading = previous.heading + Math.atan2(Math.sin(s.heading - previous.heading), Math.cos(s.heading - previous.heading)) * fraction;
  const points = gearPoints(s), contact = points[index], contactLocation = runwayLocation(contact.x, contact.z);
  const locations = points.map(p => runwayLocation(p.x, p.z));
  const t: Touchdown = {
    time: previous.time + dt * fraction, verticalSpeed: lerp(previous.verticalSpeed, s.verticalSpeed),
    gearVerticalSpeed: (after[index].y - before[index].y) / dt,
    airspeed: lerp(previous.speed, s.speed), groundSpeed: lerp(previous.groundSpeed, s.groundSpeed),
    bank: s.roll, pitch: s.pitch, headingError: headingError(s.heading), x: contact.x, z: contact.z,
    centerline: (locations[0].centerline + locations[1].centerline) / 2,
    fromThreshold: contactLocation.fromThreshold, toRunwayEnd: contactLocation.toRunwayEnd,
    leftClearance: Math.min(...locations.map(p => p.leftClearance)),
    rightClearance: Math.min(...locations.map(p => p.rightClearance)),
    onRunway: points.every(p => onRunway(p.x, p.z)), gear: contact.name,
  };
  s.landing.touchdown = t;
  s.landing.controlled = t.onRunway;
  s.airborne = false; s.finished = false; s.groundSpeed = t.groundSpeed; s.speed = t.airspeed;
  s.verticalSpeed = 0; s.gamma = 0; s.pitchRate = 0; s.rollRate = 0; s.turnRate = 0; s.stall = false;
  if (!t.onRunway) { failOffRunway(s); return; }
  s.landing.phase = 'rollout'; gradeTouchdown(s, t);
}
export function stepRollout(s: AircraftState, dt: number, power: number) {
  const l = s.landing, r = LANDING.rollout;
  l.elapsed += dt;
  const brake = clamp(-s.elevator, 0, 1);
  const deceleration = r.rollingDeceleration + .0008 * s.groundSpeed ** 2 + brake * r.brakingDeceleration - power * r.powerAcceleration;
  const previousSpeed = s.groundSpeed;
  s.groundSpeed = Math.max(0, s.groundSpeed - deceleration * dt);
  s.speed = s.groundSpeed; // No wind or separate calibrated IAS model in this prototype.
  s.turnRate = s.rudder * r.steeringRate * Math.min(1, s.groundSpeed / 6);
  s.heading = (s.heading + s.turnRate * dt + Math.PI * 2) % (Math.PI * 2);
  const travel = (previousSpeed + s.groundSpeed) * .5 * dt;
  s.x += Math.sin(s.heading) * travel; s.z -= Math.cos(s.heading) * travel;
  s.pitch *= Math.exp(-3 * dt); s.roll *= Math.exp(-5 * dt); s.slip *= Math.exp(-4 * dt);
  s.pitchRate = 0; s.rollRate = 0; s.verticalSpeed = 0; s.gamma = 0; s.vsi *= Math.exp(-dt / 1.7); s.stall = false;
  // Settle the abstract gear onto the same surfaces used for touchdown detection.
  s.y += Math.max(...gearPoints(s).map(p => surfaceY(p.x, p.z) - p.y));
  const inside = gearPoints(s).every(p => onRunway(p.x, p.z));
  if (!inside) { failOffRunway(s, true); return; }
  const stable = inside && Math.abs(headingError(s.heading)) <= r.stableHeading && Math.abs(s.turnRate) <= r.stableTurnRate;
  if (!stable) l.unstableSeconds += dt;
  if (l.unstableSeconds > r.unstableSeconds) { l.controlled = false; reason(s, 'Unstable rollout', 'rough'); }
  const slow = s.groundSpeed <= r.finishSpeed;
  l.stableSeconds = stable && slow ? l.stableSeconds + dt : 0;
  l.settledSeconds = slow && Math.abs(s.turnRate) <= r.stableTurnRate ? l.settledSeconds + dt : 0;
  const complete = l.elapsed >= r.minimumSeconds && (l.stableSeconds >= r.stableSeconds || (l.classification === 'failed' && l.settledSeconds >= r.stableSeconds));
  if (complete || l.elapsed >= r.timeout) {
    if (!complete) { l.controlled = false; reason(s, 'Rollout did not stabilize and slow within 60 seconds', 'failed'); }
    l.phase = 'complete'; s.finished = true;
    s.contactMessage = l.classification === 'successful' ? 'Successful controlled landing' : l.classification === 'rough' ? 'Rough or unstable landing' : 'Failed landing / runway miss';
  }
}
