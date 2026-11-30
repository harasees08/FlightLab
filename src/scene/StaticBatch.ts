import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Bake only immutable meshes; moving controls, hit targets, highlights and live dials retain identity.
export function batchStatic(root:THREE.Group,excluded:THREE.Object3D[]=[]){
  root.updateMatrixWorld(true);const inverse=root.matrixWorld.clone().invert();
  const buckets=new Map<string,THREE.Mesh[]>();
  const visit=(object:THREE.Object3D)=>{
    if(excluded.includes(object))return;
    if(object instanceof THREE.Mesh&&!(object instanceof THREE.InstancedMesh)&&object.visible&&!Array.isArray(object.material)&&object.material.visible&&!object.userData.noBatch){
      const attributes=Object.keys(object.geometry.attributes).sort().join(',');
      const key=[object.material.uuid,object.castShadow,object.receiveShadow,!!object.geometry.index,attributes].join('/');
      const bucket=buckets.get(key)||[];bucket.push(object);buckets.set(key,bucket);
    }
    for(const child of [...object.children])visit(child);
  };visit(root);
  for(const meshes of buckets.values()){
    if(meshes.length<2)continue;
    const geometries=meshes.map(m=>m.geometry.clone().applyMatrix4(inverse.clone().multiply(m.matrixWorld)));
    const merged=mergeGeometries(geometries,false);geometries.forEach(g=>g.dispose());if(!merged)continue;
    const first=meshes[0],batch=new THREE.Mesh(merged,first.material);batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;
    root.add(batch);meshes.forEach(m=>m.removeFromParent());
  }
}
