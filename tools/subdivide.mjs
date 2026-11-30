import * as THREE from 'three';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';

// Loop subdivision with per-face UVs: round the seat upholstery without welding texture seams.
export function softenUpholstery(input,levels=2){
 let geometry=input;
 for(let level=0;level<levels;level++){
  const p=geometry.getAttribute('position'),uv=geometry.getAttribute('uv'),vertices=[],ids=[],lookup=new Map();
  for(let i=0;i<p.count;i++){
   const v=new THREE.Vector3().fromBufferAttribute(p,i),key=v.toArray().map(n=>Math.round(n*1e6)).join('/');
   if(!lookup.has(key)){lookup.set(key,vertices.length);vertices.push(v)}ids.push(lookup.get(key));
  }
  const adjacent=vertices.map(()=>new Set()),edges=new Map();
  const key=(a,b)=>a<b?a+'/'+b:b+'/'+a;
  for(let i=0;i<ids.length;i+=3)for(let j=0;j<3;j++){
   const a=ids[i+j],b=ids[i+(j+1)%3],c=ids[i+(j+2)%3];adjacent[a].add(b);adjacent[b].add(a);
   const k=key(a,b),e=edges.get(k)||{a,b,opposite:[]};e.opposite.push(c);edges.set(k,e);
  }
  const boundary=vertices.map(()=>[]);
  for(const e of edges.values())if(e.opposite.length===1){boundary[e.a].push(e.b);boundary[e.b].push(e.a)}
  const moved=vertices.map((v,i)=>{
   if(boundary[i].length===2)return v.clone().multiplyScalar(.75).addScaledVector(vertices[boundary[i][0]],.125).addScaledVector(vertices[boundary[i][1]],.125);
   if(boundary[i].length)return v.clone();
   const n=adjacent[i].size,beta=n===3?3/16:3/(8*n),out=v.clone().multiplyScalar(1-n*beta);
   for(const j of adjacent[i])out.addScaledVector(vertices[j],beta);return out;
  });
  for(const e of edges.values()){
   e.point=vertices[e.a].clone().add(vertices[e.b]).multiplyScalar(e.opposite.length===2?3/8:.5);
   if(e.opposite.length===2)for(const i of e.opposite)e.point.addScaledVector(vertices[i],1/8);
  }
  const positions=[],coords=[];
  const emit=(v,t)=>{positions.push(...v.toArray());coords.push(...t.toArray())};
  for(let i=0;i<ids.length;i+=3){
   const a=moved[ids[i]],b=moved[ids[i+1]],c=moved[ids[i+2]],ab=edges.get(key(ids[i],ids[i+1])).point,bc=edges.get(key(ids[i+1],ids[i+2])).point,ca=edges.get(key(ids[i+2],ids[i])).point;
   const ta=new THREE.Vector2().fromBufferAttribute(uv,i),tb=new THREE.Vector2().fromBufferAttribute(uv,i+1),tc=new THREE.Vector2().fromBufferAttribute(uv,i+2),tab=ta.clone().lerp(tb,.5),tbc=tb.clone().lerp(tc,.5),tca=tc.clone().lerp(ta,.5);
   for(const tri of [[[a,ta],[ab,tab],[ca,tca]],[[b,tb],[bc,tbc],[ab,tab]],[[c,tc],[ca,tca],[bc,tbc]],[[ab,tab],[bc,tbc],[ca,tca]]])for(const [v,t] of tri)emit(v,t);
  }
  geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(coords,2));
 }
 return toCreasedNormals(geometry,Math.PI);
}
