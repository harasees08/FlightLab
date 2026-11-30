import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Render-only setup shared by the application and browser regression fixture.
export function configurePresentation(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const generator=new THREE.PMREMGenerator(renderer), room=new RoomEnvironment();
  scene.environment=generator.fromScene(room,.04).texture;
  scene.environmentIntensity=.23;
  room.dispose();generator.dispose();
}
