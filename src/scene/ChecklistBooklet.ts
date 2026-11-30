import * as THREE from 'three';
import type {CheckId} from '../sim/AircraftStore';

export interface PrintedCheckRow {id:CheckId;x:number;y:number;width:number;height:number}
export const LAP_BOOKLET={width:.245,position:[-.24,.7305,-.307] as const};

// Canvas rows use a downward Y axis; Three.js page UVs use an upward V axis.
export function checklistRowAtUV(uv:THREE.Vector2,rows:PrintedCheckRow[]){
  return rows.find(r=>uv.x>=r.x&&uv.x<=r.x+r.width&&1-uv.y>=r.y&&1-uv.y<=r.y+r.height)?.id??null;
}

export function createBookletModel(texture:THREE.Texture,width:number,height:number){
  const root=new THREE.Group();root.name='Physical lap checklist';root.position.set(...LAP_BOOKLET.position);root.rotation.set(-Math.PI/2-.035,0,-.02);
  const paper=new THREE.MeshStandardMaterial({color:'#e5e1d5',roughness:.94});
  const backing=new THREE.MeshStandardMaterial({color:'#827d6e',roughness:.75});
  const addStack=(w:number,h:number,depth:number,z:number,mat:THREE.Material)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,depth),mat);mesh.position.z=z;mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh)};
  // Thin protective back, stacked sheets and individual edges give the page real thickness.
  addStack(width+.004,height+.005,.001,-.0035,backing);
  addStack(width,height,.006,0,paper);
  const edge=new THREE.MeshStandardMaterial({color:'#c7c1b3',roughness:.98});
  for(const z of [-.0017,0,.0017])addStack(width+.00035,height+.00035,.00018,z,edge);
  const page=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshStandardMaterial({map:texture,roughness:.86,metalness:0}));page.name='Printed checklist page';page.position.z=.0032;page.receiveShadow=true;root.add(page);
  // An ordinary clear protective leaf, with restrained reflections so it does not wash out print.
  const laminate=new THREE.Mesh(new THREE.PlaneGeometry(width+.002,height+.002),new THREE.MeshPhysicalMaterial({color:'#fffdf3',roughness:.38,clearcoat:.65,transparent:true,opacity:.025,depthWrite:false}));laminate.position.z=.00365;root.add(laminate);
  const loops=22,radius=.0065,spineX=-width/2+.003,span=height-.022;
  class Spiral extends THREE.Curve<THREE.Vector3>{constructor(){super()}getPoint(t:number,target=new THREE.Vector3()){
    const angle=t*loops*Math.PI*2;return target.set(spineX+Math.cos(angle)*radius,-span/2+t*span,.0005+Math.sin(angle)*radius);
  }}
  const binding=new THREE.Mesh(new THREE.TubeGeometry(new Spiral(),loops*14,.00065,5,false),new THREE.MeshStandardMaterial({color:'#413730',roughness:.43,metalness:.65}));binding.name='Continuous wire spiral';binding.castShadow=true;root.add(binding);
  const holes=new THREE.InstancedMesh(new THREE.CircleGeometry(.00135,10),new THREE.MeshStandardMaterial({color:'#5b574d',roughness:1}),loops);
  const pose=new THREE.Object3D();for(let i=0;i<loops;i++){pose.position.set(spineX+radius,-span/2+(i+.03)/loops*span,.0033);pose.updateMatrix();holes.setMatrixAt(i,pose.matrix)}holes.computeBoundingSphere();root.add(holes);
  return {root,page};
}

// The approved HTML sheet remains the single layout/content source. Its actual CSS boxes,
// fonts and text are painted into a high-resolution canvas only when visible marks change.
export class ChecklistBooklet {
  readonly root:THREE.Group;private page:THREE.Mesh;private canvas=document.createElement('canvas');
  private texture:THREE.CanvasTexture;private rows:PrintedCheckRow[]=[];private stateKey='';
  private ctx:CanvasRenderingContext2D;private hits:THREE.Intersection[]=[];
  private redraws=0;get paintCount(){return this.redraws}
  constructor(private sheet:HTMLElement,private confirm:(id:CheckId)=>void){
    sheet.classList.add('physical-source');sheet.hidden=false;sheet.setAttribute('aria-hidden','true');
    sheet.querySelectorAll('button').forEach(button=>button.tabIndex=-1);
    const bounds=sheet.getBoundingClientRect(),scale=3;
    this.canvas.width=Math.ceil(bounds.width*scale);this.canvas.height=Math.ceil(bounds.height*scale);
    this.ctx=this.canvas.getContext('2d')!;
    this.texture=new THREE.CanvasTexture(this.canvas);this.texture.colorSpace=THREE.SRGBColorSpace;this.texture.anisotropy=8;this.texture.minFilter=THREE.LinearMipmapLinearFilter;
    const model=createBookletModel(this.texture,LAP_BOOKLET.width,LAP_BOOKLET.width*bounds.height/bounds.width);this.root=model.root;this.page=model.page;
    this.update();
  }
  update(){
    const key=Array.from(this.sheet.querySelectorAll('[aria-pressed]')).map(e=>e.getAttribute('aria-pressed')).join('/')+'/'+this.sheet.querySelector('#flap-row')?.getAttribute('data-complete')+'/'+this.sheet.querySelector('#airspeed-row')?.getAttribute('data-complete')+'/'+this.sheet.querySelector('#verified-count')?.textContent;
    if(key===this.stateKey)return;this.stateKey=key;this.paint();
  }
  private paint(){
    const c=this.ctx,b=this.sheet.getBoundingClientRect(),scale=this.canvas.width/b.width;
    c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,b.width,b.height);
    const rect=(element:Element)=>{const r=element.getBoundingClientRect();return {x:r.x-b.x,y:r.y-b.y,width:r.width,height:r.height}};
    const background=(element:Element,border=false)=>{const r=rect(element),style=getComputedStyle(element);c.fillStyle=style.backgroundColor;c.fillRect(r.x,r.y,r.width,r.height);if(border){c.strokeStyle=style.borderTopColor;c.lineWidth=parseFloat(style.borderTopWidth)||1;c.strokeRect(r.x+.5,r.y+.5,r.width-1,r.height-1)}};
    background(this.sheet,true);
    this.sheet.querySelectorAll('.checklist-section,.highlighted').forEach(el=>background(el,el.classList.contains('checklist-section')));
    this.sheet.querySelectorAll('.dot-leader').forEach(el=>{const r=rect(el),style=getComputedStyle(el);c.fillStyle=style.borderBottomColor;for(let x=r.x+1;x<r.x+r.width;x+=4){c.beginPath();c.arc(x,r.y+r.height-1,.9,0,Math.PI*2);c.fill()}});
    const walker=document.createTreeWalker(this.sheet,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const node=walker.currentNode,text=node.textContent?.trim(),parent=node.parentElement;if(!text||!parent||parent.closest('.close'))continue;
      const range=document.createRange();range.selectNodeContents(node);const r=range.getBoundingClientRect(),style=getComputedStyle(parent);
      c.font=`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;c.fillStyle=style.color;c.textBaseline='alphabetic';
      const ascent=c.measureText(text).fontBoundingBoxAscent||parseFloat(style.fontSize)*.8;
      c.fillText(text,r.x-b.x,r.y-b.y+ascent);
    }
    this.rows=Array.from(this.sheet.querySelectorAll<HTMLElement>('[data-check]')).map(el=>{const r=rect(el);return {id:el.dataset.check as CheckId,x:r.x/b.width,y:r.y/b.height,width:r.width/b.width,height:r.height/b.height}});
    this.redraws++;
    this.texture.needsUpdate=true;
  }
  intersect(ray:THREE.Raycaster){
    if(!this.root.visible)return null;this.hits.length=0;const hit=ray.intersectObject(this.page,false,this.hits)[0];
    return hit?.uv?{distance:hit.distance,id:checklistRowAtUV(hit.uv,this.rows)}:null;
  }
  check(id:CheckId){this.confirm(id)}
}
