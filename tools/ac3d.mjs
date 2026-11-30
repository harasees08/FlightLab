import fs from 'node:fs';
import * as THREE from 'three';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
export function parseAC(text){
 const lines=text.replace(/\r/g,'').split('\n');let cursor=1;const materials=[];
 const peek=()=>{while(cursor<lines.length&&!lines[cursor].trim())cursor++;return lines[cursor]?.trim()||''};
 const read=()=>{const line=peek();cursor++;return line};
 while(peek().startsWith('MATERIAL ')){const l=read(),parts=l.match(/"[^"]*"|\S+/g);const val=k=>parts.indexOf(k);const rgb=parts.slice(val('rgb')+1,val('rgb')+4).map(Number);materials.push({name:parts[1].slice(1,-1),rgb,trans:Number(parts[val('trans')+1]),shininess:Number(parts[val('shi')+1])})}
 function object(){
  const type=read().split(' ')[1],o={type,name:'',loc:[0,0,0],rot:[1,0,0,0,1,0,0,0,1],texture:null,crease:45,verts:[],surfaces:[],children:[]};
  while(cursor<lines.length){let l=read(),[key,...args]=l.split(/\s+/);
   if(key==='name')o.name=l.slice(6,-1);
   else if(key==='texture')o.texture=l.slice(9,-1);
   else if(key==='loc')o.loc=args.map(Number);
   else if(key==='rot')o.rot=args.map(Number);
   else if(key==='crease')o.crease=Number(args[0]);
   else if(key==='data'){let length=0;while(length<Number(args[0])&&cursor<lines.length){length+=lines[cursor++].length+1}}
   else if(key==='numvert')for(let n=Number(args[0]);n>0;n--)o.verts.push(read().split(/\s+/).map(Number));
   else if(key==='numsurf')for(let n=Number(args[0]);n>0;n--){const surface={flags:parseInt(read().split(' ')[1]),mat:0,refs:[]};l=read();if(l.startsWith('mat ')){surface.mat=Number(l.slice(4));l=read()}const count=Number(l.split(' ')[1]);for(let i=0;i<count;i++)surface.refs.push(read().split(/\s+/).map(Number));o.surfaces.push(surface)}
   else if(key==='kids'){for(let n=Number(args[0]);n>0;n--)o.children.push(object());break}
  }return o;
 }return {root:object(),materials};
}
export function acScene(parsed){
 const summaries=[];
 function build(o){const group=new THREE.Group();group.name=o.name;group.position.fromArray(o.loc);const r=o.rot;group.quaternion.setFromRotationMatrix(new THREE.Matrix4().set(r[0],r[1],r[2],0,r[3],r[4],r[5],0,r[6],r[7],r[8],0,0,0,0,1));
 const buckets=new Map();
 for(const face of o.surfaces){if(face.refs.length<3|| (face.flags&15)!==0)continue;const key=face.mat;const bucket=buckets.get(key)||{p:[],uv:[]};buckets.set(key,bucket);
 const vertices=face.refs.map(ref=>new THREE.Vector3(...o.verts[ref[0]]));const normal=new THREE.Vector3().crossVectors(vertices[1].clone().sub(vertices[0]),vertices[2].clone().sub(vertices[0]));const axis=Math.abs(normal.x)>Math.abs(normal.y)&&Math.abs(normal.x)>Math.abs(normal.z)?0:Math.abs(normal.y)>Math.abs(normal.z)?1:2;
 const shape=vertices.map(v=>axis===0?new THREE.Vector2(v.y,v.z):axis===1?new THREE.Vector2(v.x,v.z):new THREE.Vector2(v.x,v.y));
 const triangles=face.refs.length===3?[[0,1,2]]:THREE.ShapeUtils.triangulateShape(shape,[]);
 for(const triangle of triangles){const a=vertices[triangle[0]],b=vertices[triangle[1]],c=vertices[triangle[2]],tn=new THREE.Vector3().crossVectors(b.clone().sub(a),c.clone().sub(a));if(tn.dot(normal)<0)triangle.reverse();for(const j of triangle){bucket.p.push(...vertices[j].toArray());bucket.uv.push(face.refs[j][1],face.refs[j][2])}}
 }
 for(const [mat,b] of buckets){let geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));geo=toCreasedNormals(geo,o.crease*Math.PI/180);const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial());m.name=o.name; m.userData={acMaterial:mat,texture:o.texture};group.add(m);}
 for(const child of o.children)group.add(build(child));return group;
 }const root=build(parsed.root);root.updateMatrixWorld(true);root.traverse(o=>{if(o instanceof THREE.Mesh){const b=new THREE.Box3().setFromObject(o);summaries.push({name:o.name,texture:o.userData.texture,triangles:o.geometry.getAttribute('position').count/3,min:b.min.toArray(),max:b.max.toArray()})}});return {root,summaries};
}
if(process.argv[1]?.endsWith('ac3d.mjs')&&process.argv[2]){const parsed=parseAC(fs.readFileSync(process.argv[2],'utf8'));console.log(JSON.stringify(acScene(parsed).summaries,null,2))}

