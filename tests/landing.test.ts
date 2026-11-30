import test from 'node:test';
import assert from 'node:assert/strict';
import { AircraftStore, finalApproach, DEG, KNOT, FIELD_ELEVATION } from '../src/sim/AircraftStore.ts';
import { stepFlight } from '../src/sim/FlightPhysics.ts';
import { gearPoints, LANDING, headingError, onRunway } from '../src/sim/LandingEvaluation.ts';
import { bindRunwaySurfaces, landingSurfaceY, runwayLocation, runwayFrame } from '../src/scene/RunwaySurface.ts';
import * as THREE from 'three';

const advance=(s:ReturnType<typeof finalApproach>,seconds:number)=>{for(let i=0;i<Math.ceil(seconds*120);i++)stepFlight(s,1/120);return s};
function approach(overrides:Partial<ReturnType<typeof finalApproach>>={}) {
  const s=Object.assign(finalApproach(),{x:0,z:-200,pitch:3*DEG,trim:3*DEG,verticalSpeed:-1.4},overrides);
  s.gamma=Math.asin(s.verticalSpeed/s.speed);s.groundSpeed=s.speed*Math.cos(s.gamma);
  const surface=onRunway(s.x,s.z)?LANDING.runway.surfaceY:FIELD_ELEVATION+(Math.abs(s.x)<=70&&s.z>=-1350&&s.z<=150?.17:0);
  s.y+=surface+.01-Math.min(...gearPoints(s).map(p=>p.y));
  return s;
}
function touchdown(overrides:Partial<ReturnType<typeof finalApproach>>={}) {
  const s=approach(overrides);advance(s,.1);assert.ok(s.landing.touchdown);return s;
}
function stop(s:ReturnType<typeof finalApproach>){s.throttle=0;s.elevator=-1;advance(s,25);return s;}

test('controlled touchdown records immutable measurements, then finishes after slow stable rollout',()=>{
  const s=touchdown();const t=structuredClone(s.landing.touchdown)!;
  assert.equal(s.finished,false);assert.equal(s.airborne,false);assert.equal(s.landing.phase,'rollout');assert.equal(s.landing.classification,'successful');
  assert.ok(t.verticalSpeed<0&&t.airspeed>60*KNOT&&t.groundSpeed>60*KNOT);assert.ok(t.onRunway);
  assert.ok(t.fromThreshold>199&&t.toRunwayEnd>900&&t.leftClearance>13&&t.rightClearance>13);
  assert.ok(t.time>0&&t.time<.02);assert.ok(t.gearVerticalSpeed<0);
  stop(s);assert.equal(s.finished,true);assert.equal(s.landing.classification,'successful');assert.equal(s.landing.controlled,true);
  assert.ok(s.landing.stableSeconds>=LANDING.rollout.stableSeconds);assert.ok(s.groundSpeed<=LANDING.rollout.finishSpeed);
  assert.deepEqual(s.landing.touchdown,t);assert.ok(s.z<t.z);assert.ok(Math.abs(Math.min(...gearPoints(s).map(p=>p.y))-LANDING.runway.surfaceY)<1e-6);
});
test('hard touchdown is rough and a severe impact fails, even after a controlled rollout',()=>{
  assert.equal(stop(touchdown({verticalSpeed:-3})).landing.classification,'rough');
  assert.equal(stop(touchdown({verticalSpeed:-5})).landing.classification,'failed');
});
test('left/right grass and a wheel outside the edge fail immediately without rollout',()=>{
  for(const x of [-50,50,14.8]){
    const s=touchdown({x,pitch:0,trim:0});
    assert.equal(s.landing.classification,'failed');assert.equal(s.landing.touchdown!.onRunway,false);
    assert.equal(s.landing.controlled,false);assert.equal(s.finished,true);assert.equal(s.landing.phase,'complete');
    assert.equal(s.landing.elapsed,0);assert.equal(s.contactMessage,'Landing Failed — Off-Runway Touchdown.');
    const ended=structuredClone(s);advance(s,2);assert.deepEqual(s,ended);
  }
});
test('before-threshold and beyond-end contacts immediately terminate the attempt',()=>{
  for(const z of [200,-1300]){const s=touchdown({z,pitch:0,trim:0});assert.equal(s.landing.classification,'failed');assert.equal(s.finished,true);assert.equal(s.landing.phase,'complete');assert.equal(s.landing.elapsed,0);}
});
test('severe bank, pitch and heading cannot pass; heading wraps around north',()=>{
  for(const overrides of [{roll:20*DEG},{heading:25*DEG},{pitch:-10*DEG,trim:-10*DEG}]) assert.equal(touchdown(overrides).landing.classification,'failed');
  assert.equal(touchdown({heading:Math.PI*2-2*DEG}).landing.classification,'successful');
  assert.ok(Math.abs(headingError(Math.PI*2-2*DEG)+2*DEG)<1e-12);
});
test('speed and centerline training targets downgrade an otherwise controlled touchdown',()=>{
  assert.equal(touchdown({speed:80*KNOT}).landing.classification,'rough');
  assert.equal(touchdown({x:7}).landing.classification,'rough');
});
test('wheels must descend through a surface; body proximity or climbing is not touchdown',()=>{
  const s=approach({verticalSpeed:2,pitch:.15,trim:.15});advance(s,.02);
  assert.equal(s.landing.touchdown,null);assert.equal(s.airborne,true);
  const high=finalApproach();advance(high,1);assert.equal(high.landing.phase,'approach');
});
test('braking reduces stopping distance; Q/E rudder steering changes heading on ground',()=>{
  const a=touchdown(),b=structuredClone(a);a.throttle=b.throttle=0;a.elevator=-1;advance(a,5);advance(b,5);
  assert.ok(a.groundSpeed<b.groundSpeed-8);assert.ok(a.z>b.z);
  const c=touchdown();const start=c.heading;c.rudder=.5;advance(c,.5);assert.ok(c.heading>start+.03);
});
test('a later runway excursion fails an initially good touchdown and cannot recover success',()=>{
  const s=touchdown({x:4});s.rudder=1;advance(s,5);assert.equal(s.landing.classification,'failed');
  assert.equal(s.finished,true);assert.equal(s.landing.phase,'complete');assert.equal(s.landing.controlled,false);
  assert.ok(s.groundSpeed>LANDING.rollout.finishSpeed);assert.ok(s.landing.elapsed<5);
  assert.equal(s.contactMessage,'Landing Failed — Runway Excursion.');
});
test('fast or turning rollout cannot finish successfully and cannot remain open forever',()=>{
  const s=touchdown();s.throttle=1;advance(s,4);assert.equal(s.finished,false);assert.equal(s.landing.stableSeconds,0);
  advance(s,60);assert.equal(s.finished,true);assert.equal(s.landing.classification,'failed');
});
test('a rotating gear impact cannot pass with a gentle body descent',()=>{
  const s=touchdown({pitch:0,trim:0,pitchRate:-4});assert.notEqual(s.landing.classification,'successful');
  assert.ok(s.landing.touchdown!.gearVerticalSpeed<s.landing.touchdown!.verticalSpeed);
});
test('paused rollout is frozen and reset clears all measurements and outcomes',()=>{
  const store=new AircraftStore(finalApproach);store.state=touchdown();store.state.paused=true;const before=structuredClone(store.state);advance(store.state,4);assert.deepEqual(store.state,before);
  store.state.paused=false;stop(store.state);store.reset();assert.deepEqual(store.state,finalApproach());
  assert.equal(store.state.landing.touchdown,null);assert.equal(store.state.landing.phase,'approach');
});
test('gear transform matches the aircraft YXZ transform',async()=>{
  const THREE=await import('three');const s=approach({pitch:.1,roll:.2,heading:1.2});
  const transform=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(s.pitch,-s.heading,-s.roll,'YXZ'));
  transform.setPosition(s.x,s.y,s.z);const points=gearPoints(s);
  LANDING.gear.forEach((g,i)=>{const p=new THREE.Vector3(g.x,g.y,g.z).applyMatrix4(transform);assert.ok(p.distanceTo(new THREE.Vector3(points[i].x,points[i].y,points[i].z))<1e-12)});
});
test('the original reset approach can reach a controlled runway landing and rollout',()=>{
  const s=finalApproach();for(let i=0;i<90*120&&s.airborne;i++)stepFlight(s,1/120);
  assert.ok(s.landing.touchdown?.onRunway);assert.equal(s.finished,false);
  stop(s);assert.equal(s.landing.classification,'successful');assert.equal(s.finished,true);
});
test('flying over grass stays airborne and resetting an immediate failure clears the mission',()=>{
  const airborne=finalApproach();airborne.x=50;advance(airborne,1);
  assert.equal(airborne.finished,false);assert.equal(airborne.landing.phase,'approach');assert.equal(airborne.landing.touchdown,null);
  const store=new AircraftStore();const initial=structuredClone(store.state);
  store.state=touchdown({x:-50});assert.equal(store.state.finished,true);store.reset();assert.deepEqual(store.state,initial);
});
test('collision uses the actual translated, rotated and scaled mesh and its parent transform',()=>{
  const parent=new THREE.Group();parent.position.set(850,FIELD_ELEVATION,-900);parent.rotation.y=-.35;
  const runway=new THREE.Mesh(new THREE.BoxGeometry(42,.15,1000));runway.position.set(120,.22,-450);runway.rotation.y=-.6;runway.scale.set(1.2,1,.85);parent.add(runway);
  const grass=new THREE.Mesh(new THREE.BoxGeometry(180,.1,1400));grass.position.copy(runway.position);grass.position.y=.12;grass.rotation.copy(runway.rotation);parent.add(grass);
  const restore=bindRunwaySurfaces(runway,grass);
  try{
    parent.updateMatrixWorld(true);
    const p=runway.localToWorld(new THREE.Vector3(0,.075,200));
    const location=runwayLocation(p.x,p.z);assert.equal(location.inside,true);assert.ok(Math.abs(location.fromThreshold-255)<1e-7);
    assert.equal(onRunway(0,-200),false);assert.ok(Math.abs(runwayFrame().heading-.95)<1e-12);
    const s=approach({x:p.x,z:p.z,pitch:0,trim:0,heading:runwayFrame().heading});
    s.y=landingSurfaceY(s.x,s.z)+1.21;advance(s,.1);
    assert.equal(s.landing.phase,'rollout');assert.equal(s.finished,false);assert.equal(s.landing.classification,'successful');
    assert.ok(Math.abs(s.landing.touchdown!.centerline)<1e-7);assert.ok(Math.abs(s.landing.touchdown!.headingError)<1e-7);
    const outside=runway.localToWorld(new THREE.Vector3(26,.075,200));
    const miss=approach({x:outside.x,z:outside.z,pitch:0,trim:0,heading:runwayFrame().heading});
    miss.y=landingSurfaceY(miss.x,miss.z)+1.21;advance(miss,.1);
    assert.equal(miss.finished,true);assert.equal(miss.contactMessage,'Landing Failed — Off-Runway Touchdown.');
    const edge=runway.localToWorld(new THREE.Vector3(21+.001,.075,200));assert.equal(onRunway(edge.x,edge.z),false);
  }finally{restore();}
});
