import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {AircraftState,DEG} from '../sim/AircraftStore';
import {FlightInstruments} from './FlightInstruments';
import {CockpitMaterials} from './CockpitMaterials';
import {batchStatic} from './StaticBatch';
import {box,beam,cylinder,roundedBox,material,label,canvasTexture} from './geometry';

// Visual adapter only. No second aircraft state, control actions, or flight model lives here.
export class CockpitAppearance {
  root=new THREE.Group();instruments=new FlightInstruments(this.root);
  controls:Record<string,THREE.Group>={};knobs:Record<string,THREE.Group>={};yokes:THREE.Group[]=[];
  flapLever!:THREE.Group;flapNeedle!:THREE.Mesh;fuelHandle!:THREE.Group;beltBadge!:THREE.Mesh;
  private beltLift!:THREE.Group;private rests=new Map<THREE.Object3D,THREE.Vector3>();
  private meshes=new Map<string,THREE.Mesh>();
  static async load(){const gltf=await new GLTFLoader().loadAsync('/assets/v18/cockpit.gltf');return new CockpitAppearance(gltf.scene)}
  private constructor(model:THREE.Group){
    const transform=new THREE.Matrix4().makeRotationY(-Math.PI/2);transform.setPosition(0,.91,-.29);
    const surfaces=new CockpitMaterials();
    model.traverse(o=>{if(!(o instanceof THREE.Mesh))return;const source=o.userData.sourceName as string;
      if(!source)return;
      const [prefix,name]=source.split(':');
      // Remove incompatible equipment, alternative states and every imported static flight indication.
      if(prefix==='interior'&&/^(RudderTrim|FuelSelector(Left|Right|Off)|glass_panel|gloveboxfull)/.test(name))return;
      if(['asi','AI','alt','tc','hi','VSI','RPM','c172fuel','c172oil'].includes(prefix)&&!/(Case|Bezel|Knob|disk)$/.test(name))return;
      if(prefix==='AI'&&name==='Bezel')return; // new open housing replaces the old inner mechanism.
      if(prefix==='kma20'&&(/Up$/.test(name)||name==='MICRight'))return;
      const mesh=new THREE.Mesh(o.geometry.clone().applyMatrix4(transform),surfaces.surface(o.material as THREE.MeshStandardMaterial,source));mesh.name=source;mesh.userData.sourceName=source;
      this.root.add(mesh);this.meshes.set(source,mesh);
    });
    // Remove only the original coaming skin that occupies the new padded shell's volume.
    const chassis=this.take('interior:chassis'),geo=chassis.geometry,positions=geo.getAttribute('position'),keep:number[]=[];
    for(let i=0;i<positions.count;i+=3){const x=(positions.getX(i)+positions.getX(i+1)+positions.getX(i+2))/3,y=(positions.getY(i)+positions.getY(i+1)+positions.getY(i+2))/3,z=(positions.getZ(i)+positions.getZ(i+1)+positions.getZ(i+2))/3;
      if(Math.abs(x)<.49&&y>1.055&&y<1.145&&z>-.90&&z<-.62)continue;keep.push(i,i+1,i+2);
    }
    const trimmed=new THREE.BufferGeometry();for(const key of Object.keys(geo.attributes)){const attr=geo.getAttribute(key),values:number[]=[];for(const i of keep)for(let c=0;c<attr.itemSize;c++)values.push((attr.array as Float32Array)[i*attr.itemSize+c]);trimmed.setAttribute(key,new THREE.Float32BufferAttribute(values,attr.itemSize))}chassis.geometry=trimmed;
    this.fitPanel();this.fitControls();this.fitCabin();this.lightCabin();
    batchStatic(this.root,[...Object.values(this.controls),...this.yokes,this.flapNeedle,this.beltLift,...this.instruments.dynamicObjects]);
  }
  private take(name:string){const mesh=this.meshes.get(name);if(!mesh)throw new Error('Cockpit component missing: '+name);return mesh}
  private bounds(mesh:THREE.Mesh){mesh.geometry.computeBoundingBox();return mesh.geometry.boundingBox!.clone()}
  private pivot(meshes:THREE.Mesh[],position:THREE.Vector3,rotationX=0){
    const group=new THREE.Group();group.position.copy(position);group.rotation.x=rotationX;group.updateMatrix();const inverse=group.matrix.clone().invert();
    this.root.add(group);for(const mesh of meshes){mesh.geometry.applyMatrix4(inverse);mesh.removeFromParent();group.add(mesh)}this.rests.set(group,position.clone());return group;
  }
  private fitPanel(){
    // Real-size analog apertures, fitted to the hand-modeled panel rather than the V1.7 oversized disks.
    const gauges=[['airspeed',-.31148,1.01107],['attitude',-.22138,1.01137],['altimeter',-.13254,1.01153],['turn',-.31152,.90694],['heading',-.22153,.90694],['vsi',-.13261,.90694],['rpm',-.31197,.80249]] as const;
    for(const [kind,x,y] of gauges)this.instruments.add(kind,x,y,.0353,-.667);
    this.instruments.addStrip('fuel',-.40352,.9295,.059,.025,-.6507);
    this.instruments.addStrip('engine',-.40399,.8856,.059,.024,-.6507);
    const cap=material('#252925',.83),rim=material('#62645a',.48,.35);
    // Uninstalled bays remain honest blank covers; no invented VOR, EGT or electrical values.
    for(const [x,y,r] of [[-.38845,.99246,.0255],[-.43178,.96683,.0125],[-.04238,1.01163,.0405],[-.04238,.90787,.0405],[-.13235,.80312,.028],[-.04238,.803,.0405]]){
      cylinder(this.root,r,.007,[x,y,-.653],cap);const ring=new THREE.Mesh(new THREE.TorusGeometry(r,.001,6,48),rim);ring.position.set(x,y,-.649);this.root.add(ring);
      if(r>.03)label(this.root,'NOT INSTALLED',[x,y,-.648],r*1.40,.0047,'#9fa296','transparent');
    }
    // Imported digits are texture-animation fragments. Replace them with legible, inset read-only displays.
    for(const prefix of ['kx165-1','kx165-2'])for(const [family,text] of [['CommUse','122.800'],['CommStby','121.500'],['NavUse','110.50'],['NavStby','114.80']])this.replaceDigits(prefix,family,text);
    this.replaceDigits('kr87','indicator.Use.','350.0');this.replaceDigits('kr87','indicator.Stby.','350.0');
    this.replaceDigits('kt76a','Dial','1200');
    box(this.root,[.073,.032,.001],[-.382,1.046,-.640],material('#242724',.9));
    label(this.root,'N172FL',[-.382,1.047,-.638],.066,.012,'#d8d0b1','transparent');
    label(this.root,'AVIONICS · DISPLAY ONLY',[.12,.748,-.634],.14,.006,'#a8ad9d','#202723');
    label(this.root,'FLIGHTLAB / PROCEDURE STUDY',[.328,.738,-.650],.19,.010,'#c7c8b3','#30352d');
    label(this.root,'EDUCATIONAL PROTOTYPE · NOT FOR FLIGHT',[.32,.714,-.650],.20,.006,'#b8bda9','transparent');
    // A swept padded coaming follows the panel arch, replacing the old straight rounded-box shelf.
    const padPositions:number[]=[],padUV:number[]=[],padIndices:number[]=[];
    for(let i=0;i<=64;i++){
      const x=-.516+i/64*1.032,a=Math.abs(x/.516),y=1.083+.009*Math.sqrt(Math.max(0,1-a*a))-.065*Math.pow(a,8),front=-.632+.010*a*a;
      const profile=[[-.785,y-.006],[-.763,y+.010],[front-.021,y+.012],[front+.004,y+.002],[front+.008,y-.012],[front-.003,y-.022]];
      for(let j=0;j<profile.length;j++){padPositions.push(x,profile[j][1],profile[j][0]);padUV.push(i/64*5,j/5);if(i<64&&j<5){const n=i*6+j;padIndices.push(n,n+6,n+1,n+1,n+6,n+7)}}
    }
    const padGeo=new THREE.BufferGeometry();padGeo.setAttribute('position',new THREE.Float32BufferAttribute(padPositions,3));padGeo.setAttribute('uv',new THREE.Float32BufferAttribute(padUV,2));padGeo.setIndex(padIndices);padGeo.computeVertexNormals();
    const pad=new THREE.Mesh(padGeo,new THREE.MeshStandardMaterial({color:'#242a25',roughness:.81,side:THREE.DoubleSide}));pad.userData.noReceiveShadow=true;this.root.add(pad);
    // Compass is still driven by the existing heading value, now inside a proper binnacle.
    const housing=material('#252c27',.68);roundedBox(this.root,[.070,.061,.064],[0,1.132,-.752],housing,.012);
    this.instruments.add('compass',0,1.134,.024,-.716);
  }
  private replaceDigits(prefix:string,family:string,text:string){
    const selected=[...this.meshes.entries()].filter(([name])=>name.startsWith(prefix+':'+family));if(!selected.length)return;
    const bounds=new THREE.Box3();for(const [,mesh] of selected){bounds.union(this.bounds(mesh));mesh.removeFromParent()}
    const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
    const {texture}=canvasTexture(512,96,c=>{c.fillStyle='#0b1510';c.fillRect(0,0,512,96);c.fillStyle='#e0aa68';c.font='58px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText(text,256,51)});
    const screen=new THREE.Mesh(new THREE.PlaneGeometry(size.x+ .001,size.y+.001),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));screen.position.set(center.x,center.y,bounds.max.z+.0005);this.root.add(screen);
  }
  private fitControls(){
    for(const [id,name] of [['carb','CarbHeat'],['throttle','Throttle'],['mixture','Mixture']]){
      const mesh=this.take('interior:'+name),bounds=this.bounds(mesh),center=bounds.getCenter(new THREE.Vector3());center.z=bounds.max.z-.009;
      const group=this.pivot([mesh],center);this.knobs[id]=this.controls[id]=group;
    }
    const flap=this.take('flaps:FlapSwitch'),b=this.bounds(flap),p=b.getCenter(new THREE.Vector3());p.z=b.max.z-.008;
    this.flapLever=this.controls.flaps=this.pivot([flap],p);
    this.flapNeedle=this.take('flaps:FlapPos');this.rests.set(this.flapNeedle,new THREE.Vector3());
    const selectorCenter=new THREE.Vector3(.00114,.287,-.5325),both=this.take('interior:FuelSelectorBoth');
    const selector=this.pivot([],selectorCenter,-Math.PI/2);this.controls.fuel=selector;
    this.fuelHandle=new THREE.Group();selector.add(this.fuelHandle);both.geometry.applyMatrix4(selector.matrix.clone().invert());both.removeFromParent();this.fuelHandle.add(both);
    for(const [side,x,y,z] of [['Left',-.22065,.81214,-.63713],['Right',.23951,.81419,-.63602]] as const){
      const group=this.pivot([this.take('yoke:'+side+'Yoke'),this.take('yoke:'+side+'YokeMain'),this.take('yoke:YokeCord'+side)],new THREE.Vector3(x,y,z));this.yokes.push(group);
    }
    // Pedals are a local source model; place a pair in each real footwell, not at the panel origin.
    for(const [key,mesh] of this.meshes){if(!key.startsWith('pedals:'))continue;mesh.geometry.translate(-.22,-.55,-.45);const right=new THREE.Mesh(mesh.geometry.clone().translate(.46,0,0),mesh.material);this.root.add(right);}
  }
  private ribbon(points:THREE.Vector3[],width:number,mat:THREE.Material){
    const curve=new THREE.CatmullRomCurve3(points),positions:number[]=[],uv:number[]=[],indices:number[]=[];
    for(let i=0;i<=40;i++){const t=i/40,p=curve.getPoint(t),tangent=curve.getTangent(t),across=new THREE.Vector3(-tangent.z,0,tangent.x).normalize().multiplyScalar(width/2);positions.push(...p.clone().add(across).toArray(),...p.clone().sub(across).toArray());uv.push(t*8,0,t*8,1);if(i<40){const j=i*2;indices.push(j,j+2,j+1,j+1,j+2,j+3)}}
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();const mesh=new THREE.Mesh(geometry,mat);this.root.add(mesh);return mesh;
  }
  private fitCabin(){
    const r=this.root,metal=material('#b1b4a9',.32,.8),rubber=material('#1b221e',.93);
    box(r,[1.02,.025,1.36],[0,.12,-.22],material('#242a23')); 
    const web=canvasTexture(128,128,c=>{c.fillStyle='#363a38';c.fillRect(0,0,128,128);for(let i=0;i<128;i+=3){c.fillStyle=i%2?'#5b625e':'#232924';c.fillRect(i,0,1,128);c.fillStyle='#a2aaa225';c.fillRect(0,i,128,1)}}).texture;web.wrapS=web.wrapT=THREE.RepeatWrapping;
    const webbing=new THREE.MeshStandardMaterial({map:web,roughness:.95,bumpMap:web,bumpScale:.00035,side:THREE.DoubleSide});
    this.ribbon([new THREE.Vector3(-.455,.49,-.13),new THREE.Vector3(-.37,.735,-.14),new THREE.Vector3(-.24,.746,-.14)],.044,webbing);
    this.ribbon([new THREE.Vector3(-.24,.746,-.14),new THREE.Vector3(-.12,.735,-.14),new THREE.Vector3(-.025,.49,-.13)],.044,webbing);
    this.ribbon([new THREE.Vector3(-.48,1.10,.22),new THREE.Vector3(-.36,.90,.02),new THREE.Vector3(-.24,.745,-.14)],.040,webbing);
    const buckle=new THREE.Group();buckle.position.set(-.24,.757,-.14);buckle.rotation.x=-Math.PI/2;r.add(buckle);this.controls.restraint=buckle;
    const frame=new THREE.Shape();frame.moveTo(-.032,-.022);frame.lineTo(.032,-.022);frame.quadraticCurveTo(.037,-.022,.037,-.017);frame.lineTo(.037,.017);frame.quadraticCurveTo(.037,.023,.030,.023);frame.lineTo(-.030,.023);frame.quadraticCurveTo(-.037,.023,-.037,.017);frame.lineTo(-.037,-.017);frame.quadraticCurveTo(-.037,-.022,-.032,-.022);
    const slot=new THREE.Path();slot.moveTo(-.027,-.015);slot.lineTo(-.027,.015);slot.lineTo(.027,.015);slot.lineTo(.027,-.015);slot.closePath();frame.holes.push(slot);
    buckle.add(new THREE.Mesh(new THREE.ExtrudeGeometry(frame,{depth:.006,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments:2,steps:1}),metal));
    this.beltLift=new THREE.Group();buckle.add(this.beltLift);roundedBox(this.beltLift,[.051,.031,.006],[0,0,.009],metal,.004);label(this.beltLift,'LIFT',[0,0,.0125],.026,.009,'#323d33','transparent');
    this.beltBadge=box(buckle,[.006,.005,.001],[.025,-.010,.011],material('#a34837',.7));
    for(const x of [-.455,-.025]){cylinder(r,.014,.007,[x,.49,-.13],metal).rotation.x=0;beam(r,[x,.49,-.13],[x,.28,-.04],.004,metal)}
    // Tailored tapered legs, modeled as a continuous garment surface instead of rounded boxes.
    const pants=material('#3e4948',.97);
    for(const x of [-.33,-.155]){
      const positions:number[]=[],uv:number[]=[],indices:number[]=[];
      for(let ring=0;ring<=24;ring++){
        const t=ring/24,z=.15-t*.73,knee=Math.max(0,(t-.63)/.37),cy=.675-Math.pow(knee,1.25)*.34,rx=.067*(1-t*.36),ry=.066*(1-t*.35);
        for(let j=0;j<=20;j++){const a=j/20*Math.PI*2,fold=1+Math.sin(t*38+a*2)*.025;positions.push(x+Math.cos(a)*rx*fold,cy+Math.sin(a)*ry*fold,z);uv.push(j/20,t*2);if(ring<24&&j<20){const n=ring*21+j;indices.push(n,n+21,n+1,n+1,n+21,n+22)}}
      }
      const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();r.add(new THREE.Mesh(geometry,pants));
      const shoe=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),rubber);shoe.scale.set(.046,.04,.10);shoe.position.set(x,.30,-.58);r.add(shoe);
    }
    // High-wing undersides preserve the existing exterior view; all terrain/scenery stays untouched.
    for(const side of [-1,1]){box(r,[2.25,.055,1.05],[side*1.54,1.57,-.13],material('#d3d2bc'));beam(r,[side*.58,.31,-.21],[side*2.24,1.53,-.24],.022,material('#aeb3a3'))}
  }
  private lightCabin(){
    const light=new THREE.DirectionalLight('#fff5e5',2.0);light.position.set(-1.4,2.5,-3);light.target.position.set(-.1,.65,-.3);this.root.add(light,light.target);light.castShadow=true;light.shadow.mapSize.set(1024,1024);Object.assign(light.shadow.camera,{left:-1.6,right:1.6,top:1.6,bottom:-1.6,near:.1,far:8});light.shadow.bias=-.00012;light.shadow.normalBias=.001;light.shadow.camera.updateProjectionMatrix();
    const fill=new THREE.PointLight('#e8e9dc',.34,2.2,2);fill.position.set(-.22,1.18,-.28);this.root.add(fill);
    this.root.traverse(o=>{if(!(o instanceof THREE.Mesh))return;const materials=Array.isArray(o.material)?o.material:[o.material];if(materials.some(m=>m instanceof THREE.MeshStandardMaterial&&!m.transparent)){o.receiveShadow=!o.userData.noReceiveShadow;o.castShadow=true;}});
  }
  update(s:AircraftState){
    this.knobs.carb.position.z=this.rests.get(this.knobs.carb)!.z+(s.carbHeat?.055:0);
    this.knobs.throttle.position.z=this.rests.get(this.knobs.throttle)!.z-s.throttle*.075;
    this.knobs.mixture.position.z=this.rests.get(this.knobs.mixture)!.z-s.mixture*.075;
    this.flapLever.position.y=this.rests.get(this.flapLever)!.y-s.flapCommand/40*.072;this.flapNeedle.position.y=-s.flapPosition/40*.072;
    this.fuelHandle.rotation.z=-(['BOTH','RIGHT','OFF','LEFT'].indexOf(s.fuelSelector))*Math.PI/2;
    for(const yoke of this.yokes){yoke.rotation.z=-s.aileron*40*DEG;yoke.position.z=this.rests.get(yoke)!.z+s.elevator*.055;}
    this.beltLift.rotation.x=s.beltSecure?0:.38;this.beltLift.position.x=s.beltSecure?0:.014;
    (this.beltBadge.material as THREE.MeshStandardMaterial).color.set(s.beltSecure?'#718264':'#a34837');
  }
}
