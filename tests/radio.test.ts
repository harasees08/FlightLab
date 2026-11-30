import {test} from 'node:test';
import assert from 'node:assert/strict';
import {AircraftStore,finalApproach} from '../src/sim/AircraftStore';
import {RadioCheckpoint,RADIO_QUESTION} from '../src/sim/RadioCheckpoint';
import {stepFlight} from '../src/sim/FlightPhysics';

test('radio checkpoint pauses near half approach distance and freezes the actual physics',()=>{
  const store=new AircraftStore(finalApproach),quiz=new RadioCheckpoint(store);
  for(let i=0;i<120*100&&!quiz.active&&!store.state.finished;i++){stepFlight(store.state,1/120);quiz.tick()}
  assert.equal(quiz.phase,'question');assert.equal(store.state.paused,true);
  assert.ok(store.state.z<=1100&&store.state.z>1090);assert.ok(store.state.time>20);
  const before=JSON.stringify(store.state);
  for(let i=0;i<1200;i++){stepFlight(store.state,1/120);quiz.tick()}
  assert.equal(JSON.stringify(store.state),before);
  assert.equal(quiz.continue(),false);assert.equal(store.state.paused,true);
  quiz.answer(RADIO_QUESTION.correct);assert.equal(quiz.phase,'feedback');
  assert.equal(quiz.continue(),true);assert.equal(store.state.paused,false);
  const time=store.state.time;stepFlight(store.state,1/120);assert.ok(store.state.time>time);
  for(let i=0;i<200;i++){stepFlight(store.state,1/120);quiz.tick()}
  assert.equal(quiz.phase,'done');
});

test('each answer gives one fixed result, then Continue; reset rearms for the next attempt',()=>{
  for(let answer=0;answer<4;answer++){
    const store=new AircraftStore(finalApproach),quiz=new RadioCheckpoint(store);
    store.state.z=1100;quiz.tick();quiz.answer(-1);assert.equal(quiz.selected,null);
    quiz.answer(answer);assert.equal(quiz.selected,answer);assert.equal(quiz.phase,'feedback');
    quiz.answer((answer+1)%4);assert.equal(quiz.selected,answer);
    assert.ok(RADIO_QUESTION.explanations[answer].length>30);
    quiz.continue();quiz.tick();assert.equal(quiz.phase,'done');
    store.reset();quiz.tick();assert.equal(quiz.phase,'waiting');assert.equal(quiz.selected,null);
    store.state.z=1100;quiz.tick();assert.equal(quiz.phase,'question');
  }
});

test('setup, manual pause, rollout, and failed contact cannot trigger an approach question',()=>{
  for(const condition of ['paused','ground','rollout','finished'] as const){
    const store=new AircraftStore(finalApproach),quiz=new RadioCheckpoint(store);store.state.z=1000;
    if(condition==='paused')store.state.paused=true;
    if(condition==='ground')store.state.airborne=false;
    if(condition==='rollout')store.state.landing.phase='rollout';
    if(condition==='finished')store.state.finished=true;
    quiz.tick();assert.equal(quiz.phase,'waiting');
  }
  const challenge=new AircraftStore(),quiz=new RadioCheckpoint(challenge);challenge.state.z=1000;quiz.tick();assert.equal(quiz.active,false);
});

test('an active quiz retains pause and starting close to touchdown avoids a late distraction',()=>{
  const store=new AircraftStore(finalApproach),quiz=new RadioCheckpoint(store);store.state.z=1000;quiz.tick();
  store.state.paused=false;quiz.tick();assert.equal(store.state.paused,true);
  const near=new AircraftStore(()=>({...finalApproach(),z:100})),lateQuiz=new RadioCheckpoint(near);
  near.state.z=40;lateQuiz.tick();assert.equal(lateQuiz.active,false);
});
