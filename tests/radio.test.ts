import {test} from 'node:test';
import assert from 'node:assert/strict';
import {AircraftStore,finalApproach} from '../src/sim/AircraftStore';
import {RadioCheckpoint} from '../src/sim/RadioCheckpoint';
import {PROCEDURE_QUESTIONS} from '../src/sim/ProcedureQuestions';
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
  quiz.answer(quiz.question.correct);assert.equal(quiz.phase,'feedback');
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
    assert.ok(quiz.question.explanations[answer].length>20);
    quiz.continue();quiz.tick();assert.equal(quiz.phase,'done');
    store.reset();quiz.tick();assert.equal(quiz.phase,'waiting');assert.equal(quiz.selected,null);
    store.state.z=1100;quiz.tick();assert.equal(quiz.phase,'question');
  }
});

test('all eleven questions are reachable, complete, and have a valid answer key',()=>{
  assert.equal(PROCEDURE_QUESTIONS.length,11);
  assert.equal(new Set(PROCEDURE_QUESTIONS.map(q=>q.id)).size,11);
  assert.equal(new Set(PROCEDURE_QUESTIONS.map(q=>q.prompt)).size,11);
  for(let i=0;i<PROCEDURE_QUESTIONS.length;i++){
    const quiz=new RadioCheckpoint(new AircraftStore(finalApproach),()=> (i+.5)/PROCEDURE_QUESTIONS.length);
    const q=quiz.question;
    assert.equal(q,PROCEDURE_QUESTIONS[i]);
    assert.equal(q.answers.length,4);assert.equal(new Set(q.answers).size,4);
    assert.equal(q.explanations.length,q.answers.length);
    assert.ok(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<q.answers.length);
    assert.ok(q.explanations[q.correct].startsWith('Correct.'));
    for(const text of [q.title,q.prompt,q.note,...q.answers,...q.explanations])assert.ok(text.trim().length>0);
  }
});

test('every bank item supports all answers, one response, pause, Continue, and rearming',()=>{
  for(let i=0;i<PROCEDURE_QUESTIONS.length;i++)for(let answer=0;answer<4;answer++){
    const store=new AircraftStore(finalApproach),quiz=new RadioCheckpoint(store,()=> (i+.5)/PROCEDURE_QUESTIONS.length);
    const question=quiz.question;
    store.state.z=1100;quiz.tick();assert.equal(quiz.active,true);assert.equal(store.state.paused,true);
    for(const invalid of [-1,4,1.5,NaN,Infinity])quiz.answer(invalid);
    assert.equal(quiz.selected,null);assert.equal(quiz.continue(),false);
    quiz.answer(answer);quiz.answer((answer+1)%4);
    assert.equal(quiz.selected,answer);assert.equal(quiz.question,question);
    assert.equal(quiz.phase,'feedback');assert.equal(store.state.paused,true);
    assert.equal(quiz.continue(),true);assert.equal(store.state.paused,false);
    quiz.tick();assert.equal(quiz.phase,'done');
    store.reset();quiz.tick();assert.equal(quiz.phase,'waiting');assert.equal(quiz.selected,null);
    assert.notEqual(quiz.question.id,question.id);
  }
});

test('selection happens once per run and stays fixed across waiting, question, and feedback ticks',()=>{
  let draws=0;
  const store=new AircraftStore(finalApproach),quiz=new RadioCheckpoint(store,()=>{draws++;return .5});
  const first=quiz.question;
  for(let i=0;i<100;i++)quiz.tick();
  store.state.z=1100;for(let i=0;i<100;i++)quiz.tick();
  quiz.answer(first.correct);for(let i=0;i<100;i++)quiz.tick();
  assert.equal(draws,1);assert.equal(quiz.question,first);
  // Reset while feedback is active, without Continue.
  store.reset();quiz.tick();assert.equal(draws,2);assert.notEqual(quiz.question,first);
  assert.equal(quiz.phase,'waiting');assert.equal(quiz.selected,null);
  store.state.z=1100;quiz.tick();assert.equal(quiz.phase,'question');
  // Reset while the new question is unanswered.
  const second=quiz.question;store.reset();quiz.tick();assert.equal(draws,3);
  assert.equal(quiz.phase,'waiting');assert.notEqual(quiz.question,second);
});

test('Retry can select every other question and never immediately repeats any bank item',()=>{
  for(let previous=0;previous<PROCEDURE_QUESTIONS.length;previous++){
    const reached=new Set<string>();
    for(let next=0;next<PROCEDURE_QUESTIONS.length-1;next++){
      let draws=0;
      const store=new AircraftStore(finalApproach),quiz=new RadioCheckpoint(store,()=>
        draws++===0?(previous+.5)/PROCEDURE_QUESTIONS.length:(next+.5)/(PROCEDURE_QUESTIONS.length-1));
      assert.equal(quiz.question,PROCEDURE_QUESTIONS[previous]);
      store.reset();quiz.tick();assert.notEqual(quiz.question,PROCEDURE_QUESTIONS[previous]);
      reached.add(quiz.question.id);
    }
    assert.equal(reached.size,PROCEDURE_QUESTIONS.length-1);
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
