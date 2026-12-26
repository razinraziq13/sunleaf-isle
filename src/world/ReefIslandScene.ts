import { buildBoat } from './BuildingModels';
import { lagoon } from './Lagoon';
import { texture, groundShadow } from './ProceduralTextures';
import * as THREE from 'three';
import type { GridCoord, SaveState } from '../types';

export const REEF_SIZE = 32;

interface PalmEntry {
  group: THREE.Group;
  coconutsMesh: THREE.Group;
  hasCoconut: boolean;
  wobble: number;
  wx: number;
  wz: number;
}

interface PearlEntry {
  mesh: THREE.Mesh;
  collected: boolean;
  wx: number;
  wz: number;
}

export class ReefIslandScene {
  public readonly group = new THREE.Group();
  public readonly spawnTile: GridCoord = { gx: 16, gz: 8 };
  public readonly returnBoatTile: GridCoord = { gx: 16, gz: 5 };
  public readonly shrineTile: GridCoord = { gx: 16, gz: 17 };

  private readonly water: ReturnType<typeof lagoon>;
  private readonly shrineRuneMat: THREE.MeshStandardMaterial;
  private readonly palms: PalmEntry[] = [];
  private readonly pearls: PearlEntry[] = [];
  private readonly tileTypes: ('water' | 'sand' | 'grass')[][] = [];

  constructor() {
    this.group.name = 'ReefIslandScene';

    // Bright tropical reef lighting
    const hemi = new THREE.HemisphereLight(0xbef5ff, 0xf2d99b, 1.35);
    this.group.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff8e0, 1.9);
    sun.position.set(16, 28, 14);
    this.group.add(sun);

    // 32x32 island tiles
    const capGeo = new THREE.BoxGeometry(1, 0.34, 1);
    const sandMat = new THREE.MeshStandardMaterial({ map:texture('sand'), color: 0xf7e3b2, roughness: 0.88, flatShading: true });
    const grassMat = new THREE.MeshStandardMaterial({ map:texture('grass'), color: 0x62cc7e, roughness: 0.84, flatShading: true });
    const sandPositions: [number, number][] = [];
    const grassPositions: [number, number][] = [];

    for (let gz = 0; gz < REEF_SIZE; gz++) {
      const row: ('water' | 'sand' | 'grass')[] = [];
      for (let gx = 0; gx < REEF_SIZE; gx++) {
        const dx = (gx - 15.5) / 10.2;
        const dz = (gz - 15.5) / 10.0;
        const d = dx * dx + dz * dz;
        if (d <= 0.56) {
          row.push('grass');
          grassPositions.push([gx, gz]);
        } else if (d <= 1.0) {
          row.push('sand');
          sandPositions.push([gx, gz]);
        } else {
          row.push('water');
        }
      }
      this.tileTypes.push(row);
    }

    this.water = lagoon(this.tileTypes.map(row=>row.map(type=>({type}))));
    this.water.surface.position.y = -.14;
    this.group.add(this.water.surface);
    const dummy = new THREE.Object3D();
    const sandMesh = new THREE.InstancedMesh(capGeo, sandMat, sandPositions.length);
    sandPositions.forEach(([gx, gz], i) => {
      const { wx, wz } = this.gridToWorld(gx, gz);
      dummy.position.set(wx, -0.08, wz);
      dummy.updateMatrix();
      sandMesh.setMatrixAt(i, dummy.matrix);
    });
    sandMesh.instanceMatrix.needsUpdate = true;
    this.group.add(sandMesh);

    const grassMesh = new THREE.InstancedMesh(capGeo, grassMat, grassPositions.length);
    grassPositions.forEach(([gx, gz], i) => {
      const { wx, wz } = this.gridToWorld(gx, gz);
      dummy.position.set(wx, 0.04, wz);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(i, dummy.matrix);
    });
    grassMesh.instanceMatrix.needsUpdate = true;
    this.group.add(grassMesh);

    // Return Sailboat moored at north shore
    const dock = this.gridToWorld(this.returnBoatTile.gx, this.returnBoatTile.gz);
    const boat = buildBoat(true);
    boat.position.set(dock.wx,.06,dock.wz);
    this.group.add(boat);

    // 6 Palm Trees with shakeable Coconuts
    const palmSpots: [number, number][] = [
      [11, 11], [21, 11], [10, 18], [22, 18], [12, 22], [20, 22],
    ];
    for (const [gx, gz] of palmSpots) {
      this.buildPalm(gx, gz);
    }

    // 5 Glowing Pearl Shells along sandy shore
    const pearlSpots: [number, number][] = [
      [8, 15], [24, 15], [12, 24], [20, 24], [16, 25],
    ];
    const pearlMat = new THREE.MeshStandardMaterial({
      color: 0xf7e6ff,
      emissive: 0xd99cff,
      emissiveIntensity: 0.72,
      roughness: 0.2,
      flatShading: true,
    });
    for (const [gx, gz] of pearlSpots) {
      const w = this.gridToWorld(gx, gz);
      const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), pearlMat);
      mesh.position.set(w.wx, 0.24, w.wz);
      this.group.add(mesh);
      this.pearls.push({ mesh, collected: false, wx: w.wx, wz: w.wz });
    }

    // Ancient Shrine in the center (daily blessing!)
    const sw = this.gridToWorld(this.shrineTile.gx, this.shrineTile.gz);
    const shrine = new THREE.Group();
    shrine.position.set(sw.wx, 0.2, sw.wz);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xaab0b5, roughness: 0.85, flatShading: true });
    this.shrineRuneMat = new THREE.MeshStandardMaterial({
      color: 0x62f5eb,
      emissive: 0x36e0d5,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.5), stoneMat);
    base.position.y = 0.22;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.65, 0.65), stoneMat);
    pillar.position.y = 1.25;
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), this.shrineRuneMat);
    crystal.position.y = 2.45;
    shrine.add(base, pillar, crystal);
    this.group.add(shrine);
  }

  private buildPalm(gx: number, gz: number): void {
    const w = this.gridToWorld(gx, gz);
    const g = new THREE.Group();
    g.position.set(w.wx, .21, w.wz);
    groundShadow(g,1.8,1.65);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x9c6e46, roughness: 0.9, flatShading: true });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x338752, roughness: 0.86, flatShading: true });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.35, 6), trunkMat);
    trunk.position.y = 1.15;
    trunk.rotation.z = 0.08;
    g.add(trunk);

    const leafTip = new THREE.MeshStandardMaterial({color:0x79bd59,roughness:.9,side:THREE.DoubleSide});
    leafMat.side = THREE.DoubleSide;
    const blade = new THREE.BufferGeometry();
    blade.setAttribute('position',new THREE.Float32BufferAttribute([
      0,0,0, .53,.24,-.24, .6,.32,0, .53,.24,.24, 1.04,.09,-.18, 1.13,.16,0, 1.04,.09,.18, 1.51,-.35,0
    ],3));
    blade.setIndex([0,1,2,0,2,3,1,4,5,1,5,2,2,5,6,2,6,3,4,7,5,5,7,6]);
    blade.computeVertexNormals();
    for (let i=0;i<9;i++) {
      const frond = new THREE.Mesh(blade,i%2 ? leafTip : leafMat);
      frond.position.set(-.09,2.25,0);
      frond.rotation.y = i*Math.PI*2/9;
      frond.rotation.z = i%2 ? .16 : -.12;
      g.add(frond);
    }

    const coconutsMesh = new THREE.Group();
    const cocoMat = new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.85 });
    for (let i = 0; i < 2; i++) {
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.15, 7, 6), cocoMat);
      c.position.set(i === 0 ? -0.18 : 0.2, 2.02, i === 0 ? 0.18 : -0.14);
      coconutsMesh.add(c);
    }
    g.add(coconutsMesh);
    this.group.add(g);
    this.palms.push({ group: g, coconutsMesh, hasCoconut: true, wobble: 0, wx: w.wx, wz: w.wz });
  }

  public serializeHarvest(): SaveState['reefHarvest'] {
    return {
      palms: this.palms.map(p => !p.hasCoconut),
      pearls: this.pearls.map(p => p.collected),
    };
  }

  public resetDailySpawns(harvest?: SaveState['reefHarvest']): void {
    this.palms.forEach((p, i) => {
      p.hasCoconut = !harvest?.palms[i];
      p.coconutsMesh.visible = p.hasCoconut;
    });
    this.pearls.forEach((p, i) => {
      p.collected = harvest?.pearls[i] ?? false;
      p.mesh.visible = !p.collected;
    });
  }

  public shakeNearestPalm(pos: THREE.Vector3): THREE.Vector3 | null {
    for (const p of this.palms) {
      if (!p.hasCoconut) continue;
      if (Math.hypot(pos.x - p.wx, pos.z - p.wz) <= 2.2) {
        p.hasCoconut = false;
        p.coconutsMesh.visible = false;
        p.wobble = 1.0;
        return new THREE.Vector3(p.wx, 1.5, p.wz);
      }
    }
    return null;
  }

  public collectNearestPearl(pos: THREE.Vector3): THREE.Vector3 | null {
    for (const pe of this.pearls) {
      if (pe.collected) continue;
      if (Math.hypot(pos.x - pe.wx, pos.z - pe.wz) <= 1.7) {
        pe.collected = true;
        pe.mesh.visible = false;
        return new THREE.Vector3(pe.wx, 0.7, pe.wz);
      }
    }
    return null;
  }

  public gridToWorld(gx: number, gz: number): { wx: number; wz: number } {
    return { wx: gx - REEF_SIZE / 2 + 0.5, wz: gz - REEF_SIZE / 2 + 0.5 };
  }

  public worldToGrid(wx: number, wz: number): GridCoord {
    return { gx: Math.floor(wx + REEF_SIZE / 2), gz: Math.floor(wz + REEF_SIZE / 2) };
  }

  public inBounds(gx: number, gz: number): boolean {
    return gx >= 0 && gx < REEF_SIZE && gz >= 0 && gz < REEF_SIZE;
  }

  public isWaterTile(gx: number, gz: number): boolean {
    return this.tileTypes[gz]?.[gx] === 'water';
  }

  public groundY(wx:number,wz:number) {
    const {gx,gz} = this.worldToGrid(wx,wz);
    return this.tileTypes[gz]?.[gx] === 'grass' ? .21 : .09;
  }

  public isWalkable(wx: number, wz: number): boolean {
    const { gx, gz } = this.worldToGrid(wx, wz);
    const t = this.tileTypes[gz]?.[gx];
    if (!t || t === 'water') return false;
    if (gx === this.shrineTile.gx && gz === this.shrineTile.gz) return false;
    return true;
  }

  public isNearReturnBoat(wx: number, wz: number): boolean {
    const b = this.gridToWorld(this.returnBoatTile.gx, this.returnBoatTile.gz);
    return Math.hypot(wx - b.wx, wz - b.wz) <= 2.9;
  }

  public isNearShrine(wx: number, wz: number): boolean {
    const s = this.gridToWorld(this.shrineTile.gx, this.shrineTile.gz);
    return Math.hypot(wx - s.wx, wz - s.wz) <= 2.2;
  }

  public update(dt: number, elapsed: number): void {
    this.water.time.value = elapsed;
    this.shrineRuneMat.emissiveIntensity = 0.72 + Math.sin(elapsed * 3.0) * 0.28;
    for (const p of this.palms) {
      if (p.wobble > 0) {
        p.wobble = Math.max(0, p.wobble - dt * 3.2);
        p.group.rotation.z = Math.sin(p.wobble * Math.PI * 5) * p.wobble * 0.14;
      } else {
        p.group.rotation.z = Math.sin(elapsed * 1.1 + p.wx) * 0.02;
      }
    }
    for (const pe of this.pearls) {
      if (!pe.collected) {
        pe.mesh.position.y = 0.24 + Math.sin(elapsed * 2.8 + pe.wx) * 0.05;
        pe.mesh.rotation.y = elapsed * 1.2;
      }
    }
  }
}
