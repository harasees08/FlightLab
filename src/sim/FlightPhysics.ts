import { AircraftState, clamp, DEG, KNOT } from './AircraftStore';
import { detectTouchdown, stepRollout } from './LandingEvaluation';

/** Deterministic, fixed-step point-mass model. SI units internally; no scripted approach path. */
export function stepFlight(s: AircraftState, dt: number) {
  if (s.paused || s.finished) return;
  s.time += dt;
  s.flapPosition += clamp(s.flapCommand - s.flapPosition, -4 * dt, 4 * dt);
  const available = s.fuelSelector === 'OFF' ? 0 : s.fuelSelector === 'LEFT' ? s.fuelLeft : s.fuelSelector === 'RIGHT' ? s.fuelRight : s.fuelLeft + s.fuelRight;
  const mixtureFactor = s.mixture === 0 ? 0 : s.mixture < .9 ? .78 : 1;
  const power = available > 0 ? s.throttle * mixtureFactor * (s.carbHeat ? .93 : 1) : 0;
  const targetRPM = available > 0 && s.mixture > 0 ? 650 + 1850 * power + s.speed * 8 : 0;
  s.rpm += (Math.min(targetRPM, 2700) - s.rpm) * Math.min(1, dt * 2);
  const burn = power * 8.5 / 3600 * dt;
  if (s.fuelSelector === 'BOTH') {
    const leftShare = s.fuelLeft > 0 ? (s.fuelRight > 0 ? .5 : 1) : 0;
    s.fuelLeft = Math.max(0, s.fuelLeft - burn * leftShare);
    s.fuelRight = Math.max(0, s.fuelRight - burn * (1 - leftShare));
  } else if (s.fuelSelector === 'LEFT') s.fuelLeft = Math.max(0, s.fuelLeft - burn);
  else if (s.fuelSelector === 'RIGHT') s.fuelRight = Math.max(0, s.fuelRight - burn);
  s.oilPressure += ((s.rpm > 600 ? 40 + s.rpm / 65 : 0) - s.oilPressure) * dt * .5;
  s.oilTemperature += ((120 + power * 120) - s.oilTemperature) * dt * .01;

  if (s.landing.phase === 'rollout') { stepRollout(s, dt, power); return; }
  const previous = { ...s, time: s.time - dt };

  const authority = clamp(s.speed / (65 * KNOT), .3, 1.5);
  s.pitchRate += (s.elevator * .31 * authority - s.pitchRate * 2.3 - (s.pitch - s.trim) * .32) * dt;
  s.rollRate += (s.aileron * .9 * authority - s.rollRate * 2.4) * dt;
  s.pitch = clamp(s.pitch + s.pitchRate * dt, -35 * DEG, 35 * DEG);
  s.roll = clamp(s.roll + s.rollRate * dt, -70 * DEG, 70 * DEG);
  const alpha = s.pitch - s.gamma;
  const stallAngle = (16 - s.flapPosition * .035) * DEG;
  let cl = .24 + 4.8 * alpha + .012 * s.flapPosition;
  if (alpha > stallAngle) cl *= clamp(1 - (alpha - stallAngle) * 3, .25, 1);
  cl = clamp(cl, -.8, 1.8);
  const rho = 1.225 * Math.exp(-s.y / 10000);
  const qS = .5 * rho * s.speed * s.speed * 16.2;
  const lift = qS * cl;
  const drag = qS * (.033 + .055 * cl * cl + .0016 * s.flapPosition + .025 * Math.abs(s.slip));
  const thrust = 2350 * power * clamp(1 - s.speed / 115, .2, 1);
  const acceleration = (thrust - drag) / 1000 - 9.81 * Math.sin(s.gamma);
  s.speed = clamp(s.speed + acceleration * dt, 12, 110);
  s.gamma = clamp(s.gamma + (lift * Math.cos(s.roll) / 1000 - 9.81 * Math.cos(s.gamma)) / s.speed * dt, -.9, .7);
  s.turnRate = lift * Math.sin(s.roll) / (1000 * s.speed * Math.max(.35, Math.cos(s.gamma))) + s.rudder * .035;
  s.heading = (s.heading + s.turnRate * dt + Math.PI * 2) % (Math.PI * 2);
  s.slip += (s.rudder * .8 - s.rollRate * .3 - s.slip) * dt * 2;
  s.verticalSpeed = s.speed * Math.sin(s.gamma);
  s.groundSpeed = s.speed * Math.cos(s.gamma);
  s.vsi += (s.verticalSpeed * 196.8504 - s.vsi) * dt / 1.7;
  s.x += Math.sin(s.heading + s.slip * .025) * s.groundSpeed * dt;
  s.z -= Math.cos(s.heading + s.slip * .025) * s.groundSpeed * dt;
  s.y += s.verticalSpeed * dt;
  s.stall = alpha > stallAngle - 2 * DEG;
  s.flapOverspeed = s.flapPosition > .5 && s.speed / KNOT > 85;
  detectTouchdown(s, previous, dt);
}
