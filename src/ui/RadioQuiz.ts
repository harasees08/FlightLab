import { AircraftStore } from '../sim/AircraftStore';
import { RadioCheckpoint } from '../sim/RadioCheckpoint';
import type { ProcedureQuestion } from '../sim/ProcedureQuestions';
import { PilotCamera } from '../input/PilotCamera';

export class RadioQuiz {
  checkpoint:RadioCheckpoint;
  dialog:HTMLDialogElement;
  private lastPhase='';
  private lastQuestion:ProcedureQuestion|null=null;
  constructor(store:AircraftStore,private pilot:PilotCamera,private clear:()=>void){
    this.checkpoint=new RadioCheckpoint(store);
    this.dialog=document.createElement('dialog');this.dialog.className='radio-quiz';this.dialog.id='radio-quiz';
    this.dialog.setAttribute('aria-labelledby','radio-title');this.dialog.setAttribute('aria-describedby','radio-context');
    this.dialog.innerHTML=`<div class="radio-top"><span>PROCEDURE CHECKPOINT / 01</span><span>SIMULATION PAUSED</span></div><h2 id="radio-title"></h2><p id="radio-context"></p><div class="radio-answers">${Array.from({length:4},(_,i)=>`<button type="button" data-answer="${i}"><span>${String.fromCharCode(65+i)}</span><span></span></button>`).join('')}</div><div id="radio-feedback" role="status" aria-live="polite" hidden></div><div class="radio-bottom"><span id="radio-note"></span><button type="button" id="radio-continue" disabled>Continue approach →</button></div>`;
    document.body.append(this.dialog);
    this.dialog.addEventListener('cancel',e=>e.preventDefault());
    // Native modal focus trapping plus blocked flight shortcuts prevents keys leaking into the aircraft.
    this.dialog.addEventListener('keydown',e=>e.stopPropagation());
    this.dialog.querySelectorAll<HTMLButtonElement>('[data-answer]').forEach(b=>b.onclick=()=>{this.checkpoint.answer(Number(b.dataset.answer));this.render()});
    this.dialog.querySelector<HTMLButtonElement>('#radio-continue')!.onclick=()=>{
      if(this.checkpoint.continue()){this.clear();this.render();}
    };
  }
  get active(){return this.checkpoint.active}
  update(){this.checkpoint.tick();this.render()}
  private render(){
    const q=this.checkpoint,question=q.question;
    if(q.phase===this.lastPhase&&question===this.lastQuestion)return;
    this.lastPhase=q.phase;
    if(question!==this.lastQuestion){
      this.lastQuestion=question;
      this.dialog.querySelector('#radio-title')!.textContent=question.title;
      this.dialog.querySelector('#radio-context')!.textContent=question.prompt;
      this.dialog.querySelector('#radio-note')!.textContent=question.note;
      this.dialog.querySelectorAll<HTMLButtonElement>('[data-answer]').forEach((b,i)=>b.lastElementChild!.textContent=question.answers[i]);
      this.dialog.dataset.questionId=question.id;
    }
    this.dialog.dataset.phase=q.phase;
    if(!q.active){if(this.dialog.open)this.dialog.close();return;}
    if(!this.dialog.open){this.pilot.release();this.clear();this.dialog.showModal();}
    const feedback=this.dialog.querySelector<HTMLElement>('#radio-feedback')!;
    feedback.hidden=q.selected===null;
    this.dialog.querySelectorAll<HTMLButtonElement>('[data-answer]').forEach((b,i)=>{
      b.disabled=q.selected!==null;
      b.classList.toggle('correct',q.selected!==null&&i===question.correct);
      b.classList.toggle('incorrect',q.selected===i&&i!==question.correct);
      b.setAttribute('aria-pressed',String(q.selected===i));
    });
    const proceed=this.dialog.querySelector<HTMLButtonElement>('#radio-continue')!;proceed.disabled=q.selected===null;
    if(q.selected!==null){feedback.textContent=question.explanations[q.selected]+(q.selected===question.correct?'':` Choice ${String.fromCharCode(65+question.correct)} is the best answer.`);proceed.focus();}
  }
}
