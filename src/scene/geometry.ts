import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export function roundedBox(parent: THREE.Object3D, size: number[], pos: number[], mat: THREE.Material, radius=.02) {
  const mesh=new THREE.Mesh(new RoundedBoxGeometry(size[0],size[1],size[2],Math.max(...size)<.065?1:2,radius),mat);
  mesh.position.set(...pos as [number,number,number]);parent.add(mesh);return mesh;
}
export const material = (color: string | number, roughness = .75, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
export function box(parent: THREE.Object3D, size: number[], pos: number[], mat: THREE.Material) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(...size as [number, number, number]), mat);
  m.position.set(...pos as [number, number, number]); parent.add(m); return m;
}
export function cylinder(parent: THREE.Object3D, radius: number, depth: number, pos: number[], mat: THREE.Material, radiusTop = radius) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radius, depth, 32), mat);
  m.rotation.x = Math.PI / 2; m.position.set(...pos as [number, number, number]); parent.add(m); return m;
}
export function beam(parent: THREE.Object3D, a: number[], b: number[], radius: number, mat: THREE.Material) {
  const va = new THREE.Vector3(...a as [number, number, number]), vb = new THREE.Vector3(...b as [number, number, number]);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, va.distanceTo(vb), 12), mat);
  m.position.copy(va).add(vb).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize()); parent.add(m); return m;
}
export function canvasTexture(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d')!; draw(ctx);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  return { canvas, ctx, texture };
}

interface LabelAtlas{canvas:HTMLCanvasElement;ctx:CanvasRenderingContext2D;texture:THREE.CanvasTexture;material:THREE.MeshBasicMaterial;x:number;y:number;rowHeight:number}
let labelAtlas:LabelAtlas|undefined;
function newLabelAtlas():LabelAtlas{
  const {canvas,ctx,texture}=canvasTexture(2048,2048,()=>{});
  texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;
  return {canvas,ctx,texture,material:new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}),x:2,y:2,rowHeight:68};
}
export function label(parent: THREE.Object3D, text: string, pos: number[], width: number, height = .023, color = '#e8e2cc', background = '#252728') {
  const pixels=Math.min(2040,Math.max(128,Math.round(64*width/height)));
  let atlas=labelAtlas||(labelAtlas=newLabelAtlas());
  if(atlas.x+pixels+2>2048){atlas.x=2;atlas.y+=atlas.rowHeight}
  if(atlas.y+66>2048){atlas=labelAtlas=newLabelAtlas()}
  const {ctx:c,texture}=atlas,x=atlas.x,y=atlas.y;
  if(background!=='transparent'){c.fillStyle=background;c.fillRect(x,y,pixels,64)}
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
  let fontSize=43;c.font='600 '+fontSize+'px Arial';
  if(c.measureText(text).width>pixels-12){fontSize*=(pixels-12)/c.measureText(text).width;c.font='600 '+fontSize+'px Arial'}
  c.fillText(text,x+pixels/2,y+34);texture.needsUpdate=true;atlas.x+=pixels+4;
  const geometry=new THREE.PlaneGeometry(width,height),uv=geometry.getAttribute('uv');
  for(let i=0;i<uv.count;i++){uv.setXY(i,(x+uv.getX(i)*pixels)/2048,1-(y+(1-uv.getY(i))*64)/2048)}
  const mesh=new THREE.Mesh(geometry,atlas.material);mesh.position.set(...pos as [number,number,number]);parent.add(mesh);return mesh;
}
