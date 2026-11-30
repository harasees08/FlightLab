import * as THREE from 'three';
import { batchStatic } from './StaticBatch';
import { box, beam, material, canvasTexture, label } from './geometry';

// Scenery only. The runway surface and all contact geometry remain in WorldScene.
export function addLandscape(ground: THREE.Group) {
  let seed=160172;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  const dummy=new THREE.Object3D();
  const texture=canvasTexture(256,256,c=>{
    c.fillStyle='#a0a288';c.fillRect(0,0,256,256);
    for(let i=0;i<18000;i++){c.fillStyle=i%2?'#484e2e18':'#e8dc9c16';c.fillRect(random()*256,random()*256,1,2+random()*5)}
    for(let i=0;i<256;i+=12){c.fillStyle='#4651320b';c.fillRect(i,0,2,256)}
  }).texture;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(20,20);
  const fieldMaterial=new THREE.MeshStandardMaterial({map:texture,roughness:1});
  const fields=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),fieldMaterial,190);
  const colors=['#899465','#627c55','#869367','#a69b6c','#6a8058','#9d9a68'];let n=0;
  for(let i=0;i<220&&n<190;i++){
    const x=(random()-.5)*14500,z=(random()-.5)*18000;
    if(Math.abs(x)<280&&z>-1700&&z<4500)continue;
    dummy.position.set(x,.04,z);dummy.rotation.set(0,Math.round(random()*3)*.10,0);dummy.scale.set(250+random()*600,.1,300+random()*800);dummy.updateMatrix();fields.setMatrixAt(n,dummy.matrix);fields.setColorAt(n++,new THREE.Color(colors[Math.floor(random()*colors.length)]));
  }fields.count=n;fields.computeBoundingSphere();ground.add(fields);
  const foliage=new THREE.TextureLoader().load('/assets/v16/broadleaf-cluster.png');foliage.colorSpace=THREE.SRGBColorSpace;foliage.anisotropy=4;
  // Separate UV regions preserve the original alpha asset without repeated four-tree rows.
  const treeMaterial=new THREE.MeshBasicMaterial({map:foliage,alphaTest:.42,color:'#bac8aa',fog:true});
  // Upright camera-facing cards halve alpha overdraw versus crossed sheets and stay vertical in banked views.
  treeMaterial.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
    vec3 right=normalize(vec3(viewMatrix[0][0],0.0,viewMatrix[2][0]));
    vec4 center=modelMatrix*instanceMatrix*vec4(0.0,0.0,0.0,1.0);
    vec3 billboard=center.xyz+right*position.x*length(instanceMatrix[0].xyz)+vec3(0.0,position.y*length(instanceMatrix[1].xyz),0.0);
    vec4 mvPosition=viewMatrix*vec4(billboard,1.0);
    gl_Position=projectionMatrix*mvPosition;
  `)};treeMaterial.customProgramCacheKey=()=>'upright-tree-card-v17';
  const regions=[[.004,.294],[.298,.541],[.545,.789],[.794,.996]];
  for(let species=0;species<4;species++){
    const [left,right]=regions[species];
    const treeGeometry=new THREE.PlaneGeometry((right-left)*3,1);treeGeometry.translate(0,.42,0);
    const uv=treeGeometry.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setX(i,left+uv.getX(i)*(right-left));
    const trees=new THREE.InstancedMesh(treeGeometry,treeMaterial,2200);let count=0;seed=17216+species*891;
    for(let i=0;i<3000&&count<2200;i++){
      const a=i*.61803398875*Math.PI*2;
      let x:number,z:number;
      if(i%10===0){x=(random()-.5)*10000;z=(random()-.5)*12000;}
      else if(i%5===0){
        const side=i%2?1:-1;x=side*(170+random()*55);z=-1800+random()*6200;
      }else{
        const grove=i%64,side=grove%2?1:-1,col=Math.floor(grove/2)%4,row=Math.floor(grove/8);
        x=side*(300+col*400)+Math.cos(a)*Math.sqrt(random())*(140+col*25);
        z=-1900+row*850+Math.sin(a)*Math.sqrt(random())*330;
      }
      if(Math.abs(x)<145&&z>-2000&&z<5000)continue;
      if(x>70&&x<355&&z>-1250&&z<-300)continue;
      const h=12+random()*17;
      dummy.position.set(x,0,z);dummy.rotation.set(0,random()*Math.PI,0);dummy.scale.set(h*(.80+random()*.35),h,h);dummy.updateMatrix();trees.setMatrixAt(count++,dummy.matrix);
    }trees.count=count;trees.computeBoundingSphere();ground.add(trees);
  }
  // Irregular dark forest floor and fallow patches tie dense trees into the terrain.
  const patchGeometry=new THREE.CircleGeometry(1,32),positions=patchGeometry.getAttribute('position');
  for(let i=1;i<positions.count;i++){const x=positions.getX(i),y=positions.getY(i),a=Math.atan2(y,x),r=.88+Math.sin(a*5)*.09+Math.cos(a*9)*.06;positions.setXY(i,x*r,y*r)}
  const patches=new THREE.InstancedMesh(patchGeometry,new THREE.MeshBasicMaterial({color:'#42512d'}),64);
  for(let i=0;i<64;i++){
    const side=i%2?1:-1,col=Math.floor(i/2)%4,row=Math.floor(i/8);
    dummy.position.set(side*(300+col*400),.115,-1900+row*850);dummy.rotation.set(-Math.PI/2,0,random()*.6);dummy.scale.set(140+col*25,330,1);dummy.updateMatrix();patches.setMatrixAt(i,dummy.matrix);
  }patches.computeBoundingSphere();ground.add(patches);
  // Smooth overlapping ridge ribbons replace isolated conical hills.
  for(let layer=0;layer<3;layer++){
    const vertices:number[]=[],indices:number[]=[],radius=9000+layer*3500;
    for(let i=0;i<=160;i++){
      const a=i/160*Math.PI*2,height=300+layer*80+Math.sin(a*5+layer)*130+Math.sin(a*11)*70+Math.cos(a*3)*160;
      vertices.push(Math.sin(a)*radius,-15,Math.cos(a)*radius,Math.sin(a)*radius,height,Math.cos(a)*radius);
      if(i<160){const b=i*2;indices.push(b,b+1,b+2,b+1,b+3,b+2)}
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();
    ground.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:['#708c7d','#8ca399','#a7b9b0'][layer],roughness:1,side:THREE.DoubleSide})));
  }
  // Shared geometry keeps airport detail inexpensive.
  const steel=material('#8b9992',.8,.2), roof=material('#63746f'), light=material('#d2c8af'), asphalt=material('#656e67');
  const ribs=new THREE.InstancedMesh(new THREE.BoxGeometry(.13,8.5,.16),steel,150);let ribCount=0;
  for(let i=0;i<5;i++){
    const x=180+(i%2)*65,z=-560-Math.floor(i/2)*80;
    for(let k=-21;k<=21;k+=1.5){dummy.position.set(x+k,4.3,z+16.38);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();ribs.setMatrixAt(ribCount++,dummy.matrix)}
    label(ground,`FLIGHTLAB  /  HANGAR 0${i+1}`,[x,8,z+16.5],17,1.1,'#e3dbc0','#3d4c49');
    box(ground,[.8,1.3,.4],[x+19,1.5,z+16.5],roof);
    for(const side of [-1,1])box(ground,[1.2,8.6,.7],[x+side*21.8,4.4,z+16.3],light);
  }ribs.count=ribCount;ground.add(ribs);
  box(ground,[34,4.5,15],[180,2.25,-425],light);box(ground,[36,.5,17],[180,4.6,-425],roof);
  for(let i=0;i<7;i++)box(ground,[3.3,2,.08],[167+i*4.2,2.8,-417.4],material('#465d5d',.35,.25));
  label(ground,'FLIGHTLAB  ·  AERO CLUB',[180,3.9,-417.3],25,.65);
  box(ground,[60,.08,60],[180,.12,-370],asphalt);
  // Boundary rail and service road stay clear of the runway and approach.
  box(ground,[5,.06,1900],[330,.1,-500],material('#b0ab93'));
  const fence=new THREE.InstancedMesh(new THREE.CylinderGeometry(.07,.07,2,6),steel,120);
  for(let i=0;i<120;i++){dummy.position.set(310,1,-1400+i*16);dummy.rotation.set(0,0,0);dummy.updateMatrix();fence.setMatrixAt(i,dummy.matrix)}ground.add(fence);
  for(const y of [.7,1.5])beam(ground,[310,y,-1400],[310,y,504],.025,steel);
  // Taxiway centerline and parking guides are separate from the untouched runway mesh.
  const yellow=material('#d4bd74');for(let z=-1100;z<-100;z+=24)box(ground,[.15,.015,14],[85,.265,z],yellow);
  for(let i=0;i<5;i++){const x=115+i*20;box(ground,[.12,.015,28],[x,.265,-610],yellow);box(ground,[8,.015,.12],[x,.265,-596],yellow)}
  batchStatic(ground);
  const groundTexture=texture.clone();groundTexture.repeat.set(1200,1200);
  return new THREE.MeshStandardMaterial({map:groundTexture,color:'#697b51',roughness:1});
}
