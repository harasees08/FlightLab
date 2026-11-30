import test from 'node:test';
import assert from 'node:assert/strict';
import { AircraftStore, configurationChallenge, KNOT } from '../src/sim/AircraftStore.ts';
import { stepFlight } from '../src/sim/FlightPhysics.ts';
import { hornActive, StallHorn, STALL_HORN } from '../src/audio/StallHorn.ts';

test('challenge starts paused, recoverable, and unable to verify without physical control use',()=>{
  const store=new AircraftStore(),s=store.state;
  assert.equal(s.paused,true);assert.equal(s.beltSecure,false);assert.equal(s.fuelSelector,'LEFT');assert.equal(s.mixture,.65);
  assert.equal(s.carbHeat,false);assert.equal(s.flapCommand,0);assert.equal(s.flapPosition,0);assert.equal(store.canResume(),false);
  const before=structuredClone(s);stepFlight(s,10);assert.deepEqual(s,before);
  s.beltSecure=s.beltInspected=true;s.fuelSelector='BOTH';s.mixture=1;s.carbHeat=true;
  for(const id of ['restraint','fuel','mixture','carb'] as const){store.verify(id);assert.equal(s.checks[id],false);}
  assert.equal(store.canResume(),false);
});
test('actual physical operation plus correct state permits verification; wrong state revokes credit',()=>{
  const store=new AircraftStore(),s=store.state;s.beltSecure=s.beltInspected=true;s.fuelSelector='BOTH';s.mixture=1;s.carbHeat=true;
  for(const id of ['restraint','fuel','mixture','carb'] as const){store.recordPhysicalInteraction(id);store.verify(id);assert.equal(s.checks[id],true);assert.equal(s.training!.interactions[id],1);}
  assert.equal(store.canResume(),true);assert.equal(s.paused,true);
  s.fuelSelector='LEFT';store.invalidateChecks();assert.equal(s.checks.fuel,false);assert.equal(s.training!.physicalReady.fuel,false);
  s.fuelSelector='BOTH';store.verify('fuel');assert.equal(s.checks.fuel,false);
  store.recordPhysicalInteraction('fuel');store.verify('fuel');assert.equal(s.checks.fuel,true);
});
test('flaps remain a separate physical configuration task using the original extension guard and travel',()=>{
  const store=new AircraftStore(),s=store.state;store.flaps(20);
  assert.equal(s.flapPosition,0);assert.equal(store.physicallyConfigured('flaps'),false);
  store.recordPhysicalInteraction('flaps');assert.equal(store.physicallyConfigured('flaps'),true);
  s.paused=false;stepFlight(s,.25);assert.equal(s.flapPosition,1); // Original 4 degrees/second.
  s.speed=86*KNOT;store.flaps(10);assert.equal(s.flapCommand,20);store.invalidateChecks();assert.equal(store.physicallyConfigured('flaps'),false);
  assert.deepEqual(Object.keys(s.checks),['restraint','fuel','mixture','carb']);
});
test('reset clears training interactions and all checklist/landing state',()=>{
  const store=new AircraftStore();store.state.beltSecure=store.state.beltInspected=true;store.recordPhysicalInteraction('restraint');store.state.paused=false;
  stepFlight(store.state,.1);store.reset();assert.deepEqual(store.state,configurationChallenge());
});
test('fixed-speed horn uses 52/55 KIAS hysteresis and mutes outside active airborne flight',()=>{
  const s=configurationChallenge();s.paused=false;
  assert.equal(STALL_HORN.activationKias,STALL_HORN.referenceKias+5);
  s.speed=52*KNOT;assert.equal(hornActive(false,s),true);
  s.speed=54*KNOT;assert.equal(hornActive(true,s),true);assert.equal(hornActive(false,s),false);
  s.speed=55*KNOT;assert.equal(hornActive(true,s),false);
  s.speed=40*KNOT;s.paused=true;assert.equal(hornActive(true,s),false);
  s.paused=false;s.airborne=false;assert.equal(hornActive(true,s),false);
  s.airborne=true;s.finished=true;assert.equal(hornActive(true,s),false);
});
test('one synthesized oscillator unlocks once and silences on speed recovery, pause, reset and exit',async()=>{
  class Param { value=0; setValueAtTime(v:number){this.value=v} cancelScheduledValues(){} }
  class FakeContext {
    state='suspended';currentTime=0;destination={};starts=0;stops=0;
    level=new Param(); createGain(){return {gain:this.level,connect(){}}}
    createOscillator(){const c=this;return {type:'',frequency:new Param(),connect(){},start(){c.starts++},stop(){c.stops++}}}
    async resume(){this.state='running'}async close(){this.state='closed'}
  }
  const saved=globalThis.AudioContext;globalThis.AudioContext=FakeContext as unknown as typeof AudioContext;
  const host=new EventTarget(),page=Object.assign(new EventTarget(),{hidden:false});
  const horn=new StallHorn(host as Window,page as unknown as Document);
  try{
    await horn.unlock();await horn.unlock();const ctx=horn.context as unknown as FakeContext;
    const s=configurationChallenge();s.paused=false;s.speed=50*KNOT;horn.update(s);assert.equal(ctx.level.value,STALL_HORN.gain);assert.equal(ctx.starts,1);
    s.speed=54*KNOT;horn.update(s);assert.ok(ctx.level.value>0);s.speed=55*KNOT;horn.update(s);assert.equal(ctx.level.value,0);
    s.speed=50*KNOT;horn.update(s);s.paused=true;horn.update(s);assert.equal(ctx.level.value,0);
    s.paused=false;horn.update(s);horn.stop();assert.equal(ctx.level.value,0);horn.update(configurationChallenge());assert.equal(ctx.level.value,0);
    horn.update(s);page.hidden=true;page.dispatchEvent(new Event('visibilitychange'));assert.equal(ctx.level.value,0);
    page.hidden=false;horn.update(s);host.dispatchEvent(new Event('pagehide'));horn.update(s);assert.equal(ctx.level.value,0);
    assert.equal(ctx.starts,1);
  }finally{horn.dispose();globalThis.AudioContext=saved;}
});
