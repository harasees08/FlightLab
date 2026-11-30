import * as THREE from 'three';
import { Control, Cockpit } from '../scene/Cockpit';
import { PilotCamera } from './PilotCamera';
import type {ChecklistBooklet} from '../scene/ChecklistBooklet';
import type {CheckId} from '../sim/AircraftStore';
export class InteractionSystem {
  ray=new THREE.Raycaster();pointer=new THREE.Vector2(5,5);hover:Control|null=null;
  enabled=true; private lastTooltip='';
  private pageHit=false;private pageRow:CheckId|null=null;
  constructor(canvas:HTMLCanvasElement,private pilot:PilotCamera,private cockpit:Cockpit,private tooltip:HTMLElement,private booklet?:ChecklistBooklet){
    canvas.addEventListener('pointermove',e=>{const rect=canvas.getBoundingClientRect();this.pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1)});
    canvas.addEventListener('pointerleave',()=>this.pointer.set(5,5));
    canvas.addEventListener('click',e=>{if(pilot.didDrag){pilot.didDrag=false;return}if(!this.enabled||e.button!==0)return;this.update();if(this.pageHit){if(this.pageRow)this.booklet?.check(this.pageRow)}else if(this.hover)this.hover.action();else if(!pilot.locked)void pilot.lock()});
    canvas.addEventListener('wheel',e=>{if(this.enabled&&this.hover?.adjust){e.preventDefault();this.hover.adjust(-Math.sign(e.deltaY))}},{passive:false});
  }
  update(){
    this.pilot.camera.updateMatrixWorld(true);this.cockpit.root.updateMatrixWorld(true);
    this.ray.setFromCamera(this.pilot.locked?new THREE.Vector2(0,0):this.pointer,this.pilot.camera);
    const hit=this.enabled&&!this.pilot.dragging?this.ray.intersectObjects(this.cockpit.controls.map(x=>x.target),false)[0]:null;
    const page=this.enabled&&!this.pilot.dragging?this.booklet?.intersect(this.ray):null;
    this.pageHit=!!page&&(!hit||page.distance<hit.distance);this.pageRow=this.pageHit?page!.id:null;
    const target=this.pageHit?undefined:hit?.object.userData.control as Control|undefined;
    this.hover=target??null;
    for(const control of this.cockpit.controls)control.highlight.visible=control===this.hover;
    this.tooltip.hidden=!this.hover;
    if(this.hover&&this.lastTooltip!==this.hover.name()){this.lastTooltip=this.hover.name();this.tooltip.replaceChildren();const b=document.createElement('b');b.textContent=this.lastTooltip;const span=document.createElement('span');span.textContent=this.hover.hint;this.tooltip.append(b,span);}
    document.body.classList.toggle('targeted',!!this.hover||!!this.pageRow);
  }
}
