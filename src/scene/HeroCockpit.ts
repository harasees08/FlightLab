import * as THREE from 'three';
import { box, beam, cylinder, roundedBox, material, label, canvasTexture } from './geometry';

// Reference-guided, code-native modeling. Decorative avionics remain explicitly display-only.
export function addHeroCockpit(root:THREE.Group,yokes:THREE.Group[],knobs:Record<string,THREE.Group>){
  const black=material('#111916',.82), charcoal=material('#323b35',.72), metal=material('#a3aaa3',.32,.78), paint=material('#62695f',.83), paper=material('#d4cfb8',.96), red=material('#9d4234',.75);
  const wear=canvasTexture(128,128,c=>{c.fillStyle='#a8aaa2';c.fillRect(0,0,128,128);let n=172;for(let i=0;i<9000;i++){n=(n*1664525+1013904223)>>>0;c.fillStyle=i%3?'#ffffff0c':'#14191416';c.fillRect(n%128,(n>>>16)%128,1,1)}}).texture;
  wear.wrapS=wear.wrapT=THREE.RepeatWrapping;wear.repeat.set(3,3);
  const molded=new THREE.MeshStandardMaterial({map:wear,color:'#252a25',roughness:.65,bumpMap:wear,bumpScale:.00025});
  const torus=(parent:THREE.Object3D,radius:number,tube:number,pos:number[],mat:THREE.Material)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(radius,tube,6,32),mat);m.position.set(...pos as [number,number,number]);parent.add(m);return m};
  // Avionics rack: separate mounting ears, edge rails, face screws, stacked shafts and pushbuttons.
  for(let i=0;i<4;i++){
    const y=.947-i*.072;
    for(const side of [-1,1]){
      const x=.096+side*.106;
      roundedBox(root,[.013,.060,.023],[x,y,-.618],charcoal,.002);
      for(const dy of [-.024,.024]){cylinder(root,.0025,.003,[x,y+dy,-.603],metal);box(root,[.003,.0006,.001],[x,y+dy,-.6008],black)}
      torus(root,.0097,.0012,[.096+side*.087,y-.018,-.592],metal);
      for(let k=0;k<12;k++){const a=k*Math.PI/6;cylinder(root,.0008,.009,[.096+side*.087+Math.cos(a)*.0075,y-.018+Math.sin(a)*.0075,-.592],black)}
    }
    for(const yy of [-.028,.028])box(root,[.19,.002,.003],[.096,y+yy,-.607],metal);
    for(let b=0;b<7;b++){
      const x=.038+b*.019;roundedBox(root,[.013,.0065,.004],[x,y-.018,-.607],black,.001);
      label(root,[['VOL','SQL','MON','COM','SWAP','MEM','TST'],['VOL','ID','NAV','OBS','SWAP','MEM','TST'],['ANT','ADF','BFO','FRQ','FLT','SET','ENT'],['OFF','SBY','ON','ALT','IDENT','VFR','ENT']][i][b],[x,y-.018,-.6045],.011,.003,'#d5d6c2','transparent');
    }
    label(root,['VHF COMMUNICATIONS','VHF NAVIGATION','AUTOMATIC DIRECTION FINDER','MODE A / C TRANSPONDER'][i],[.096,y+.026,-.603],.17,.0035,'#bdc4af','transparent');
  }
  // Auxiliary avionics face on the former glove compartment: modeled keys/LCD, no invented functionality.
  roundedBox(root,[.195,.210,.030],[.456,.797,-.628],black,.009);
  roundedBox(root,[.182,.195,.012],[.456,.797,-.606],paint,.005);
  roundedBox(root,[.151,.059,.006],[.456,.855,-.596],black,.003);
  label(root,'AUX  /  DISPLAY ONLY',[.456,.856,-.592],.137,.026,'#a7b595','#202d25');
  for(let row=0;row<4;row++)for(let col=0;col<5;col++){
    const x=.394+col*.031,y=.802-row*.024;
    roundedBox(root,[.022,.014,.006],[x,y,-.593],charcoal,.002);
    label(root,['1','2','3','4','5','6','7','8','9','0','CLR','ENT','FPL','DIR','OBS','MSG','NRST','AUX','RNG','MENU'][row*5+col],[x,y,-.5895],.019,.008,'#d2d8c6','transparent');
  }
  for(const x of [.375,.536])for(const y of [.704,.889]){cylinder(root,.0035,.004,[x,y,-.592],metal);box(root,[.004,.0008,.001],[x,y,-.589],black)}
  // Blank instrument bay has a removable plate, vented surround and identifying hardware.
  for(const dx of [-1,1])for(const dy of [-1,1])cylinder(root,.003,.004,[.29+dx*.049,.91+dy*.049,-.624],metal);

  const info=roundedBox(root,[.127,.118,.009],[.284,.753,-.625],black,.004);
  label(root,'FLIGHTLAB  /  N172FL',[.284,.798,-.619],.114,.008);
  label(root,'APPROACH STUDY',[.284,.778,-.619],.113,.007);
  label(root,'RWY 36  •  CALM',[.284,.759,-.619],.111,.008,'#d5c494','#28322a');
  label(root,'CHECK CONFIGURATION',[.284,.737,-.619],.115,.006);
  label(root,'TRAINING PROTOTYPE',[.284,.718,-.619],.115,.006,'#c6cbb6','transparent');
  info.receiveShadow=true;
  // Genuine depth at gauge mounting flanges; adjustment knobs do not replace the live faces.
  for(const [x,y] of [[-.405,.913],[-.25,.913],[-.095,.913],[-.405,.755],[-.25,.755],[-.095,.755]]){
    const adjustX=x+.045,adjustY=y-.053;
    cylinder(root,.0065,.010,[adjustX,adjustY,-.619],black);
    cylinder(root,.0045,.008,[adjustX,adjustY,-.611],molded);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;cylinder(root,.0007,.006,[adjustX+Math.cos(a)*.0043,adjustY+Math.sin(a)*.0043,-.606],metal)}
  }
  label(root,'LOW VOLTAGE',[-.433,.825,-.616],.076,.005,'#c8cbb8','transparent');
  label(root,'VACUUM',[-.092,.825,-.616],.052,.005,'#c8cbb8','transparent');
  for(const x of [-.468,-.125])cylinder(root,.003,.002,[x,.825,-.612],red);
  // Squared, tapered cast yoke bodies, inset badges and mechanical shaft boots.
  yokes.forEach((yoke,index)=>{
    const outline=new THREE.Shape();outline.moveTo(-.055,-.031);outline.lineTo(.055,-.031);outline.lineTo(.065,.026);outline.quadraticCurveTo(.065,.038,.048,.040);outline.lineTo(-.048,.040);outline.quadraticCurveTo(-.065,.038,-.065,.026);outline.closePath();
    const body=new THREE.Mesh(new THREE.ExtrudeGeometry(outline,{depth:.058,bevelEnabled:true,bevelSegments:3,bevelSize:.005,bevelThickness:.005,steps:1}),molded);body.position.z=.037;yoke.add(body);
    roundedBox(yoke,[.089,.029,.003],[0,.003,.103],charcoal,.002);
    label(yoke,'CESSNA',[0,.007,.105],.066,.010,'#b9bdaa','transparent');
    label(yoke,'SKYHAWK',[0,-.008,.105],.052,.004,'#909b8a','transparent');
    for(const x of [-.045,.045])cylinder(yoke,.002,.002,[x,-.021,.102],metal);
    const px=index===0?-.27:.31;
    torus(root,.025,.006,[px,.651,-.627],black);
    for(let i=0;i<4;i++)torus(yoke,.0145-i*.0006,.0018,[0,0,-.17+i*.013],black);
  });
  // Vernier and pull collars retain the existing push/pull groups and hit spheres.
  for(const id of ['carb','throttle','mixture']){
    const g=knobs[id];torus(g,.0205,.0025,[0,0,.003],metal);
    if(id==='mixture'){cylinder(g,.013,.004,[0,0,.035],metal);label(g,'RICH',[0,0,.038],.022,.008,'#d7d8c7','#5f3026')}
    for(let i=0;i<18;i++){const a=i/18*Math.PI*2;beam(g,[Math.sin(a)*.0209,Math.cos(a)*.0209,.007],[Math.sin(a)*.0209,Math.cos(a)*.0209,.026],.00065,black)}
  }
  // Lower center column: trimmed edges, trim scale, seat rail warning and clipped handset cable.
  roundedBox(root,[.095,.15,.012],[.04,.326,-.274],charcoal,.005);
  label(root,'ELEVATOR TRIM',[.04,.385,-.266],.084,.008);
  for(let i=0;i<9;i++)box(root,[i%2?.010:.017,.001,.002],[.065,.365-i*.010,-.266],paper);
  label(root,'NOSE UP',[.018,.362,-.264],.029,.006);
  label(root,'TAKE OFF',[.018,.325,-.264],.033,.006,'#e1cf94','#28312a');
  label(root,'NOSE DN',[.018,.289,-.264],.030,.006);
  label(root,'SEAT / HARNESS',[.043,.240,-.266],.079,.007,'#9a3628','#d9d1b7');
  // Cable helix is static visual detail clear of the interactive selector and pilot's lap.
  const cablePoints:THREE.Vector3[]=[];for(let i=0;i<=180;i++){const t=i/180,a=t*Math.PI*36;cablePoints.push(new THREE.Vector3(.145+Math.cos(a)*.007,.53-t*.32,-.30+Math.sin(a)*.007))}
  root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePoints),180,.0017,5,false),black));
  for(const x of [-.27,.31])for(const dx of [-.09,.09]){
    const pedal=roundedBox(root,[.103,.067,.016],[x+dx,.236,-.58],metal,.005);pedal.rotation.x=-.5;
    for(let j=0;j<5;j++){const rib=box(root,[.083,.003,.003],[x+dx,.217+j*.010,-.566],black);rib.rotation.x=-.5}
    beam(root,[x+dx-.04,.19,-.60],[x+dx-.04,.136,-.51],.004,paint);
  }
  // Woven side inserts, sewn map pockets, layered paper cards, seams and snap rivets.
  const weave=canvasTexture(128,128,c=>{c.fillStyle='#9a9c8e';c.fillRect(0,0,128,128);for(let i=0;i<128;i+=3){c.fillStyle=i%2?'#d6d1b83b':'#3d484540';c.fillRect(i,0,1,128);c.fillRect(0,i,128,1)}}).texture;
  weave.wrapS=weave.wrapT=THREE.RepeatWrapping;weave.repeat.set(9,5);
  const fabric=new THREE.MeshStandardMaterial({map:weave,roughness:.94,bumpMap:weave,bumpScale:.00045,color:'#b6b6a3'});
  for(const side of [-1,1]){
    const x=side*.568;
    roundedBox(root,[.009,.19,.91],[x,.62,.03],fabric,.009);
    roundedBox(root,[.021,.15,.37],[x-side*.008,.43,.28],fabric,.012);
    beam(root,[x-side*.021,.501,.095],[x-side*.021,.501,.465],.003,paint);
    for(const z of [.105,.455]){beam(root,[x-side*.023,.366,z],[x-side*.023,.493,z],.0008,paper);for(const y of [.38,.48]){const rivet=cylinder(root,.0023,.002,[x-side*.023,y,z],metal);rivet.rotation.y=Math.PI/2}}
    for(let card=0;card<2;card++){
      const group=new THREE.Group();group.position.set(x-side*.027-card*.001,.49+card*.012,.22+card*.09);group.rotation.y=side===1?-Math.PI/2:Math.PI/2;group.rotation.z=card*.04;root.add(group);
      box(group,[.13,.18,.0015],[0,0,0],paper);
      label(group,card?'AIRFIELD  /  36':'BEFORE LANDING',[0,.073,.001],.118,.009,'#333f34','#d4cdb7');
      for(let line=0;line<9;line++){
        box(group,[.105-(line%3)*.011,.001,.0005],[0,.052-line*.014,.0015],charcoal);
        if(line===2||line===6)box(group,[.113,.007,.0003],[0,.052-line*.014,.0014],material('#b7a65d'));
      }
    }
    label(root,'NO STEP',[side*.52,.20,-.45],.055,.012,'#343d32','#c6bf9c').rotation.y=-side*Math.PI/2;
  }
}
