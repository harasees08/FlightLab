import * as THREE from 'three';
import { addLandscape } from './Landscape';
import { FIELD_ELEVATION } from '../sim/AircraftStore';
import { box, material, canvasTexture } from './geometry';
import { RUNWAY_SHAPE, AIRPORT_GRASS_SHAPE, bindRunwaySurfaces } from './RunwaySurface';
export function buildWorld(scene: THREE.Scene) {
  scene.background=new THREE.Color('#b5d1d6');scene.fog=new THREE.Fog('#bed1cf',2500,15000);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(20000,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{},vertexShader:'varying vec3 direction; void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec3 direction;void main(){float h=max(0.0,normalize(direction).y);vec3 color=mix(vec3(0.75,0.82,0.81),vec3(0.32,0.57,0.69),pow(h,0.55));gl_FragColor=vec4(color,1.0);}' }));scene.add(sky);
  scene.add(new THREE.HemisphereLight('#f2f1dd','#6c7560',1.5));
  const sun=new THREE.DirectionalLight('#fff0d1',2.1);sun.position.set(-700,1600,400);scene.add(sun);
  const ground=new THREE.Group();ground.position.y=FIELD_ELEVATION;scene.add(ground);
  const terrain=box(ground,[40000,2,40000],[0,-1,0],material('#697b51'));
  terrain.material=addLandscape(ground);
  // Airport remains fixed in world space; only the aircraft moves.
  const airportGrass=box(ground,AIRPORT_GRASS_SHAPE.size,AIRPORT_GRASS_SHAPE.position,material('#7a895c'));
  const runway=box(ground,RUNWAY_SHAPE.size,RUNWAY_SHAPE.position,material('#4c5351'));
  bindRunwaySurfaces(runway,airportGrass);
  const paint=material('#e4e2cb');
  for(const x of [-14.3,14.3])box(ground,[.35,.025,1195],[x,.31,-600],paint);
  for(let z=-80;z>-1150;z-=70)box(ground,[.7,.025,27],[0,.31,z],paint);
  for(const end of [0,-1200]) for(const x of [-11,-8,-5,5,8,11])box(ground,[1.5,.025,24],[x,.31,end+(end===0?-18:18)],paint);
  for(const x of [-8,8])box(ground,[3,.025,30],[x,.31,-180],paint);
  const {texture}=canvasTexture(256,256,c=>{c.fillStyle='#4c5351';c.fillRect(0,0,256,256);c.fillStyle='#e4e2cb';c.font='bold 160px Arial';c.textAlign='center';c.fillText('36',128,184)});
  const number=new THREE.Mesh(new THREE.PlaneGeometry(12,18),new THREE.MeshBasicMaterial({map:texture}));number.rotation.x=-Math.PI/2;number.position.set(0,.32,-55);ground.add(number);
  box(ground,[8,.1,1100],[85,.2,-590],material('#77786b'));
  for(const z of [-170,-650,-1100])box(ground,[85,.1,9],[44,.2,z],material('#77786b'));
  box(ground,[150,.1,240],[165,.2,-650],material('#9b9d8e'));
  for(let i=0;i<5;i++) {const x=180+(i%2)*65,z=-560-Math.floor(i/2)*80;box(ground,[45,9,32],[x,4.5,z],material('#c5c1aa'));box(ground,[47,.7,34],[x,9,z],material('#7e8782'));box(ground,[32,7,.2],[x,3.5,z+16.2],material('#737b72'));}
  // Runway edge lights and a small windsock.
  for(let z=-20;z>-1200;z-=60)for(const x of [-17,17])box(ground,[.35,.55,.35],[x,.4,z],material('#ebdfb8'));
  box(ground,[.1,7,.1],[57,3.5,-70],material('#c5c4ac'));
  const sock=new THREE.Mesh(new THREE.ConeGeometry(.6,3,12),material('#c98752'));sock.rotation.z=Math.PI/2+.15;sock.position.set(58.3,6.8,-70);ground.add(sock);
}
