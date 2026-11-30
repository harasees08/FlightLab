import { AircraftStore, clamp } from '../sim/AircraftStore';
export class FlightInput {
  keys=new Set<string>();
  constructor(private store:AircraftStore, private reset:()=>void, private pause:()=>void, private checklist:()=>void, private center:()=>void) {
    window.addEventListener('keydown',e=>{
      if((e.target as HTMLElement).matches('input,textarea,select')||e.ctrlKey||e.metaKey||e.altKey)return;
      const key=e.key.toLowerCase();
      if(['w','s','a','d','q','e','+','=','-','_','[',']','r','p','c',' ','i','k'].includes(key))e.preventDefault();
      this.keys.add(key);if(e.repeat)return;
      if(key==='r')reset();if(key==='p')pause();if(key==='c')checklist();if(key===' ')center();
      if(key===']')store.flaps(10);if(key==='[')store.flaps(-10);
    });
    window.addEventListener('keyup',e=>this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur',()=>this.clear());
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.clear()});
  }
  clear(){this.keys.clear();const s=this.store.state;s.elevator=0;s.aileron=0;s.rudder=0;}
  update(dt:number){
    const s=this.store.state,k=this.keys;
    const follow=(value:number,target:number)=>value+(target-value)*Math.min(1,dt*5);
    s.elevator=follow(s.elevator,Number(k.has('s'))-Number(k.has('w')));
    s.aileron=follow(s.aileron,Number(k.has('d'))-Number(k.has('a')));
    s.rudder=follow(s.rudder,Number(k.has('e'))-Number(k.has('q')));
    if(!s.paused&&!s.finished){
      this.store.throttle((Number(k.has('+')||k.has('='))-Number(k.has('-')||k.has('_')))*dt*.25);
      s.trim=clamp(s.trim+(Number(k.has('i'))-Number(k.has('k')))*dt*.025,-.2,.2);
    }
  }
}
