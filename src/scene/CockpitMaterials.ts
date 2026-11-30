import * as THREE from 'three';

// Small local maps derived from the licensed diffuse atlases; no extra network or giant texture sets.
export class CockpitMaterials {
  private maps=new Map<string,{normal:THREE.DataTexture;roughness:THREE.DataTexture}>();
  private materials=new Map<string,THREE.Material>();
  surface(original:THREE.MeshStandardMaterial,name:string){
    const category=/bolts|Mount|chassis.*metal/i.test(name)?'hardware':/yoke|Throttle|Mixture|CarbHeat|TrimWheel/i.test(name)?'handled':/pilotseat|doorint|chassis|carpet|backseat/i.test(name)?'cabin':'panel';
    // AC3D splits identical painted surfaces into named materials. Share their runtime finish.
    const finish=category==='cabin'?'cabin':category==='hardware'?'hardware':'paint';
    const key=[original.map?.uuid||original.color.getHex(),finish,original.transparent,original.opacity,name.startsWith('pedals:')].join('/');if(this.materials.has(key))return this.materials.get(key)!;
    const mat=original.clone();mat.color.set('#e1ddd3');mat.roughness=category==='cabin'?.91:category==='hardware'?.4:.77;mat.metalness=category==='hardware'?.45:.03;mat.side=THREE.DoubleSide;
    if(name.startsWith('pedals:')){mat.color.set('#676d63');mat.metalness=.35;mat.roughness=.65}
    if(original.map){
      original.map.anisotropy=4;
      let maps=this.maps.get(original.map.uuid);
      if(!maps){
        const size=512,canvas=document.createElement('canvas');canvas.width=canvas.height=size;const c=canvas.getContext('2d',{willReadFrequently:true})!;c.drawImage(original.map.image,0,0,size,size);const pixels=c.getImageData(0,0,size,size).data,heights=new Float32Array(size*size);
        for(let i=0;i<heights.length;i++)heights[i]=(pixels[i*4]*.21+pixels[i*4+1]*.72+pixels[i*4+2]*.07)/255;
        const normal=new Uint8Array(size*size*4),rough=new Uint8Array(size*size*4);
        for(let y=0;y<size;y++)for(let x=0;x<size;x++){
          const i=y*size+x,dx=heights[y*size+(x+1)%size]-heights[y*size+(x+size-1)%size],dy=heights[((y+1)%size)*size+x]-heights[((y+size-1)%size)*size+x];
          const nx=-dx*.65,ny=dy*.65,inv=1/Math.sqrt(nx*nx+ny*ny+1);normal.set([(nx*inv*.5+.5)*255,(ny*inv*.5+.5)*255,(inv*.5+.5)*255,255],i*4);
          const r=205+Math.round(heights[i]*35);rough.set([r,r,r,255],i*4);
        }
        const n=new THREE.DataTexture(normal,size,size),r=new THREE.DataTexture(rough,size,size);for(const t of [n,r]){t.flipY=false;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true}maps={normal:n,roughness:r};this.maps.set(original.map.uuid,maps);
      }
      mat.normalMap=maps.normal;mat.normalScale.set(category==='cabin'?.25:.14,category==='cabin'?.25:.14);mat.roughnessMap=maps.roughness;
    }
    this.materials.set(key,mat);return mat;
  }
}
