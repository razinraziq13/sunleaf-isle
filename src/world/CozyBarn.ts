import { groundShadow } from '../world/ProceduralTextures';
import * as THREE from 'three';
import type { GridCoord } from '../types';
import type { TerrainGrid } from './TerrainGrid';

interface LivestockEntity {
  id: string;
  kind: 'cow' | 'sheep' | 'goat' | 'pig';
  group: THREE.Group;
  pos: THREE.Vector3;
  target: THREE.Vector3;
  waitTimer: number;
  hopAnim: number;
  facing: number;
  phase: number;
}

export interface LivestockInteractResult {
  id: string;
  kind: 'cow' | 'sheep' | 'goat' | 'pig';
  worldPos: THREE.Vector3;
  collectedNew: boolean;
  product: 'milk' | 'wool' | 'goatMilk' | 'truffle';
}

export class CozyBarn {
  public readonly group = new THREE.Group();
  public isBuilt = false;
  public collectedToday: Record<string, boolean> = {};

  private readonly terrain: TerrainGrid;
  private readonly anchor: GridCoord;
  private readonly barnTiles: GridCoord[];
  private readonly animals: LivestockEntity[] = [];

  constructor(terrain: TerrainGrid, anchor: GridCoord, barnTiles: GridCoord[]) {
    this.terrain = terrain;
    this.anchor = anchor;
    this.barnTiles = barnTiles;
    this.group.name = 'CozyBarn';
  }

  public build(collectedToday?: Record<string, boolean>): void {
    if (this.isBuilt) return;
    this.isBuilt = true;
    this.collectedToday = collectedToday ? { ...collectedToday } : {};

    for (const t of this.barnTiles) {
      const c = this.terrain.getCell(t.gx, t.gz);
      if (c) c.blocked = true;
    }

    const w0 = this.terrain.gridToWorld(this.anchor.gx, this.anchor.gz);
    const w1 = this.terrain.gridToWorld(this.anchor.gx + 2, this.anchor.gz + 1);
    const cx = (w0.wx + w1.wx) / 2;
    const cz = (w0.wz + w1.wz) / 2;
    const baseY = this.terrain.getSurfaceY(this.anchor.gx, this.anchor.gz);

    const g = new THREE.Group();
    g.position.set(cx, baseY, cz);

    const redMat = new THREE.MeshStandardMaterial({ color: 0xb8463e, roughness: 0.84, flatShading: true });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xfff5e6, roughness: 0.85, flatShading: true });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x6b3e35, roughness: 0.82, flatShading: true });

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.75, 1.55, 1.8), redMat);
    body.position.y = 0.775;
    body.castShadow = true;
    body.receiveShadow = true;

    const roofShape = new THREE.Shape();
    roofShape.moveTo(-1.55, 0);
    roofShape.lineTo(1.55, 0);
    roofShape.lineTo(1.05, 0.75);
    roofShape.lineTo(0, 1.15);
    roofShape.lineTo(-1.05, 0.75);
    roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 2.04, bevelEnabled: false });
    roofGeo.translate(0, 0, -1.02);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.set(0, 1.52, 0);
    roof.castShadow = true;

    // White X-brace barn door
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 0.08), redMat);
    door.position.set(0, 0.52, 0.91);
    const trimTop = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.1, 0.1), trimMat);
    trimTop.position.set(0, 1.05, 0.92);
    const brace1 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.1), trimMat);
    brace1.position.set(0, 0.52, 0.93);
    brace1.rotation.z = 0.78;
    const brace2 = brace1.clone();
    brace2.rotation.z = -0.78;
    const loftWin = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.44, 0.1), trimMat);
    loftWin.position.set(0, 1.92, 0.94);

    g.add(body, roof, door, trimTop, brace1, brace2, loftWin);
    this.group.add(g);

    // 2 Cows & 2 Sheep roaming near the Cozy Barn
    this.spawnCow('cow_0', this.anchor.gx, this.anchor.gz + 2, 0.4);
    this.spawnCow('cow_1', this.anchor.gx + 2, this.anchor.gz + 3, 2.1);
    this.spawnSheep('sheep_0', this.anchor.gx + 1, this.anchor.gz + 2, 3.5);
    this.spawnSheep('sheep_1', this.anchor.gx + 3, this.anchor.gz + 2, 5.0);
  }

  private spawnCow(id: string, gx: number, gz: number, phase: number): void {
    const cg = new THREE.Group();
    const white = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.85, flatShading: true });
    const spot = new THREE.MeshStandardMaterial({ color: 0x45352b, roughness: 0.9, flatShading: true });
    const snout = new THREE.MeshStandardMaterial({ color: 0xf2a7b0, roughness: 0.8 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.82), white);
    body.position.y = 0.44;
    body.castShadow = true;
    const sp1 = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.24, 0.28), spot);
    sp1.position.set(0, 0.52, -0.14);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.36), white);
    head.position.set(0, 0.58, 0.52);
    head.castShadow = true;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.12), snout);
    nose.position.set(0, 0.49, 0.72);
    const hornMat = new THREE.MeshStandardMaterial({ color: 0xd9c39e, roughness: 0.75 });
    const hL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 4), hornMat);
    hL.position.set(-0.16, 0.8, 0.5);
    const hR = hL.clone();
    hR.position.x = 0.16;

    const legGeo = new THREE.BoxGeometry(0.14, 0.24, 0.14);
    for (const [lx, lz] of [[-0.2, -0.26], [0.2, -0.26], [-0.2, 0.26], [0.2, 0.26]]) {
      const leg = new THREE.Mesh(legGeo, spot);
      leg.position.set(lx, 0.12, lz);
      cg.add(leg);
    }

    groundShadow(cg,1.18,1.48);
    cg.add(body, sp1, head, nose, hL, hR);
    this.registerAnimal(id, 'cow', cg, gx, gz, phase);
  }

  private spawnSheep(id: string, gx: number, gz: number, phase: number): void {
    const sg = new THREE.Group();
    const wool = new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.96, flatShading: true });
    const face = new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.88, flatShading: true });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.48, 0.68), wool);
    body.position.y = 0.38;
    body.castShadow = true;
    const puff = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.38, 0.52), wool);
    puff.position.y = 0.42;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.3), face);
    head.position.set(0, 0.46, 0.44);
    head.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.24), wool);
    cap.position.set(0, 0.62, 0.42);
    const legGeo = new THREE.BoxGeometry(0.11, 0.2, 0.11);
    for (const [lx, lz] of [[-0.17, -0.2], [0.17, -0.2], [-0.17, 0.2], [0.17, 0.2]]) {
      const leg = new THREE.Mesh(legGeo, face);
      leg.position.set(lx, 0.1, lz);
      sg.add(leg);
    }

    groundShadow(sg,1.05,1.22);
    sg.add(body, puff, head, cap);
    this.registerAnimal(id, 'sheep', sg, gx, gz, phase);
  }

  public addExtraLivestock(goats: number, pigs: number): void {
    if (!this.isBuilt) return;
    const haveGoats = this.animals.filter((a) => a.kind === 'goat').length;
    const havePigs = this.animals.filter((a) => a.kind === 'pig').length;
    for (let i = haveGoats; i < goats; i++) this.spawnExtraBarnAnimal('goat', i);
    for (let i = havePigs; i < pigs; i++) this.spawnExtraBarnAnimal('pig', i);
  }

  private spawnExtraBarnAnimal(kind: 'goat' | 'pig', idx: number): void {
    const g = new THREE.Group();
    const isGoat = kind === 'goat';
    const mat = new THREE.MeshStandardMaterial({ color: isGoat ? 0xebe4d8 : 0xf4a8b8, roughness: 0.85, flatShading: true });
    const body = new THREE.Mesh(new THREE.BoxGeometry(isGoat ? 0.56 : 0.64, isGoat ? 0.44 : 0.42, isGoat ? 0.84 : 0.8), mat);
    body.position.y = 0.42;
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.34), mat);
    head.position.set(0, isGoat ? 0.66 : 0.5, 0.48);
    g.add(body, head);
    if (isGoat) {
      const hornMat = new THREE.MeshStandardMaterial({ color: 0x8b7355, roughness: 0.8 });
      for (const sx of [-0.09, 0.09]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2, 5), hornMat);
        horn.position.set(sx, 0.86, 0.44);
        g.add(horn);
      }
    } else {
      const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.1, 8), new THREE.MeshStandardMaterial({ color: 0xe87d98 }));
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, 0.46, 0.67);
      g.add(snout);
    }
    const legMat = new THREE.MeshStandardMaterial({ color: isGoat ? 0x5c4d42 : 0xd98496 });
    for (const [lx, lz] of [[-0.18, -0.26], [0.18, -0.26], [-0.18, 0.26], [0.18, 0.26]] as const) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.1), legMat);
      leg.position.set(lx, 0.12, lz);
      g.add(leg);
    }
    groundShadow(g, 0.9, 1.0);
    const gx = this.anchor.gx + (isGoat ? 1 + (idx % 3) : idx % 3);
    const gz = this.anchor.gz + (isGoat ? 3 : 4);
    this.registerAnimal(`${kind}_${idx}`, kind, g, gx, gz, idx * 1.4 + 0.8);
  }

  private registerAnimal(id: string, kind: 'cow' | 'sheep' | 'goat' | 'pig', group: THREE.Group, gx: number, gz: number, phase: number): void {
    const { wx, wz } = this.terrain.gridToWorld(gx, gz);
    const y = this.terrain.getSurfaceY(gx, gz);
    const pos = new THREE.Vector3(wx, y, wz);
    group.position.copy(pos);
    this.group.add(group);
    this.animals.push({
      id,
      kind,
      group,
      pos,
      target: pos.clone(),
      waitTimer: 1.0 + Math.random() * 2.5,
      hopAnim: 0,
      facing: 0,
      phase,
    });
  }

  public resetDailyCollection(): void {
    this.collectedToday = {};
  }

  public interactNearest(pos: THREE.Vector3): LivestockInteractResult | null {
    for (const a of this.animals) {
      const dx = pos.x - a.pos.x;
      const dz = pos.z - a.pos.z;
      if (dx * dx + dz * dz <= 2.1 * 2.1) {
        a.hopAnim = 1.0;
        const collectedNew = !this.collectedToday[a.id];
        this.collectedToday[a.id] = true;
        return {
          id: a.id,
          kind: a.kind,
          worldPos: a.pos.clone().add(new THREE.Vector3(0, 0.95, 0)),
          collectedNew,
          product: a.kind === 'cow' ? 'milk' : a.kind === 'sheep' ? 'wool' : a.kind === 'goat' ? 'goatMilk' : 'truffle',
        };
      }
    }
    return null;
  }

  public update(dt: number, elapsed: number): void {
    if (!this.isBuilt) return;
    for (const a of this.animals) {
      const dist = a.pos.distanceTo(a.target);
      if (dist > 0.08) {
        const dirX = (a.target.x - a.pos.x) / dist;
        const dirZ = (a.target.z - a.pos.z) / dist;
        const step = Math.min(dist, dt * 0.78);
        a.pos.x += dirX * step;
        a.pos.z += dirZ * step;
        a.facing = Math.atan2(dirX, dirZ);
        a.group.rotation.z = Math.sin(elapsed * 8.5 + a.phase) * 0.08;
      } else {
        a.group.rotation.z = 0;
        a.waitTimer -= dt;
        if (a.waitTimer <= 0) {
          a.waitTimer = 2.6 + Math.random() * 3.4;
          const ngx = this.anchor.gx + Math.floor(Math.random() * 6) - 1;
          const ngz = this.anchor.gz + 2 + Math.floor(Math.random() * 4);
          const cell = this.terrain.getCell(ngx, ngz);
          if (cell && cell.type !== 'water' && !cell.blocked) {
            const w = this.terrain.gridToWorld(ngx, ngz);
            a.target.set(w.wx, this.terrain.getSurfaceY(ngx, ngz), w.wz);
          }
        }
      }
      let hopY = 0;
      if (a.hopAnim > 0) {
        a.hopAnim = Math.max(0, a.hopAnim - dt * 3.0);
        hopY = Math.sin(a.hopAnim * Math.PI) * 0.36;
      }
      a.group.position.set(a.pos.x, a.pos.y + hopY, a.pos.z);
      a.group.rotation.y = a.facing;
    }
  }
}
