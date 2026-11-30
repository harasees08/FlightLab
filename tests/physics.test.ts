import test from 'node:test';
import assert from 'node:assert/strict';
import { AircraftStore, finalApproach, KNOT, FIELD_ELEVATION } from '../src/sim/AircraftStore.ts';
import { stepFlight } from '../src/sim/FlightPhysics.ts';
import { gearPoints, LANDING } from '../src/sim/LandingEvaluation.ts';
const advance=(s:ReturnType<typeof finalApproach>,seconds:number)=>{for(let i=0;i<seconds*120;i++)stepFlight(s,1/120);return s};
test('repeatable approach remains stable and descends toward a stationary runway',()=>{
  const a=advance(finalApproach(),45),b=advance(finalApproach(),45);
  assert.deepEqual(a,b);assert.ok(a.z<900&&a.z>500);assert.ok(a.y>FIELD_ELEVATION+15&&a.y<FIELD_ELEVATION+100);assert.ok(a.speed/KNOT>55&&a.speed/KNOT<75);assert.equal(a.finished,false);
});
test('power changes motion and RPM, not just displayed configuration',()=>{
  const high=finalApproach(),low=finalApproach();high.throttle=1;low.throttle=0;advance(high,15);advance(low,15);
  assert.ok(high.rpm>low.rpm+900);assert.ok(high.speed>low.speed);assert.ok(high.y>low.y);
});
test('pitch, roll and rudder inputs change physical state continuously',()=>{
  const up=finalApproach(),down=finalApproach(),bank=finalApproach(),rudder=finalApproach();up.elevator=.5;down.elevator=-.5;bank.aileron=.5;rudder.rudder=.5;
  for(const s of [up,down,bank,rudder])advance(s,3);
  assert.ok(up.pitch>down.pitch+.1);assert.ok(up.y>down.y);assert.ok(bank.roll>.15);assert.ok(bank.heading>.01);assert.ok(bank.x>0);assert.ok(rudder.heading>0);assert.ok(rudder.slip>0);
});
test('flaps take time to travel, influence drag, and enforce the training limit',()=>{
  const store=new AircraftStore(finalApproach);store.flaps(20);advance(store.state,1);assert.ok(store.state.flapPosition>23.9&&store.state.flapPosition<24.1);
  advance(store.state,4.1);assert.equal(store.state.flapPosition,40);
  const clean=finalApproach(),dirty=finalApproach();clean.flapCommand=0;clean.flapPosition=0;dirty.flapCommand=40;dirty.flapPosition=40;advance(clean,12);advance(dirty,12);assert.ok(dirty.speed<clean.speed);
  store.state.speed=86*KNOT;store.state.flapCommand=0;store.flaps(10);assert.equal(store.state.flapCommand,0);store.state.flapPosition=20;advance(store.state,.1);assert.equal(store.state.flapOverspeed,true);
});
test('fuel OFF, empty selected tank and mixture cutoff remove engine power',()=>{
  for(const mode of ['off','empty','mixture']){const s=finalApproach();if(mode==='off')s.fuelSelector='OFF';else if(mode==='empty'){s.fuelSelector='LEFT';s.fuelLeft=0;}else s.mixture=0;advance(s,8);assert.ok(s.rpm<1);}
  const both=finalApproach();both.fuelLeft=0;advance(both,5);assert.ok(both.rpm>1000);assert.ok(both.fuelRight<16);
});
test('carburetor heat has a qualitative power penalty',()=>{const hot=finalApproach(),cold=finalApproach();cold.carbHeat=false;advance(hot,8);advance(cold,8);assert.ok(hot.rpm<cold.rpm);assert.ok(hot.speed<cold.speed)});
test('checklist rejects incorrect state and invalidates previous verification',()=>{
  const store=new AircraftStore(finalApproach);store.verify('restraint');assert.equal(store.state.checks.restraint,false);
  store.state.beltInspected=true;store.verify('restraint');assert.equal(store.state.checks.restraint,true);
  store.verify('carb');assert.equal(store.state.checks.carb,true);store.state.carbHeat=false;store.invalidateChecks();assert.equal(store.state.checks.carb,false);
  store.state.mixture=.65;store.verify('mixture');assert.equal(store.state.checks.mixture,false);store.state.fuelSelector='LEFT';store.verify('fuel');assert.equal(store.state.checks.fuel,false);
  store.reset();assert.deepEqual(store.state,finalApproach());
});
test('pause freezes simulation and gear contact begins rollout without ending exercise',()=>{const s=finalApproach();s.paused=true;const copy=structuredClone(s);advance(s,5);assert.deepEqual(s,copy);s.paused=false;s.z=-200;s.pitch=0;s.y=LANDING.runway.surfaceY+1.21;s.gamma=-.1;advance(s,.1);assert.equal(s.finished,false);assert.equal(s.airborne,false);assert.equal(s.landing.phase,'rollout');assert.ok(Math.abs(Math.min(...gearPoints(s).map(p=>p.y))-LANDING.runway.surfaceY)<1e-5)});
test('wide input combinations remain finite over long runs',()=>{
  for(let n=0;n<12;n++){const s=finalApproach();s.y=4000;s.throttle=n/11;s.flapCommand=n%5*10;s.elevator=Math.sin(n);s.aileron=Math.cos(n);s.rudder=Math.sin(n*2);advance(s,120);for(const value of Object.values(s))if(typeof value==='number')assert.ok(Number.isFinite(value));assert.ok(s.speed>=0);}
});
