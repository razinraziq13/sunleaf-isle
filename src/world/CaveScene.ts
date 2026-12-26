import { lagoon } from './Lagoon';
import { texture } from './ProceduralTextures';
import * as THREE from 'three';
import type { GridCoord } from '../types';

export const CAVE_SIZE = 24;

export class CaveScene {
  public readonly group = new THREE.Group();
  public readonly exitLadderTile: GridCoord = { gx: 12, gz: 21 };
  public readonly spawnTile: GridCoord = { gx: 12, gz: 19 };
  public readonly poolRect = { x0: 4, z0: 14, x1: 7, z1: 17 };

  private readonly pool: ReturnType<typeof lagoon>;
  private readonly torchLights: THREE.PointLight[] = [];
  private readonly torchFlames: THREE.Mesh[] = [];
  private readonly crystalMats: THREE.MeshStandardMaterial[] = [];
  public readonly dynamicFloorGroup = new THREE.Group();
  public isRockAt?: (gx: number, gz: number) => boolean;

  constructor() {
    this.group.name = 'CaveScene';
    this.dynamicFloorGroup.name = 'CaveMiningNodes';

    // Warm moody cave lighting (cool slate ambient + warm flickering torches)
    const hemi = new THREE.HemisphereLight(0xa7bbee, 0x925c4e, 1.28);
    this.group.add(hemi);

    const key = new THREE.DirectionalLight(0xefdeff, 0.9);
    key.position.set(8, 16, 10);
    this.group.add(key);

    // 24x24 dark stone floor via InstancedMesh
    const floorGeo = new THREE.BoxGeometry(1, 0.3, 1);
    const floorMat = new THREE.MeshStandardMaterial({ map:texture('earth'), roughness: 0.94, flatShading: true });
    const floorMesh = new THREE.InstancedMesh(floorGeo, floorMat, CAVE_SIZE * CAVE_SIZE);
    floorMesh.receiveShadow = true;
    const dummy = new THREE.Object3D();
    const stoneA = new THREE.Color(0x595974);
    const stoneB = new THREE.Color(0x555370);
    const stoneC = new THREE.Color(0x605f77);
    let idx = 0;
    for (let gz = 0; gz < CAVE_SIZE; gz++) {
      for (let gx = 0; gx < CAVE_SIZE; gx++) {
        if (this.isCavePoolTile(gx, gz)) {
          dummy.position.set(0, -10, 0);
          dummy.scale.set(0.01, 0.01, 0.01);
          dummy.updateMatrix();
          floorMesh.setMatrixAt(idx, dummy.matrix);
          floorMesh.setColorAt(idx, stoneA);
          idx++;
          continue;
        }
        const { wx, wz } = this.gridToWorld(gx, gz);
        dummy.position.set(wx, -0.15, wz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        floorMesh.setMatrixAt(idx, dummy.matrix);
        const pick = (gx * 7 + gz * 13) % 3;
        floorMesh.setColorAt(idx, pick === 0 ? stoneA : pick === 1 ? stoneB : stoneC);
        idx++;
      }
    }
    floorMesh.instanceMatrix.needsUpdate = true;
    if (floorMesh.instanceColor) floorMesh.instanceColor.needsUpdate = true;
    this.group.add(floorMesh);

    // Subterranean Cave Pool (fishable 'cave' biome!)
    const poolCenter = this.gridToWorld((this.poolRect.x0 + this.poolRect.x1) / 2, (this.poolRect.z0 + this.poolRect.z1) / 2);
    const poolW = this.poolRect.x1 - this.poolRect.x0 + 1;
    const poolD = this.poolRect.z1 - this.poolRect.z0 + 1;
    const basin = new THREE.Mesh(
      new THREE.BoxGeometry(poolW + 0.1, 0.5, poolD + 0.1),
      new THREE.MeshStandardMaterial({ color: 0x1a2736, roughness: 0.9 }),
    );
    basin.position.set(poolCenter.wx, -0.58, poolCenter.wz);
    this.group.add(basin);

    const shore = Array.from({length:CAVE_SIZE}, (_,z)=>Array.from({length:CAVE_SIZE},(_,x)=>({
      type: this.isCavePoolTile(x,z) ? 'water' : 'stone',
    })));
    this.pool = lagoon(shore,poolW,poolD);
    this.pool.surface.position.set(poolCenter.wx,-.086,poolCenter.wz);
    this.pool.surface.material.emissive.setHex(0x104655);
    this.pool.sunlight.value = .24;
    this.group.add(this.pool.surface);

    const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),floorMat,28);
    for(let i=0;i<28;i++){
      const a = i%7*.56-1.68;
      const b = i<14 ? -1.96 : 1.96;
      const r = .27 + .06*Math.sin(32*i);
      rocks.setMatrixAt(i,new THREE.Matrix4().makeScale(r,.12+r*.3,r*.94)
        .setPosition(poolCenter.wx+(i%14<7?a:b),.01,poolCenter.wz+(i%14<7?b:a)));
      rocks.setColorAt(i,i%2 ? stoneA : stoneC);
    }
    this.group.add(rocks);

    // Perimeter rocky walls (North, West, East, low South lip so camera sees cleanly inside)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x353740, roughness: 0.96, flatShading: true });
    const half = CAVE_SIZE / 2;
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(CAVE_SIZE + 1.4, 3.6, 1.0), wallMat);
    northWall.position.set(0, 1.8, -half - 0.45);
    const westWall = new THREE.Mesh(new THREE.BoxGeometry(1.0, 3.6, CAVE_SIZE + 1.4), wallMat);
    westWall.position.set(-half - 0.45, 1.8, 0);
    const eastWall = new THREE.Mesh(new THREE.BoxGeometry(1.0, 3.6, CAVE_SIZE + 1.4), wallMat);
    eastWall.position.set(half + 0.45, 1.8, 0);
    const southLip = new THREE.Mesh(new THREE.BoxGeometry(CAVE_SIZE + 1.4, 0.42, 0.8), wallMat);
    southLip.position.set(0, 0.1, half + 0.35);
    this.group.add(northWall, westWall, eastWall, southLip);

    // Decorative glowing crystal clusters along edges
    const crystalCoords: [number, number, number][] = [
      [2, 2, 0xb56ce8], [21, 3, 0x45c77c], [2, 12, 0x6cd0dc], [21, 16, 0xb56ce8],
      [9, 1, 0x6cd0dc], [18, 1, 0xff85c0], [1, 20, 0x45c77c], [22, 21, 0x6cd0dc],
    ];
    for (const [cgx, cgz, col] of crystalCoords) {
      const mat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.72,
        roughness: 0.25,
        flatShading: true,
      });
      this.crystalMats.push(mat);
      const { wx, wz } = this.gridToWorld(cgx, cgz);
      const cl = new THREE.Group();
      cl.position.set(wx, 0, wz);
      for (let i = 0; i < 3; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.18 + i * 0.04, 0.75 + (i === 1 ? 0.35 : 0), 5), mat);
        spike.position.set((i - 1) * 0.24, 0.38, (i % 2) * 0.18);
        spike.rotation.z = (i - 1) * 0.22;
        cl.add(spike);
      }
      this.group.add(cl);
    }

    // 4 Warm Wall Torches illuminating the cave
    const torchPositions: [number, number][] = [
      [5, 3], [18, 3], [4, 19], [19, 19],
    ];
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x6e472c, roughness: 0.9 });
    const flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffab42).multiplyScalar(3.4) });
    for (const [tgx, tgz] of torchPositions) {
      const { wx, wz } = this.gridToWorld(tgx, tgz);
      const tGroup = new THREE.Group();
      tGroup.position.set(wx, 0, wz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.05, 6), poleMat);
      pole.position.y = 0.52;
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 6), flameMat);
      flame.position.y = 1.15;
      const lgt = new THREE.PointLight(0xffa44d, 9.5, 16, 1.3);
      lgt.position.set(0, 1.5, 0);
      this.torchFlames.push(flame);
      this.torchLights.push(lgt);
      tGroup.add(pole, flame, lgt);
      this.group.add(tGroup);
    }

    // Subtle cool glow over the Cave Pool
    const poolGlow = new THREE.PointLight(0x52d6eb, 5.5, 9, 1.4);
    poolGlow.position.set(poolCenter.wx, 1.2, poolCenter.wz);
    this.group.add(poolGlow);

    // Exit Ladder returning to Lookout Cliff outside
    this.buildExitLadder();

    this.group.add(this.dynamicFloorGroup);
  }

  private buildExitLadder(): void {
    const { wx, wz } = this.gridToWorld(this.exitLadderTile.gx, this.exitLadderTile.gz);
    const g = new THREE.Group();
    g.position.set(wx, 0, wz);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x9c683d, roughness: 0.85, flatShading: true });
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.2, 0.1), woodMat);
    railL.position.set(-0.28, 1.1, 0);
    const railR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.2, 0.1), woodMat);
    railR.position.set(0.28, 1.1, 0);
    g.add(railL, railR);
    for (let i = 0; i < 6; i++) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.08), woodMat);
      rung.position.set(0, 0.25 + i * 0.34, 0);
      g.add(rung);
    }
    const base = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.56, 16),
      new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
    );
    base.rotation.x = -Math.PI / 2;
    base.position.y = 0.03;
    g.add(base);
    this.group.add(g);
  }

  public gridToWorld(gx: number, gz: number): { wx: number; wz: number } {
    return {
      wx: gx - CAVE_SIZE / 2 + 0.5,
      wz: gz - CAVE_SIZE / 2 + 0.5,
    };
  }

  public worldToGrid(wx: number, wz: number): GridCoord {
    return {
      gx: Math.floor(wx + CAVE_SIZE / 2),
      gz: Math.floor(wz + CAVE_SIZE / 2),
    };
  }

  public inBounds(gx: number, gz: number): boolean {
    return gx >= 0 && gx < CAVE_SIZE && gz >= 0 && gz < CAVE_SIZE;
  }

  public isCavePoolTile(gx: number, gz: number): boolean {
    return gx >= this.poolRect.x0 && gx <= this.poolRect.x1 && gz >= this.poolRect.z0 && gz <= this.poolRect.z1;
  }

  public isWalkable(wx: number, wz: number): boolean {
    const { gx, gz } = this.worldToGrid(wx, wz);
    if (gx < 1 || gx >= CAVE_SIZE - 1 || gz < 1 || gz >= CAVE_SIZE - 1) return false;
    if (this.isCavePoolTile(gx, gz)) return false;
    if (this.isRockAt?.(gx, gz)) return false;
    return true;
  }

  public isNearExitLadder(wx: number, wz: number): boolean {
    const l = this.gridToWorld(this.exitLadderTile.gx, this.exitLadderTile.gz);
    const dx = wx - l.wx;
    const dz = wz - l.wz;
    return dx * dx + dz * dz <= 1.35 * 1.35;
  }

  public update(elapsed: number): void {
    this.pool.time.value = elapsed;
    for (let i = 0; i < this.torchLights.length; i++) {
      const f = Math.sin(elapsed * 9.5 + i * 1.7) * 0.8 + Math.cos(elapsed * 15.2 + i) * 0.4;
      this.torchLights[i].intensity = 9.5 + f;
      this.torchFlames[i].scale.set(1 + f * 0.08, 1 + f * 0.14, 1 + f * 0.08);
    }
    for (let i = 0; i < this.crystalMats.length; i++) {
      this.crystalMats[i].emissiveIntensity = 0.58 + Math.sin(elapsed * 2.4 + i) * 0.18;
    }
  }
}
