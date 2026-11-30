import { AircraftStore } from '../sim/AircraftStore';
import { RADIO_QUESTION, RadioCheckpoint } from '../sim/RadioCheckpoint';
import { PilotCamera } from '../input/PilotCamera';

export class RadioQuiz {
  checkpoint:RadioCheckpoint;
  dialog:HTMLDialogElement;
  private lastPhase='';
  constructor(store:AircraftStore,private pilot:PilotCamera,private clear:()=>void){
    this.checkpoint=new RadioCheckpoint(store);
    this.dialog=document.createElement('dialog');this.dialog.className='radio-quiz';this.dialog.id='radio-quiz';
    this.dialog.setAttribute('aria-labelledby','radio-title');this.dialog.setAttribute('aria-describedby','radio-context');
    this.dialog.innerHTML=`<div class="radio-top"><span>PROCEDURE CHECKPOINT / 01</span><span>SIMULATION PAUSED</span></div><h2 id="radio-title">Make your traffic call.</h2><p id="radio-context">${RADIO_QUESTION.prompt}</p><div class="radio-answers">${RADIO_QUESTION.answers.map((a,i)=>`<button type="button" data-answer="${i}"><span>${String.fromCharCode(65+i)}</span><span>${a}</span></button>`).join('')}</div><div id="radio-feedback" role="status" aria-live="polite" hidden></div><div class="radio-bottom"><span>Fictional airport · phraseology practice</span><button type="button" id="radio-continue" disabled>Continue approach →</button></div>`;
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
    const q=this.checkpoint;
    if(q.phase===this.lastPhase)return;
    this.lastPhase=q.phase;
    if(!q.active){if(this.dialog.open)this.dialog.close();return;}
    if(!this.dialog.open){this.pilot.release();this.clear();this.dialog.showModal();}
    const feedback=this.dialog.querySelector<HTMLElement>('#radio-feedback')!;
    feedback.hidden=q.selected===null;
    this.dialog.querySelectorAll<HTMLButtonElement>('[data-answer]').forEach((b,i)=>{
      b.disabled=q.selected!==null;
      b.classList.toggle('correct',q.selected!==null&&i===RADIO_QUESTION.correct);
      b.classList.toggle('incorrect',q.selected===i&&i!==RADIO_QUESTION.correct);
      b.setAttribute('aria-pressed',String(q.selected===i));
    });
    const proceed=this.dialog.querySelector<HTMLButtonElement>('#radio-continue')!;proceed.disabled=q.selected===null;
    if(q.selected!==null){feedback.textContent=RADIO_QUESTION.explanations[q.selected]+(q.selected===RADIO_QUESTION.correct?'':' Choice C shows the best call.');proceed.focus();}
    this.dialog.dataset.phase=q.phase;
  }
}
