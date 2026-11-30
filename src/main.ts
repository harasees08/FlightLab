import * as THREE from 'three';
import './style.css';
import { configurePresentation } from './scene/Presentation';
import { AircraftStore } from './sim/AircraftStore';
import { stepFlight } from './sim/FlightPhysics';
import { Cockpit } from './scene/Cockpit';
import { buildWorld } from './scene/WorldScene';
import { PilotCamera } from './input/PilotCamera';
import { FlightInput } from './input/FlightInput';
import { InteractionSystem } from './input/InteractionSystem';
import { SimulationUI } from './ui/SimulationUI';
import { RadioQuiz } from './ui/RadioQuiz';
import { StallHorn } from './audio/StallHorn';
import {ChecklistBooklet} from './scene/ChecklistBooklet';

async function start(){
  const app=document.querySelector<HTMLElement>('#app')!;
  const loading=document.createElement('div');loading.className='cockpit-loading';loading.textContent='Loading cockpit…';app.append(loading);
  // Keep depth precision from cockpit centimeters to the distant runway's layered surfaces.
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',logarithmicDepthBuffer:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(innerWidth,innerHeight);
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
  renderer.domElement.setAttribute('aria-label','Interactive Cessna 172N cockpit. Right-drag to look, click highlighted controls.');
  renderer.domElement.tabIndex=0;app.append(renderer.domElement);
  const scene=new THREE.Scene();configurePresentation(renderer,scene);buildWorld(scene);
  const store=new AircraftStore(),aircraft=new THREE.Group();scene.add(aircraft);
  const cockpit=await Cockpit.create(store);aircraft.add(cockpit.root);loading.remove();
  const pilot=new PilotCamera(renderer.domElement,aircraft);
  const horn=new StallHorn();
  let input:FlightInput;let accumulator=0;
  const reset=()=>{horn.stop();store.reset();input?.clear();pilot.recenter();accumulator=0;store.log('Configuration challenge reset · secure the belt in the paused cockpit.');};
  const quiz=new RadioQuiz(store,pilot,()=>input?.clear());
  const ui=new SimulationUI(store,pilot,reset,()=>quiz.active);
  const booklet=new ChecklistBooklet(ui.el('checklist'),id=>store.verify(id));cockpit.root.add(booklet.root);ui.attachPhysicalChecklist(booklet);
  input=new FlightInput(store,reset,()=>ui.pause(),()=>ui.toggleChecklist(),()=>pilot.recenter());
  const interaction=new InteractionSystem(renderer.domElement,pilot,cockpit,ui.el('tooltip'),booklet);
  // Intrinsic Y-X-Z rotations: heading is clockwise from north, positive roll is right bank.
  aircraft.rotation.order='YXZ';
  let last=performance.now(),instrumentTimer=0,uiTimer=0,reportAt=last,frames=0;
  function animate(now:number){
    const elapsed=Math.min((now-last)/1000,.1);last=now;accumulator+=elapsed;
    quiz.update();
    while(accumulator>=1/120){input.update(1/120);stepFlight(store.state,1/120);store.invalidateChecks();quiz.update();accumulator-=1/120;}
    interaction.enabled=!quiz.active;
    const s=store.state;aircraft.position.set(s.x,s.y,s.z);aircraft.rotation.set(s.pitch,-s.heading,-s.roll,'YXZ');
    pilot.update();cockpit.update();aircraft.updateMatrixWorld(true);interaction.update();horn.update(s);
    instrumentTimer+=elapsed;uiTimer+=elapsed;
    if(instrumentTimer>=1/24){cockpit.instruments.update(s);instrumentTimer=0;}
    if(uiTimer>=.1){ui.update();uiTimer=0;}
    renderer.render(scene,pilot.camera);frames++;
    // Inspectable rendering diagnostics, with no extra cockpit HUD.
    if(now-reportAt>=1000){ui.root.dataset.fps=(frames*1000/(now-reportAt)).toFixed(1);ui.root.dataset.drawCalls=String(renderer.info.render.calls);ui.root.dataset.triangles=String(renderer.info.render.triangles);frames=0;reportAt=now;}
    requestAnimationFrame(animate);
  }
  cockpit.instruments.update(store.state);ui.update();requestAnimationFrame(animate);
  window.addEventListener('resize',()=>{pilot.camera.aspect=innerWidth/innerHeight;pilot.camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
  document.addEventListener('visibilitychange',()=>{last=performance.now();accumulator=0;if(document.hidden&&!store.state.finished){store.state.paused=true;input.clear();}});
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();horn.stop();store.state.paused=true;store.log('Graphics context lost. Reload the page to recover.');ui.update()});
}
start().catch(error=>{console.error(error);document.querySelector('#app')!.innerHTML='<div class="fatal"><h1>FlightLab needs WebGL</h1><p>The 3D cockpit could not start. Enable hardware acceleration in a desktop browser, then reload.</p><button onclick="location.reload()">Reload</button></div>';});
