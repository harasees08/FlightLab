import * as THREE from 'three';
import { AircraftState, DEG, FT, KNOT } from '../sim/AircraftStore';
import { canvasTexture, material, roundedBox, cylinder } from './geometry';

type GaugeKind = 'airspeed' | 'attitude' | 'altimeter' | 'turn' | 'heading' | 'vsi' | 'rpm' | 'fuel' | 'engine' | 'compass';
const WHITE = '#f2efdf';
export class FlightInstruments {
  gauges: { kind: GaugeKind; ctx: CanvasRenderingContext2D; texture: THREE.CanvasTexture; needles:THREE.Mesh[]; unit:number }[] = [];
  dynamicObjects:THREE.Object3D[]=[];
  private previousReadings=new Float64Array(16).fill(NaN);
  private strips:{kind:'fuel'|'engine';ctx:CanvasRenderingContext2D;texture:THREE.CanvasTexture}[]=[];
  bezel = material('#202824', .48, .42);
  private hardware = material('#89928e', .4, .65);
  private gasket = material('#101719', .96);
  private fasteners = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0023,.0023,.002,12),this.hardware,40);
  private slots = new THREE.InstancedMesh(new THREE.BoxGeometry(.003,.00045,.0005),this.gasket,40);
  private fastenerCount = 0;
  private lens = new THREE.MeshPhysicalMaterial({roughness:.2,metalness:0,clearcoat:.7,envMapIntensity:.2,map:canvasTexture(128,128,c=>{
    c.clearRect(0,0,128,128);
    const g=c.createLinearGradient(0,0,110,128);g.addColorStop(0,'#e9f5ff10');g.addColorStop(.45,'#ffffff00');g.addColorStop(1,'#07111808');
    c.fillStyle=g;c.fillRect(0,0,128,128);c.strokeStyle='#f0f9ff16';c.lineWidth=1.5;c.beginPath();c.arc(64,64,58,3.7,4.9);c.stroke();
  }).texture,transparent:true,depthWrite:false,toneMapped:false});
  constructor(private parent: THREE.Group) { this.fasteners.count=this.slots.count=0;parent.add(this.fasteners,this.slots); }

  add(kind: GaugeKind, x: number, y: number, r: number, z = -.651) {
    const profile=[[r,-.012],[r+.003,-.012],[r+.005,-.005],[r+.004,.008],[r+.0008,.010],[r-.0004,.006],[r,-.012]];
    const housing=new THREE.Mesh(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(p[0],p[1])),64),this.bezel);housing.rotation.x=Math.PI/2;housing.position.set(x,y,z);this.parent.add(housing);
    const {ctx,texture}=canvasTexture(512,512,()=>{});
    const face=new THREE.Mesh(new THREE.CircleGeometry(r,64),new THREE.MeshStandardMaterial({map:texture,roughness:.94,emissiveMap:texture,emissive:0xffffff,emissiveIntensity:.18}));face.position.set(x,y,z+.001);this.parent.add(face);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(r+.002,.0007,6,64),this.hardware);ring.position.set(x,y,z+.0088);this.parent.add(ring);
    const seal=new THREE.Mesh(new THREE.TorusGeometry(r-.0002,.0008,6,64),this.gasket);seal.position.set(x,y,z+.006);this.parent.add(seal);
    const positions:number[]=[],indices:number[]=[];
    for(let row=0;row<=8;row++)for(let j=0;j<=64;j++){const t=row/8,a=j/64*Math.PI*2;positions.push(Math.cos(a)*r*t,Math.sin(a)*r*t,.006+.0012*(1-t*t));if(row<8&&j<64){const i=row*65+j;indices.push(i,i+65,i+1,i+1,i+65,i+66)}}
    const lensGeometry=new THREE.BufferGeometry();lensGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));lensGeometry.setIndex(indices);lensGeometry.computeVertexNormals();const glass=new THREE.Mesh(lensGeometry,new THREE.MeshPhysicalMaterial({color:'#e7eee9',transparent:true,opacity:.045,roughness:.18,clearcoat:.6,envMapIntensity:.2,depthWrite:false}));glass.position.set(x,y,z);this.parent.add(glass);
    const needles:THREE.Mesh[]=[],count=kind==='altimeter'?2:['airspeed','vsi','rpm'].includes(kind)?1:0;
    for(let i=0;i<count;i++){
      const shape=new THREE.Shape();shape.moveTo(-1,-.15);shape.lineTo(-.66,.86);shape.lineTo(0,1);shape.lineTo(.66,.86);shape.lineTo(1,-.15);shape.closePath();const needle=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.0007,bevelEnabled:false,steps:1}),material('#eee8ce',.48,.18));needle.position.set(x,y,z+.003+i*.0009);needle.castShadow=true;this.parent.add(needle);needles.push(needle);this.dynamicObjects.push(needle);
    }
    if(count){cylinder(this.parent,r*.055,.0015,[x,y,z+.0054],this.hardware);cylinder(this.parent,r*.023,.0015,[x,y,z+.0062],this.gasket)}
    for(const dx of [-1,1])for(const dy of [-1,1]){
      const transform=new THREE.Object3D();transform.position.set(x+dx*(r+.002)*.85,y+dy*(r+.002)*.85,z+.001);transform.rotation.set(Math.PI/2,0,dx*.4);transform.scale.setScalar(.72);transform.updateMatrix();this.fasteners.setMatrixAt(this.fastenerCount,transform.matrix);transform.position.z=z+.002;transform.rotation.set(0,0,dx*.4);transform.updateMatrix();this.slots.setMatrixAt(this.fastenerCount++,transform.matrix);
    }
    this.fasteners.count=this.slots.count=this.fastenerCount;this.fasteners.instanceMatrix.needsUpdate=this.slots.instanceMatrix.needsUpdate=true;this.fasteners.computeBoundingSphere();this.slots.computeBoundingSphere();this.gauges.push({kind,ctx,texture,needles,unit:r/192});
  }
  addStrip(kind:'fuel'|'engine',x:number,y:number,w:number,h:number,z:number){
    roundedBox(this.parent,[w+.006,h+.006,.009],[x,y,z-.005],this.bezel,.002);
    const {ctx,texture}=canvasTexture(512,192,()=>{});const face=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:texture,roughness:.92,emissiveMap:texture,emissive:0xffffff,emissiveIntensity:.2}));face.position.set(x,y,z);this.parent.add(face);this.strips.push({kind,ctx,texture});
  }
  update(s: AircraftState) {
    // A paused cockpit keeps its textures; do not upload the same eight faces every render frame.
    const readings=[s.speed,s.roll,s.pitch,s.y,s.altimeterSetting,s.heading,s.vsi,s.turnRate,s.rollRate,s.slip,s.rpm,s.fuelLeft,s.fuelRight,s.oilTemperature,s.oilPressure,0];
    if(readings.every((v,i)=>v===this.previousReadings[i]))return;
    this.previousReadings.set(readings);
    for(const g of this.gauges){this.draw(g.ctx,g.kind,s,g.needles,g.unit);g.texture.needsUpdate=true;}
    for(const strip of this.strips){
      const c=strip.ctx;c.setTransform(1,0,0,1,0,0);c.fillStyle='#141b17';c.fillRect(0,0,512,192);
      const values=strip.kind==='fuel'?[s.fuelLeft/20,s.fuelRight/20]:[(s.oilTemperature-100)/145,s.oilPressure/100];
      const titles=strip.kind==='fuel'?['LEFT FUEL','RIGHT FUEL']:['OIL TEMP','OIL PRESS'];
      const readouts=strip.kind==='fuel'?[s.fuelLeft.toFixed(1)+' GAL',s.fuelRight.toFixed(1)+' GAL']:[Math.round(s.oilTemperature)+' °F',Math.round(s.oilPressure)+' PSI'];
      for(let j=0;j<2;j++){
        const x=128+j*256,y=158;c.strokeStyle='#c9d0b7';c.lineWidth=3;
        for(let k=0;k<=4;k++){const a=(-150+k*30)*DEG;c.beginPath();c.moveTo(x+Math.cos(a)*79,y+Math.sin(a)*79);c.lineTo(x+Math.cos(a)*91,y+Math.sin(a)*91);c.stroke();}
        c.beginPath();c.arc(x,y,84,-150*DEG,-30*DEG);c.stroke();const a=(-150+Math.max(0,Math.min(1,values[j]))*120)*DEG;c.strokeStyle='#eee4c7';c.lineWidth=4;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*75,y+Math.sin(a)*75);c.stroke();
        c.fillStyle='#dfe1cd';c.font='600 22px Arial';c.textAlign='center';c.fillText(titles[j],x,28);c.font='18px Arial';c.fillText(readouts[j],x,184);
      }strip.texture.needsUpdate=true;
    }
  }
  draw(c: CanvasRenderingContext2D, kind: GaugeKind, s: AircraftState, needles:THREE.Mesh[]=[], unit=1) {
    let pointer=0;
    const scale=c.canvas.width/384; c.setTransform(scale, 0, 0, scale, c.canvas.width/2, c.canvas.height/2); c.clearRect(-192, -192, 384, 384);
    const dial=c.createRadialGradient(-45,-65,10,0,0,192);dial.addColorStop(0,'#1f2b2e');dial.addColorStop(.78,'#111b1e');dial.addColorStop(1,'#070d10');
    c.fillStyle = dial; c.beginPath(); c.arc(0, 0, 192, 0, 7); c.fill();
    c.strokeStyle='#778b7d55';c.lineWidth=1;c.beginPath();c.arc(0,0,183,0,7);c.stroke();
    c.save(); c.beginPath(); c.arc(0, 0, 181, 0, 7); c.clip();
    const text = (str: string, x: number, y: number, size = 18, color = WHITE) => {
      c.fillStyle = color; c.font = `600 ${size}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(str, x, y);
    };
    const line = (x: number, y: number, x2: number, y2: number, color = WHITE, width = 3) => {
      c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke();
    };
    const arc = (start: number, end: number, r: number, color: string, width: number) => {
      c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.arc(0, 0, r, (start - 90) * DEG, (end - 90) * DEG); c.stroke();
    };
    const ticks = (lo: number, hi: number, step: number, major: number, a: number, span: number, radius = 163) => {
      for (let v = lo; v <= hi + .001; v += step) {
        const angle = (a + (v - lo) / (hi - lo) * span) * DEG;
        const big = Math.abs(v / major - Math.round(v / major)) < .001;
        const inner = radius - (big ? 23 : 12);
        line(Math.sin(angle) * inner, -Math.cos(angle) * inner, Math.sin(angle) * radius, -Math.cos(angle) * radius, WHITE, big ? 3.5 : 2);
        if (big) text(String(Math.round(v * 10) / 10), Math.sin(angle) * (radius - 43), -Math.cos(angle) * (radius - 43), 23);
      }
    };
    const needle = (deg: number, length = 134, color = '#faf4dd', width = 4) => {
      if(needles.length){const mesh=needles[pointer++];mesh.rotation.z=-deg*DEG;mesh.scale.set(width*unit,length*unit,1);(mesh.material as THREE.MeshStandardMaterial).color.set(color);return;}
      c.save(); c.rotate(deg * DEG);c.shadowColor='#000b';c.shadowBlur=0;c.shadowOffsetX=2;c.shadowOffsetY=3; c.fillStyle = color; c.beginPath(); c.moveTo(-width, 20); c.lineTo(-width * .7, -length + 15); c.lineTo(0, -length); c.lineTo(width * .7, -length + 15); c.lineTo(width, 20); c.closePath(); c.fill();c.shadowOffsetX=0;c.shadowOffsetY=0;c.strokeStyle='#9da99c';c.lineWidth=.7;c.stroke();c.fillStyle='#fef9df';c.fillRect(-.65,-length+18,1.3,length-30);c.fillStyle='#788478';c.fillRect(-3,14,6,12); c.restore();
      const hub=c.createRadialGradient(-3,-3,1,0,0,10);hub.addColorStop(0,'#d1d0bc');hub.addColorStop(.6,'#76827e');hub.addColorStop(1,'#303c3c');c.fillStyle=hub;c.beginPath();c.arc(0,0,10,0,7);c.fill();
      c.fillStyle='#172023';c.beginPath();c.arc(0,0,3,0,7);c.fill();
    };
    if (kind === 'airspeed') {
      const a = (v: number) => -150 + v / 200 * 300;
      arc(a(47), a(128), 174, '#6d9a65', 10); arc(a(128), a(160), 174, '#d6b75d', 10); arc(a(41), a(85), 160, '#f3efdf', 9); arc(a(160) - 1, a(160) + 1, 171, '#e96147', 17);
      ticks(0, 200, 5, 20, -150, 300); text('AIRSPEED', 0, -53, 19); text('KNOTS', 0, 66, 16); needle(a(s.speed / KNOT));
    } else if (kind === 'attitude') {
      c.save(); c.rotate(-s.roll); c.translate(0, s.pitch / DEG * 5);
      c.fillStyle = '#507f98'; c.fillRect(-500, -700, 1000, 700); c.fillStyle = '#936e50'; c.fillRect(-500, 0, 1000, 700);
      line(-500, 0, 500, 0, '#f3ecd3', 4);
      for (let p = -30; p <= 30; p += 5) if (p) { const w = p % 10 ? 18 : 42; line(-w, -p * 5, w, -p * 5, '#f3eee4', 2); if (!(p % 10)) { text(String(Math.abs(p)), -62, -p * 5, 16); text(String(Math.abs(p)), 62, -p * 5, 16); } }
      c.restore();
      arc(-60, 60, 155, WHITE, 2);
      for (const a of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) { const angle = a * DEG; line(Math.sin(angle) * 143, -Math.cos(angle) * 143, Math.sin(angle) * 159, -Math.cos(angle) * 159, WHITE, 3); }
      c.save(); c.rotate(-s.roll); c.fillStyle = '#f2eacb'; c.beginPath(); c.moveTo(0, -145); c.lineTo(-9, -129); c.lineTo(9, -129); c.fill(); c.restore();
      line(-115, 0, -38, 0, '#292a26', 16); line(38, 0, 115, 0, '#292a26', 16);
      line(-115, 0, -38, 0, '#eac36c', 6); line(38, 0, 115, 0, '#eac36c', 6);
      line(-38, 0, -18, 15, '#eac36c', 6); line(18, 15, 38, 0, '#eac36c', 6); arc(0, 360, 7, '#eac36c', 3);
      text('ATTITUDE', 0, 126, 15);
    } else if (kind === 'altimeter') {
      const alt = s.y / FT + (s.altimeterSetting - 29.92) * 1000;
      ticks(0, 9.8, .2, 1, 0, 352.8); text('ALT', 0, -64, 20); text('FEET', 0, 76, 16);
      c.fillStyle = '#313e3c'; c.fillRect(71, -15, 90, 33); text(s.altimeterSetting.toFixed(2), 114, 2, 20);
      needle(alt / 10000 * 360, 73, '#d6cfb8', 9); needle(alt / 1000 * 360, 145, '#fff8e2', 4);
    } else if (kind === 'heading' || kind === 'compass') {
      c.save(); c.rotate(-s.heading);
      for (let h = 0; h < 360; h += 5) {
        const a = h * DEG; const big = h % 30 === 0;
        line(Math.sin(a) * (big ? 140 : 151), -Math.cos(a) * (big ? 140 : 151), Math.sin(a) * 166, -Math.cos(a) * 166, WHITE, 2);
        if (big) { c.save(); c.rotate(a); text(({0:'N',90:'E',180:'S',270:'W'} as Record<number,string>)[h] ?? String(h / 10), 0, -121, 26); c.restore(); }
      }
      c.restore(); line(0, -180, 0, -144, '#e6bc62', 5);
      if (kind === 'heading') { line(0, -70, 0, 80, WHITE, 4); line(-73, 10, 73, 10, WHITE, 4); line(-30, 66, 30, 66, WHITE, 4); }
      else text(`${Math.round(s.heading / DEG).toString().padStart(3, '0')}°`, 0, 15, 42);
    } else if (kind === 'vsi') {
      for (let v = -20; v <= 20; v++) {
        const a = (-90 + v * 7) * DEG; const big = v % 5 === 0;
        line(Math.sin(a) * (big ? 137 : 151), -Math.cos(a) * (big ? 137 : 151), Math.sin(a) * 164, -Math.cos(a) * 164, WHITE, 2);
        if (big) text(String(Math.abs(v)), Math.sin(a) * 115, -Math.cos(a) * 115, 23);
      }
      text('VERTICAL SPEED', 12, -60, 16); text('100 FEET / MIN', 12, 66, 15); text('UP', 112, -25, 16); text('DN', 112, 25, 16);
      needle(-90 + Math.max(-2000, Math.min(2000, s.vsi)) / 100 * 7);
    } else if (kind === 'turn') {
      text('TURN COORDINATOR', 0, -100, 17); text('L', -134, 15, 24); text('R', 134, 15, 24);
      c.save(); c.rotate(Math.max(-.5, Math.min(.5, s.turnRate * 6 + s.rollRate * .3)));
      line(-107, 0, 107, 0, WHITE, 7); line(0, -35, 0, 38, WHITE, 7); line(-28, 35, 28, 35, WHITE, 5); c.restore();
      line(-110, 24, -92, 33, WHITE, 4); line(92, 33, 110, 24, WHITE, 4);
      c.strokeStyle = '#a6aaa0'; c.lineWidth = 26; c.beginPath(); c.moveTo(-82, 83); c.quadraticCurveTo(0, 105, 82, 83); c.stroke();
      c.fillStyle = '#141918'; c.beginPath(); c.arc(s.slip * 60, 92, 13, 0, 7); c.fill(); line(-18, 77, -18, 108, '#202420', 3); line(18, 77, 18, 108, '#202420', 3);
      text('2 MIN', 0, 137, 17); text('NO PITCH INFORMATION', 0, -63, 12);
    } else if (kind === 'rpm') {
      arc(-135 + 2200 / 3500 * 270, -135 + 2700 / 3500 * 270, 173, '#759764', 10);
      ticks(0, 35, 1, 5, -135, 270); arc(-135 + 2700 / 3500 * 270 - 1, -135 + 2700 / 3500 * 270 + 1, 171, '#e3694c', 16);
      text('RPM', 0, -55, 23); text('×100', 0, 60, 18);c.fillStyle='#080f11';c.fillRect(-100,89,200,30);text('HOURS  0172.8', 0, 104, 17); needle(-135 + s.rpm / 3500 * 270);
    } else if (kind === 'fuel') {
      text('FUEL QUANTITY', 0, -116, 20); text('US GAL · USABLE', 0, 132, 16);
      for (const [x, value, title] of [[-78, s.fuelLeft, 'L'], [78, s.fuelRight, 'R']] as [number, number, string][]) {
        text(title, x, -51, 24); text('E', x - 45, 66, 19); text('F', x + 45, 66, 19);
        c.save(); c.translate(x, 42); arc(-65, 65, 71, '#9aab83', 6); needle(-65 + value / 20 * 130, 61, WHITE, 3); c.restore();
      }
    } else if (kind === 'engine') {
      text('OIL', 0, -110, 25); text('PRESSURE', 0, -60, 17); text(`${Math.round(s.oilPressure)} PSI`, 0, -16, 32, s.oilPressure < 25 ? '#ef9b64' : WHITE);
      line(-118, 24, 118, 24, '#465451', 2); text('TEMPERATURE', 0, 61, 16); text(`${Math.round(s.oilTemperature)} °F`, 0, 103, 30);
    }
    c.restore();
    // Restrained lens shading, without obscuring the printed face.
    const g = c.createLinearGradient(-120, -180, 150, 180); g.addColorStop(0, '#cde5e90d'); g.addColorStop(.5, '#ffffff00'); g.addColorStop(1, '#00000020');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 181, 0, 7); c.fill();
    const inset=c.createRadialGradient(0,0,155,0,0,185);inset.addColorStop(0,'#0000');inset.addColorStop(.75,'#0002');inset.addColorStop(1,'#0009');c.fillStyle=inset;c.beginPath();c.arc(0,0,185,0,7);c.fill();
  }
}
