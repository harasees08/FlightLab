import * as THREE from 'three';
import {AircraftStore,TrainingControl} from '../sim/AircraftStore';
import {CockpitAppearance} from './CockpitAppearance';
export interface Control {
  id: string; group: THREE.Group; name: () => string; action: () => void;
  adjust?: (direction: number) => void; hint: string;
  highlight: THREE.Mesh; target: THREE.Mesh;
}

// Functional registration is independent of the replaceable appearance adapter.
export class Cockpit {
  root:THREE.Group;instruments:CockpitAppearance['instruments'];
  controls:Control[]=[];yokes:THREE.Group[];knobs:Record<string,THREE.Group>;
  flapLever:THREE.Group;fuelHandle:THREE.Group;flapNeedle:THREE.Mesh;beltBadge:THREE.Mesh;
  static async create(store:AircraftStore){return new Cockpit(store,await CockpitAppearance.load())}
  private constructor(private store:AircraftStore,private appearance:CockpitAppearance){
    this.root=appearance.root;this.instruments=appearance.instruments;this.yokes=appearance.yokes;this.knobs=appearance.knobs;
    this.flapLever=appearance.flapLever;this.flapNeedle=appearance.flapNeedle;this.fuelHandle=appearance.fuelHandle;this.beltBadge=appearance.beltBadge;
    const s=()=>this.store.state,{carb,throttle,mixture,fuel:selector,restraint:buckle}=appearance.controls;
    this.addControl('carb',carb,.033,()=>`Carburetor heat · ${s().carbHeat?'ON':'OFF'}`,()=>{s().carbHeat=!s().carbHeat;this.store.log(`Carb heat ${s().carbHeat?'ON':'OFF'}`)},'Click to push / pull');
    this.addControl('throttle',throttle,.033,()=>`Throttle · ${Math.round(s().throttle*100)}%`,()=>this.store.throttle(.05),'Wheel or + / − · click +5%',n=>this.store.throttle(n*.05));
    this.addControl('mixture',mixture,.033,()=>`Mixture · ${s().mixture===1?'RICH':s().mixture===0?'CUT OFF':'LEAN'}`,()=>{s().mixture=s().mixture===1?.65:1;this.store.log(`Mixture ${s().mixture===1?'RICH':'LEAN'}`)},'Click · rich / lean');
    this.addControl('flaps',this.flapLever,.033,()=>`Flaps · ${s().flapPosition.toFixed(0)}° / command ${s().flapCommand}°`,()=>this.store.flaps(s().flapCommand===40?-40:10),'Click next · wheel up retracts',n=>this.store.flaps(-n*10));
    this.addControl('fuel',selector,.082,()=>`Fuel selector · ${s().fuelSelector}`,()=>{const order=['BOTH','RIGHT','OFF','LEFT'] as const;s().fuelSelector=order[(order.indexOf(s().fuelSelector)+1)%4];this.store.log(`Fuel selector ${s().fuelSelector}`)},'Click clockwise · BOTH / RIGHT / OFF / LEFT');
    this.addControl('restraint',buckle,.055,()=>`Seats, belts & harness · ${s().beltSecure?'SECURED':'UNSECURED'}`,()=>{s().beltSecure=!s().beltSecure;s().beltInspected=s().beltSecure;this.store.log(s().beltSecure?'Seat locked · belt latched · shoulder harness secure':'Seatbelt unlatched')},'Click to latch / unlatch');
  }
  addControl(id: string, group: THREE.Group, radius: number, name: () => string, action: () => void, hint: string, adjust?: (n: number) => void) {
    const target = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 12), new THREE.MeshBasicMaterial({ visible: false }));
    group.add(target);
    const highlight = new THREE.Mesh(new THREE.TorusGeometry(radius * .9, .0018, 6, 48), new THREE.MeshBasicMaterial({ color: '#e7c36e', depthTest: true }));
    highlight.position.z = radius * .7; highlight.visible = false; group.add(highlight);
    const record=()=>{if(['restraint','fuel','mixture','carb','flaps'].includes(id))this.store.recordPhysicalInteraction(id as TrainingControl)};
    const control = { id, group, name, action:()=>{action();record()}, adjust:adjust?(n:number)=>{adjust(n);record()}:undefined, hint, target, highlight }; target.userData.control = control; this.controls.push(control); return control;
  }

  update(){this.appearance.update(this.store.state)}
}
