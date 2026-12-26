import { groundShadow } from '../world/ProceduralTextures';
import * as THREE from 'three';
import type { GridCoord } from '../types';
import type { TerrainGrid } from './TerrainGrid';

interface ChickenEntity {
  kind: 'chicken' | 'duck' | 'bunny';
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  pos: THREE.Vector3;
  target: THREE.Vector3;
  waitTimer: number;
  hopAnim: number;
  facing: number;
  phase: number;
}

interface EggEntry {
  gx: number;
  gz: number;
  mesh: THREE.Mesh;
}

export class ChickenCoop {
  public readonly group = new THREE.Group();
  public isBuilt = false;

  private readonly terrain: TerrainGrid;
  private readonly anchor: GridCoord;
  private readonly coopTiles: GridCoord[];
  private readonly chickens: ChickenEntity[] = [];
  private readonly eggs = new Map<string, EggEntry>();
  private readonly eggGeo = new THREE.SphereGeometry(0.15, 8, 8);
  private readonly eggMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.4, flatShading: true });

  constructor(terrain: TerrainGrid, anchor: GridCoord, coopTiles: GridCoord[]) {
    this.terrain = terrain;
    this.anchor = anchor;
    this.coopTiles = coopTiles;
    this.group.name = 'ChickenCoop';
  }

  public build(existingEggs?: GridCoord[]): void {
    if (this.isBuilt) return;
    this.isBuilt = true;

    for (const t of this.coopTiles) {
      const c = this.terrain.getCell(t.gx, t.gz);
      if (c) c.blocked = true;
    }

    const w0 = this.terrain.gridToWorld(this.anchor.gx, this.anchor.gz);
    const w1 = this.terrain.gridToWorld(this.anchor.gx + 1, this.anchor.gz + 1);
    const cx = (w0.wx + w1.wx) / 2;
    const cz = (w0.wz + w1.wz) / 2;
    const baseY = this.terrain.getSurfaceY(this.anchor.gx, this.anchor.gz);

    const g = new THREE.Group();
    g.position.set(cx, baseY, cz);

    const woodMat = new THREE.MeshStandardMaterial({ color: 0xc99661, roughness: 0.85, flatShading: true });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x7c4e2d, roughness: 0.88, flatShading: true });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xc95b4e, roughness: 0.8, flatShading: true });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.0, 1.48), woodMat);
    body.position.y = 0.5;
    body.castShadow = true;
    body.receiveShadow = true;

    const roofShape = new THREE.Shape();
    roofShape.moveTo(-1.05, 0);
    roofShape.lineTo(1.05, 0);
    roofShape.lineTo(0, 0.72);
    roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 1.78, bevelEnabled: false });
    roofGeo.translate(0, 0, -0.89);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.set(0, 0.98, 0);
    roof.castShadow = true;

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.08), new THREE.MeshBasicMaterial({ color: 0x2c1d14 }));
    door.position.set(0, 0.28, 0.74);
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.6), trimMat);
    ramp.position.set(0, 0.08, 0.98);
    ramp.rotation.x = 0.25;

    g.add(body, roof, door, ramp);
    this.group.add(g);

    // Spawn 3 adorable blocky chickens!
    const colors = [0xfff9ee, 0xf7e3b5, 0xe8b878];
    const starts: [number, number][] = [
      [this.anchor.gx, this.anchor.gz + 2],
      [this.anchor.gx + 1, this.anchor.gz + 2],
      [this.anchor.gx + 2, this.anchor.gz + 1],
    ];
    for (let i = 0; i < 3; i++) {
      this.spawnChicken(colors[i], starts[i][0], starts[i][1], i * 1.9);
    }

    if (existingEggs && existingEggs.length > 0) {
      this.spawnMorningEggs(existingEggs);
    }
  }

  private spawnChicken(bodyColor: number, gx: number, gz: number, phase: number): void {
    const cg = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.8, flatShading: true });
    const combMat = new THREE.MeshStandardMaterial({ color: 0xe64848, roughness: 0.7 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf5a623, roughness: 0.6 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.44), bodyMat);
    body.position.y = 0.22;
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), bodyMat);
    head.position.set(0, 0.44, 0.16);
    head.castShadow = true;
    const comb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.16), combMat);
    comb.position.set(0, 0.59, 0.16);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.12, 4), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.42, 0.32);

    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.24), bodyMat);
    wingL.position.set(-0.21, 0.24, 0);
    const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.24), bodyMat);
    wingR.position.set(0.21, 0.24, 0);

    groundShadow(cg,.74,.7);
    cg.add(body, head, comb, beak, wingL, wingR);
    const { wx, wz } = this.terrain.gridToWorld(gx, gz);
    const y = this.terrain.getSurfaceY(gx, gz);
    const pos = new THREE.Vector3(wx, y, wz);
    cg.position.copy(pos);
    this.group.add(cg);

    this.chickens.push({
      kind: 'chicken',
      group: cg,
      wingL,
      wingR,
      pos,
      target: pos.clone(),
      waitTimer: 0.6 + Math.random() * 2.0,
      hopAnim: 0,
      facing: 0,
      phase,
    });
  }

  public spawnMorningEggs(existing?: GridCoord[]): void {
    if (!this.isBuilt) return;
    // Clear old meshes
    for (const e of this.eggs.values()) {
      this.group.remove(e.mesh);
    }
    this.eggs.clear();

    const coords: GridCoord[] =
      existing && existing.length > 0
        ? existing
        : [
            { gx: this.anchor.gx, gz: this.anchor.gz + 2 },
            { gx: this.anchor.gx + 1, gz: this.anchor.gz + 3 },
            ...(Math.random() < 0.7 ? [{ gx: this.anchor.gx + 2, gz: this.anchor.gz + 2 }] : []),
          ];

    for (const c of coords) {
      const key = `${c.gx},${c.gz}`;
      if (this.eggs.has(key)) continue;
      const { wx, wz } = this.terrain.gridToWorld(c.gx, c.gz);
      const y = this.terrain.getSurfaceY(c.gx, c.gz);
      const mesh = new THREE.Mesh(this.eggGeo, this.eggMat);
      mesh.scale.set(0.9, 1.25, 0.9);
      mesh.position.set(wx, y + 0.16, wz);
      mesh.castShadow = true;
      this.group.add(mesh);
      this.eggs.set(key, { gx: c.gx, gz: c.gz, mesh });
    }
  }

  public collectEggNear(pos: THREE.Vector3): THREE.Vector3 | null {
    for (const [key, entry] of this.eggs.entries()) {
      const dx = pos.x - entry.mesh.position.x;
      const dz = pos.z - entry.mesh.position.z;
      if (dx * dx + dz * dz <= 1.35 * 1.35) {
        const out = entry.mesh.position.clone();
        this.group.remove(entry.mesh);
        this.eggs.delete(key);
        return out;
      }
    }
    return null;
  }

  public addExtraSpecies(ducks: number, bunnies: number): void {
    if (!this.isBuilt) return;
    const haveDucks = this.chickens.filter((c) => c.kind === 'duck').length;
    const haveBunnies = this.chickens.filter((c) => c.kind === 'bunny').length;
    for (let i = haveDucks; i < ducks; i++) this.spawnExtraCoopAnimal('duck', i);
    for (let i = haveBunnies; i < bunnies; i++) this.spawnExtraCoopAnimal('bunny', i);
  }

  private spawnExtraCoopAnimal(kind: 'duck' | 'bunny', idx: number): void {
    const g = new THREE.Group();
    const isDuck = kind === 'duck';
    const bodyMat = new THREE.MeshStandardMaterial({
      color: isDuck ? 0xfbf8ee : 0xfff5fa,
      roughness: isDuck ? 0.65 : 0.92,
      flatShading: true,
    });
    const accentMat = new THREE.MeshStandardMaterial({ color: isDuck ? 0xf4a236 : 0xffb3c6, roughness: 0.72 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(isDuck ? 0.36 : 0.34, 0.28, isDuck ? 0.44 : 0.4), bodyMat);
    body.position.y = 0.22;
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(isDuck ? 0.16 : 0.17, 8, 7), bodyMat);
    head.position.set(0, 0.42, 0.16);
    if (isDuck) {
      const bill = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.14), accentMat);
      bill.position.set(0, 0.39, 0.32);
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.28), bodyMat);
      wingL.position.set(-0.2, 0.24, 0);
      const wingR = wingL.clone();
      wingR.position.x = 0.2;
      g.add(body, head, bill, wingL, wingR);
      const gx = this.anchor.gx + 1 + (idx % 3);
      const gz = this.anchor.gz + 3 + (idx % 2);
      const w = this.terrain.gridToWorld(gx, gz);
      const pos = new THREE.Vector3(w.wx, this.terrain.getSurfaceY(gx, gz), w.wz);
      g.position.copy(pos);
      groundShadow(g, 0.65, 0.65);
      this.group.add(g);
      this.chickens.push({ kind: 'duck', group: g, wingL, wingR, pos, target: pos.clone(), waitTimer: 2, hopAnim: 0, facing: 0, phase: idx * 1.7 + 0.5 });
    } else {
      const earL = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.18, 4, 6), bodyMat);
      earL.position.set(-0.07, 0.63, 0.14);
      const earR = earL.clone();
      earR.position.x = 0.07;
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), bodyMat);
      tail.position.set(0, 0.22, -0.22);
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), bodyMat);
      const wingR = wingL.clone();
      g.add(body, head, earL, earR, tail, wingL, wingR);
      const gx = this.anchor.gx + (idx % 3);
      const gz = this.anchor.gz + 4;
      const w = this.terrain.gridToWorld(gx, gz);
      const pos = new THREE.Vector3(w.wx, this.terrain.getSurfaceY(gx, gz), w.wz);
      g.position.copy(pos);
      groundShadow(g, 0.6, 0.6);
      this.group.add(g);
      this.chickens.push({ kind: 'bunny', group: g, wingL, wingR, pos, target: pos.clone(), waitTimer: 1.5, hopAnim: 0, facing: 0, phase: idx * 2.1 + 1.0 });
    }
  }

  public petNearest(pos: THREE.Vector3): THREE.Vector3 | null {
    for (const ch of this.chickens) {
      const dx = pos.x - ch.pos.x;
      const dz = pos.z - ch.pos.z;
      if (dx * dx + dz * dz <= 1.8 * 1.8) {
        ch.hopAnim = 1.0;
        return ch.pos.clone().add(new THREE.Vector3(0, 0.7, 0));
      }
    }
    return null;
  }

  public serializeEggs(): GridCoord[] {
    return Array.from(this.eggs.values()).map((e) => ({ gx: e.gx, gz: e.gz }));
  }

  public update(dt: number, elapsed: number): void {
    if (!this.isBuilt) return;
    for (const e of this.eggs.values()) {
      e.mesh.rotation.y = elapsed * 0.6;
    }
    for (const ch of this.chickens) {
      const dist = ch.pos.distanceTo(ch.target);
      if (dist > 0.08) {
        const dirX = (ch.target.x - ch.pos.x) / dist;
        const dirZ = (ch.target.z - ch.pos.z) / dist;
        const step = Math.min(dist, dt * 1.05);
        ch.pos.x += dirX * step;
        ch.pos.z += dirZ * step;
        ch.facing = Math.atan2(dirX, dirZ);
        const waddle = Math.sin(elapsed * 12 + ch.phase) * 0.14;
        ch.group.rotation.z = waddle;
        ch.wingL.rotation.z = 0.25 + Math.abs(waddle);
        ch.wingR.rotation.z = -0.25 - Math.abs(waddle);
      } else {
        ch.group.rotation.z = 0;
        ch.wingL.rotation.z = 0.05;
        ch.wingR.rotation.z = -0.05;
        ch.waitTimer -= dt;
        if (ch.waitTimer <= 0) {
          ch.waitTimer = 2.0 + Math.random() * 3.0;
          const ngx = this.anchor.gx + Math.floor(Math.random() * 5) - 1;
          const ngz = this.anchor.gz + 2 + Math.floor(Math.random() * 4);
          const cell = this.terrain.getCell(ngx, ngz);
          if (cell && cell.type !== 'water' && !cell.blocked) {
            const w = this.terrain.gridToWorld(ngx, ngz);
            ch.target.set(w.wx, this.terrain.getSurfaceY(ngx, ngz), w.wz);
          }
        }
      }
      let hopY = 0;
      if (ch.hopAnim > 0) {
        ch.hopAnim = Math.max(0, ch.hopAnim - dt * 3.2);
        hopY = Math.sin(ch.hopAnim * Math.PI) * 0.42;
      }
      ch.group.position.set(ch.pos.x, ch.pos.y + hopY, ch.pos.z);
      ch.group.rotation.y = ch.facing;
    }
  }
}
