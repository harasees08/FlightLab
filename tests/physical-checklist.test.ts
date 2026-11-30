import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {checklistRowAtUV,createBookletModel,type PrintedCheckRow} from '../src/scene/ChecklistBooklet';

const rows:PrintedCheckRow[]=[{id:'restraint',x:.04,y:.27,width:.92,height:.07},{id:'fuel',x:.04,y:.35,width:.92,height:.07}];
test('page picking accounts for UV inversion and leaves configuration/blank paper non-interactive',()=>{
  assert.equal(checklistRowAtUV(new THREE.Vector2(.5,1-.30),rows),'restraint');
  assert.equal(checklistRowAtUV(new THREE.Vector2(.5,1-.38),rows),'fuel');
  assert.equal(checklistRowAtUV(new THREE.Vector2(.5,1-.77),rows),null);
  assert.equal(checklistRowAtUV(new THREE.Vector2(.01,1-.30),rows),null);
});
test('clicks hit the same printed line while the actual notebook and pilot share aircraft movement',()=>{
  const rig=new THREE.Group(),model=createBookletModel(new THREE.Texture(),.245,.251);rig.add(model.root);
  const pilot=new THREE.Object3D();pilot.position.set(-.22,1.19,-.06);rig.add(pilot);
  const ray=new THREE.Raycaster(),uv=new THREE.Vector2(.5,1-.30);
  for(const [x,y,z,pitch,heading,roll] of [[0,133,2200,0,0,0],[20,80,-600,.1,1.3,.3]]){
    rig.position.set(x,y,z);rig.rotation.set(pitch,heading,roll,'YXZ');rig.updateMatrixWorld(true);
    const target=new THREE.Vector3((uv.x-.5)*.245,(uv.y-.5)*.251,.0032).applyMatrix4(model.root.matrixWorld),origin=pilot.getWorldPosition(new THREE.Vector3());
    ray.set(origin,target.sub(origin).normalize());const hit=ray.intersectObject(model.page,false)[0];assert.ok(hit?.uv);assert.equal(checklistRowAtUV(hit.uv,rows),'restraint');
  }
});
