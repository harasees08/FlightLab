import * as THREE from 'three';
import { FIELD_ELEVATION } from '../sim/AircraftStore';

// The existing scene geometry, shared with collision checks; no visual changes.
export const RUNWAY_SHAPE = { size: [30, .15, 1200], position: [0, .22, -600] };
export const AIRPORT_GRASS_SHAPE = { size: [140, .1, 1500], position: [0, .12, -600] };
const EDGE_TOLERANCE = .00001; // 0.01 mm in world meters.
function defaultSurface(shape: typeof RUNWAY_SHAPE) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...shape.size as [number, number, number]));
  mesh.position.set(...shape.position as [number, number, number]); mesh.position.y += FIELD_ELEVATION;
  return mesh;
}
// Defaults let headless physics tests use the same geometry before a scene is built.
let runway: THREE.Mesh = defaultSurface(RUNWAY_SHAPE), grass: THREE.Mesh = defaultSurface(AIRPORT_GRASS_SHAPE);
export function bindRunwaySurfaces(runwayMesh: THREE.Mesh, grassMesh: THREE.Mesh) {
  const previous = { runway, grass }; runway = runwayMesh; grass = grassMesh;
  return () => { runway = previous.runway; grass = previous.grass; };
}
function locate(mesh: THREE.Mesh, x: number, z: number) {
  mesh.updateWorldMatrix(true, false);
  mesh.geometry.computeBoundingBox(); const bounds = mesh.geometry.boundingBox!;
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -bounds.max.y).applyMatrix4(mesh.matrixWorld);
  const surfaceY = -(plane.normal.x * x + plane.normal.z * z + plane.constant) / plane.normal.y;
  const point = mesh.worldToLocal(new THREE.Vector3(x, surfaceY, z));
  const scale = new THREE.Vector3().setFromMatrixScale(mesh.matrixWorld);
  const forward = new THREE.Vector3(0, 0, -1).transformDirection(mesh.matrixWorld);
  return {
    inside: point.x >= bounds.min.x - EDGE_TOLERANCE / scale.x && point.x <= bounds.max.x + EDGE_TOLERANCE / scale.x &&
      point.z >= bounds.min.z - EDGE_TOLERANCE / scale.z && point.z <= bounds.max.z + EDGE_TOLERANCE / scale.z,
    surfaceY, heading: Math.atan2(forward.x, -forward.z),
    centerline: (point.x - (bounds.min.x + bounds.max.x) / 2) * scale.x,
    fromThreshold: (bounds.max.z - point.z) * scale.z, toRunwayEnd: (point.z - bounds.min.z) * scale.z,
    leftClearance: (point.x - bounds.min.x) * scale.x, rightClearance: (bounds.max.x - point.x) * scale.x,
  };
}
export const runwayLocation = (x: number, z: number) => locate(runway, x, z);
export function runwayFrame() {
  runway.updateWorldMatrix(true, false); runway.geometry.computeBoundingBox();
  const b = runway.geometry.boundingBox!, cx = (b.min.x + b.max.x) / 2;
  const threshold = runway.localToWorld(new THREE.Vector3(cx, b.max.y, b.max.z));
  const end = runway.localToWorld(new THREE.Vector3(cx, b.max.y, b.min.z));
  const center = threshold.clone().add(end).multiplyScalar(.5);
  const scale = new THREE.Vector3().setFromMatrixScale(runway.matrixWorld);
  return { heading: runwayLocation(center.x, center.z).heading, halfWidth: (b.max.x - b.min.x) * scale.x / 2,
    surfaceY: center.y, thresholdZ: threshold.z, endZ: end.z };
}
export function landingSurfaceY(x: number, z: number) {
  const r = runwayLocation(x, z); if (r.inside) return r.surfaceY;
  const g = locate(grass, x, z); return g.inside ? g.surfaceY : FIELD_ELEVATION;
}
