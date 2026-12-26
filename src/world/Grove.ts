import * as THREE from 'three';
import { texture } from './ProceduralTextures';
import type { IslandLayout } from './IslandGenerator';
import type { TerrainGrid } from './TerrainGrid';

export function plantGrove(parent: THREE.Group, terrain: TerrainGrid, layout: IslandLayout,
    leaves: Record<'pine'|'round'|'blossom', THREE.MeshStandardMaterial[]>) {
  const wind = { value: 0 };
  const dummy = new THREE.Object3D();
  function batch(geo: THREE.BufferGeometry, mat: THREE.Material, count: number, cast = false) {
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.visible = count>0;
    mesh.count = 0;
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return (x:number,y:number,z:number,w:number,h:number,d:number,color?:number) => {
      dummy.position.set(x,y,z);
      dummy.scale.set(w,h,d);
      dummy.updateMatrix();
      if (color !== undefined) mesh.setColorAt(mesh.count,new THREE.Color(color));
      mesh.setMatrixAt(mesh.count++,dummy.matrix);
    };
  }

  // Split the grove into regions so a close camera can cull distant foliage.
  for (const kind of Object.values(leaves)) for (const mat of kind) {
    mat.onBeforeCompile = shader => {
      shader.uniforms.breeze = wind;
      shader.vertexShader = 'uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float phase = breeze*1.35 + dot(instanceMatrix[3].xz,vec2(.6,.32));
        transformed.x += sin(phase)*(.054+.023*position.y);
        transformed.z += cos(phase*.88)*.038;
      `);
    };
  }
  const puff = new THREE.IcosahedronGeometry(1,1);
  for (let gz=0;gz<layout.size;gz+=24) for(let gx=0;gx<layout.size;gx+=24) {
    const local = (t: {gx:number;gz:number})=> t.gx>=gx && t.gx<gx+24 && t.gz>=gz && t.gz<gz+24;
    const trees = layout.treeTiles.filter(local);
    const patch = layout.flowerTiles.filter(local);
    if (!trees.length && !patch.length) continue;
    const count = trees.length;
    const trunk = batch(new THREE.CylinderGeometry(.13,.21,1,8),
      new THREE.MeshStandardMaterial({color:0x965c3d,map:texture('planks'),roughness:.91}),count,true);
    const shade = batch(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
      new THREE.MeshBasicMaterial({map:texture('shadow'),transparent:true,depthWrite:false,opacity:.6}), count);
    for (const kind of ['pine','round','blossom'] as const) {
      const tiles = trees.filter(t=>t.variant===kind);
      if (!tiles.length) continue;
      const [dark, light] = leaves[kind].map(mat => {
        return batch(puff,mat,tiles.length*2,true);
      });
      for (const {gx,gz} of tiles) {
        const cell = terrain.getCell(gx,gz)!;
        cell.blocked = true;
        const {wx:x,wz:z} = terrain.gridToWorld(gx,gz);
        const y = terrain.getSurfaceY(gx,gz);
        const r = 1 + .12*Math.sin(gx*7+gz*9);
        const pine = kind==='pine';
        trunk(x,y+.48,z,r,.96,r);
        shade(x,y+.012,z,1.68,1,1.4);
        dark(x,y+.99,z-.12,.76*r,.51,.66*r);
        dark(x-.32*r,y+1.18,z+.22,.51*r,.46,.48*r);
        light(x+.33*r,y+1.3,z+.17,.51*r,.49,.49*r);
        light(x-.05,y+(pine?1.86:1.64),z-.1,.59*r,pine ? .85 : .53,.56*r);
      }
    }
    const flowers = patch.length*3;
    if (!flowers) continue;
    const stem = batch(new THREE.CylinderGeometry(.012,.018,1,4),new THREE.MeshStandardMaterial({color:0x4a9948}),flowers);
    const petal = batch(new THREE.IcosahedronGeometry(1,0),new THREE.MeshStandardMaterial({roughness:.88}),flowers*2);
    for (const {gx,gz,color} of patch) {
      const {wx,wz} = terrain.gridToWorld(gx,gz);
      const y = terrain.getSurfaceY(gx,gz);
      for(let i=0;i<3;i++){
        const x=wx+.19*Math.cos(i*2.1+gx), z=wz+.19*Math.sin(i*2.1+gx), h=.18+.038*i;
        stem(x,y+h/2,z,1,h,1);
        petal(x,y+h,z,.099,.056,.099,color);
        petal(x,y+h+.047,z,.041,.027,.041,0xffc345);
      }
    }
  }
  return wind;
}
