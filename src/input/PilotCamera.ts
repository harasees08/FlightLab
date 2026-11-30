import * as THREE from 'three';
import { clamp, DEG } from '../sim/AircraftStore';
export class PilotCamera {
  camera = new THREE.PerspectiveCamera(64, innerWidth / innerHeight, .015, 25000);
  yaw=0; pitch=-.13; dragging=false; locked=false; didDrag=false; private pointerHeld=false; private travel=0;
  constructor(private canvas: HTMLCanvasElement, parent: THREE.Group) {
    // The eye never translates relative to the airframe.
    this.camera.position.set(-.22,1.19,-.06);this.camera.rotation.order='YXZ';parent.add(this.camera);
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    canvas.addEventListener('pointerdown',e=>{if(!this.locked&&(e.button===0||e.button===2)){this.pointerHeld=true;this.travel=0;this.didDrag=false;this.dragging=e.button===2;canvas.setPointerCapture(e.pointerId)}});
    canvas.addEventListener('pointerup',()=>{this.pointerHeld=false;this.dragging=false});
    canvas.addEventListener('pointercancel',()=>this.dragging=false);
    document.addEventListener('pointerlockchange',()=>{this.locked=document.pointerLockElement===canvas;document.body.classList.toggle('locked',this.locked)});
    document.addEventListener('pointerlockerror',()=>{document.dispatchEvent(new CustomEvent('flightlab-message',{detail:'Mouse lock unavailable here. Drag with either mouse button to look around.'}))});
    document.addEventListener('mousemove',e=>{if(this.pointerHeld){this.travel+=Math.abs(e.movementX)+Math.abs(e.movementY);if(this.travel>4){this.dragging=true;this.didDrag=true;}}if(this.locked||this.dragging){this.yaw=clamp(this.yaw-e.movementX*.0022,-115*DEG,115*DEG);this.pitch=clamp(this.pitch-e.movementY*.0022,-82*DEG,65*DEG)}});
    window.addEventListener('blur',()=>{this.pointerHeld=false;this.dragging=false;this.release()});this.update();
  }
  async lock(){try{await this.canvas.requestPointerLock()}catch{document.dispatchEvent(new CustomEvent('flightlab-message',{detail:'Drag with either mouse button to look; mouse lock is unavailable here.'}))}}
  release(){if(document.pointerLockElement)document.exitPointerLock()}
  private normalLens(){this.camera.fov=64;this.camera.updateProjectionMatrix()}
  recenter(){this.normalLens();this.yaw=0;this.pitch=-.13}
  look(view:'forward'|'panel'|'lap'|'left'|'right'){this.normalLens();this.yaw=view==='left'?1.25:view==='right'?-1.3:view==='lap'?-.05:0;this.pitch=view==='lap'?-1.30:view==='panel'?-.40:-.13;}
  // Explicit readability aid: same anchored eye, no translation, animation or flight pause.
  inspectChecklist(){this.yaw=.08;this.pitch=-1.07;this.camera.fov=44;this.camera.updateProjectionMatrix()}
  update(){this.camera.rotation.set(this.pitch,this.yaw,0,'YXZ')}
}
