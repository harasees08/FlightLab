import { AircraftStore, AircraftState } from './AircraftStore';
import { runwayLocation } from '../scene/RunwaySurface';
import { PROCEDURE_QUESTIONS, ProcedureQuestion } from './ProcedureQuestions';

// Retained for fixtures that specifically reference the original traffic-call item.
export const RADIO_QUESTION=PROCEDURE_QUESTIONS[0];

// Independent training state: no changes to aerodynamics, landing classification, or radio tuning.
export class RadioCheckpoint {
  private attempt: AircraftState;
  private initialDistance:number;
  private currentQuestion:ProcedureQuestion;
  phase:'waiting'|'question'|'feedback'|'done'='waiting';
  selected:number|null=null;
  constructor(private store:AircraftStore,private random:()=>number=Math.random){
    this.attempt=store.state;this.initialDistance=this.distance();this.currentQuestion=this.chooseQuestion();
  }
  private chooseQuestion(previous?:ProcedureQuestion){
    const choices=PROCEDURE_QUESTIONS.filter(question=>question!==previous);
    return choices[Math.floor(this.random()*choices.length)];
  }
  get question(){return this.currentQuestion}
  private distance(){const s=this.store.state;return Math.max(0,-runwayLocation(s.x,s.z).fromThreshold)}
  get active(){return this.phase==='question'||this.phase==='feedback'}
  tick(){
    const s=this.store.state;
    if(s!==this.attempt){this.attempt=s;this.initialDistance=this.distance();this.phase='waiting';this.selected=null;this.currentQuestion=this.chooseQuestion(this.currentQuestion);}
    if(this.active){s.paused=true;return;}
    if(this.phase!=='waiting'||s.paused||s.finished||!s.airborne||s.landing.phase!=='approach')return;
    if(this.initialDistance>200&&this.distance()<=this.initialDistance*.5){this.phase='question';s.paused=true;}
  }
  answer(index:number){if(this.phase!=='question'||!Number.isInteger(index)||index<0||index>=this.question.answers.length)return;this.selected=index;this.phase='feedback';}
  continue(){
    if(this.phase!=='feedback')return false;
    this.phase='done';this.store.state.paused=!this.store.canResume();return true;
  }
}
