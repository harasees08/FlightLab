import * as THREE from 'three';
import { beam, box, cylinder, roundedBox, material, label, canvasTexture } from './geometry';

let sharedUpholstery: THREE.MeshStandardMaterial | undefined;
export function upholstery() {
  if(sharedUpholstery)return sharedUpholstery;
  const map=new THREE.TextureLoader().load('/assets/v16/aviation-leather.png');map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(2,2);map.anisotropy=4;
  return sharedUpholstery=new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:.00065,roughness:.86,color:'#c6b9a7'});
}

export function sculptYoke(yoke: THREE.Group, grip: THREE.Material, metal: THREE.Material) {
  const rubber=material('#222825',.86);
  const points=[[-.133,.067,.066],[-.142,.035,.067],[-.127,-.028,.061],[-.075,-.029,.053],[0,-.006,.05],[.075,-.029,.053],[.127,-.028,.061],[.142,.035,.067],[.133,.067,.066]];
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p as [number,number,number])));
  yoke.add(new THREE.Mesh(new THREE.TubeGeometry(curve,64,.0135,10,false),rubber));
  for(const side of [-1,1]){
    const profile=[[.008,-.048],[.014,-.045],[.019,-.03],[.018,0],[.015,.032],[.017,.041],[.012,.047]];
    const handle=new THREE.Mesh(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p as [number,number])),24),grip);
    handle.position.set(side*.133,.024,.068);handle.rotation.z=-side*.13;yoke.add(handle);
    for(let i=0;i<4;i++){const seam=new THREE.Mesh(new THREE.TorusGeometry(.017,.00065,4,20),rubber);seam.rotation.x=Math.PI/2;seam.position.set(side*.133,.006+i*.013,.068);yoke.add(seam)}
    cylinder(yoke,.005,.003,[side*.133,.065,.082],side===-1?material('#77443b'):rubber);
  }
  roundedBox(yoke,[.078,.044,.034],[0,.005,.061],rubber,.013);
  cylinder(yoke,.008,.003,[0,-.024,.07],metal);
}

export function addCockpitDetail(root: THREE.Group) {
  const nickel=material('#a8aaa0',.32,.78), graphite=material('#27302e',.84), ivory=material('#858c7e',.88), stitch=material('#97836d'), brown=upholstery();
  // Sculpted kick panels and rolled door trim give the shell real depth.
  for(const side of [-1,1]){
    const x=side*.572;
    roundedBox(root,[.037,.19,.97],[x,.39,.03],brown,.016);
    beam(root,[x-side*.011,.735,-.48],[x-side*.011,.735,.55],.009,brown);
    beam(root,[x-side*.012,.548,-.48],[x-side*.012,.548,.55],.002,stitch);
    // Door pull, release escutcheon, hinge pins and retaining straps.
    for(const z of [.06,.25])cylinder(root,.012,.006,[x-side*.018,.782,z],nickel);
    beam(root,[x-side*.05,.782,.06],[x-side*.05,.782,.25],.011,graphite);
    for(const z of [-.49,.49])beam(root,[x,.3,z],[x,.47,z],.006,nickel);
    const windowSeal=side*.59;
    beam(root,[windowSeal,.902,-.53],[side*.485,1.468,-.77],.010,graphite);
    beam(root,[windowSeal,.905,.53],[side*.515,1.478,.58],.012,graphite);
    // Folded sun visor and its pivot; stays above the forward sightline.
    roundedBox(root,[.33,.014,.18],[side*.25,1.463,-.61],material('#827d62',.9),.023);
    beam(root,[side*.09,1.466,-.71],[side*.40,1.466,-.71],.005,nickel);
    const latch=roundedBox(root,[.012,.04,.07],[x-side*.025,1.03,.39],nickel,.004);latch.rotation.x=.1;
    // Seat side-shell, sculpted front roll and separately upholstered headrest.
    const sx=side===-1?-.27:.31;
    roundedBox(root,[.40,.09,.44],[sx,.315,.32],graphite,.027);
    roundedBox(root,[.36,.074,.08],[sx,.415,.10],brown,.029);
    roundedBox(root,[.29,.14,.085],[sx,.98,.60],brown,.026);
    for(const dx of [-.085,.085])beam(root,[sx+dx,.86,.56],[sx+dx,.95,.59],.006,nickel);
    for(let i=0;i<4;i++){
      const px=sx-.10+i*.067;
      beam(root,[px,.52,.468],[px,.84,.508],.0008,stitch);
      beam(root,[px+.004,.52,.468],[px+.004,.84,.508],.0006,stitch);
    }
    // Bracketed pedals with ribbed rubber pads.
    for(const dx of [-.09,.09])for(let i=0;i<4;i++)beam(root,[sx+dx-.043,.215+i*.011,-.578],[sx+dx+.043,.215+i*.011,-.578],.0017,nickel);
  }
  // Tightly woven carpet, separate from the leather and painted metal.
  const carpet=canvasTexture(128,128,c=>{c.fillStyle='#343833';c.fillRect(0,0,128,128);let v=321;for(let i=0;i<7000;i++){v=(v*1664525+1013904223)>>>0;c.fillStyle=i%2?'#c0af8a16':'#070c0a38';c.fillRect(v%128,(v>>>16)%128,1,2)}}).texture;
  carpet.wrapS=carpet.wrapT=THREE.RepeatWrapping;carpet.repeat.set(7,12);
  box(root,[1.10,.007,1.27],[0,.154,.12],new THREE.MeshStandardMaterial({map:carpet,roughness:1,bumpMap:carpet,bumpScale:.0005}));
  for(const x of [-.27,.31]){roundedBox(root,[.27,.009,.31],[x,.162,-.32],graphite,.018);for(let i=0;i<7;i++)beam(root,[x-.11,.168,-.46+i*.038],[x+.11,.168,-.46+i*.038],.0018,material('#53594e'))}
  // Lower panel return, panel joins and radio rack cooling slots.
  roundedBox(root,[1.06,.027,.12],[0,.477,-.666],ivory,.009);
  for(const x of [-.571,.574])beam(root,[x,.51,-.625],[x,.866,-.625],.0022,graphite);
  const vents=new THREE.InstancedMesh(new THREE.BoxGeometry(.012,.002,.001),graphite,24),dummy=new THREE.Object3D();
  for(let i=0;i<24;i++){dummy.position.set(.40+(i%8)*.014,.624-Math.floor(i/8)*.008,-.623);dummy.updateMatrix();vents.setMatrixAt(i,dummy.matrix)}root.add(vents);
  // Panel screws are batched, with separate slots catching the daylight.
  const screws=new THREE.InstancedMesh(new THREE.CylinderGeometry(.0027,.0027,.0025,12),nickel,60);
  const slots=new THREE.InstancedMesh(new THREE.BoxGeometry(.0036,.00065,.0006),graphite,60);let count=0;
  for(const x of [-.477,-.024,.226,.555])for(const y of [.51,.668,.982]){
    dummy.position.set(x,y,-.617);dummy.rotation.set(Math.PI/2,0,0);dummy.updateMatrix();screws.setMatrixAt(count,dummy.matrix);
    dummy.position.z=-.6155;dummy.rotation.set(0,0,.35);dummy.updateMatrix();slots.setMatrixAt(count++,dummy.matrix);
  }screws.count=slots.count=count;root.add(screws,slots);
  const names=['BEACON','NAV','STROBE','LAND','TAXI','PITOT','AVIONICS','CABIN'];
  names.forEach((name,i)=>label(root,name,[-.476+i*.052,.553,-.599],.043,.0065,'#d8d2bc','transparent'));
  label(root,'CIRCUIT BREAKERS',[-.28,.515,-.609],.20,.008,'#625f51','transparent');
  label(root,'PULL FOR HEAT',[-.025,.522,-.601],.078,.007,'#5b5c51','transparent');
  label(root,'PUSH FULL RICH',[.179,.522,-.601],.080,.007,'#5b5c51','transparent');
  // More tangible engine-control ferrules and knurled vernier collar.
  for(const x of [-.025,.077,.179]){const ring=new THREE.Mesh(new THREE.TorusGeometry(.018,.003,8,32),nickel);ring.position.set(x,.565,-.601);root.add(ring)}
  // Paper checklist stored in the copilot door pocket, never replaces the interactive checklist.
  const paper=label(root,'LANDING  /  CHECKLIST',[.548,.50,.24],.20,.14,'#37413b','#d4cab1');paper.rotation.y=-Math.PI/2;
  // Shallow glass tint with no transmission pass; transparent openings remain usable.
  const glassGeo=new THREE.BufferGeometry();glassGeo.setAttribute('position',new THREE.Float32BufferAttribute([-.48,1.48,-.792,.48,1.48,-.792,-.54,1.055,-.66,.48,1.48,-.792,.54,1.055,-.66,-.54,1.055,-.66],3));glassGeo.computeVertexNormals();
  root.add(new THREE.Mesh(glassGeo,new THREE.MeshPhysicalMaterial({color:'#aec6bd',transparent:true,opacity:.025,roughness:.18,metalness:0,depthWrite:false,side:THREE.DoubleSide,envMapIntensity:.2})));
  // A small local daylight shadow volume follows the cabin; no enormous world shadow map.
  const daylight=new THREE.DirectionalLight('#fff3df',2.3);daylight.position.set(-2.5,3.5,-1.8);daylight.target.position.set(0,.55,-.3);root.add(daylight,daylight.target);
  daylight.castShadow=true;daylight.shadow.mapSize.set(1024,1024);
  Object.assign(daylight.shadow.camera,{left:-1.8,right:1.8,top:1.8,bottom:-1.8,near:.1,far:8});
  daylight.shadow.bias=-.00015;daylight.shadow.normalBias=.0015;daylight.shadow.camera.updateProjectionMatrix();
  root.traverse(object=>{
    if(!(object instanceof THREE.Mesh))return;
    const materials=Array.isArray(object.material)?object.material:[object.material];
    if(!materials.some(m=>m instanceof THREE.MeshStandardMaterial&&!m.transparent&&m.visible))return;
    object.receiveShadow=true;object.geometry.computeBoundingBox();const size=object.geometry.boundingBox!.getSize(new THREE.Vector3());
    // The top/wing would shadow the entire cabin under the approximate local sun; exclude shell roof.
    object.castShadow=Math.max(size.x,size.y,size.z)>.065&&Math.min(size.x,size.y,size.z)>.003&&object.position.y<1.4;
  });
}
