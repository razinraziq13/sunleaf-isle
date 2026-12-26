import { groundShadow } from '../world/ProceduralTextures';
import * as THREE from 'three';
import type { CuriosityId, ForageSaveState, GridCoord } from '../types';
import type { TerrainGrid } from '../world/TerrainGrid';
import type { IslandLayout } from '../world/IslandGenerator';

export interface FruitTreeEntity {
  id: string;
  gx: number;
  gz: number;
  fruitType: 'apple' | 'orange';
  cooldownDays: number;
  group: THREE.Group;
  crown: THREE.Group;
  fruitMeshes: THREE.Mesh[];
  shakeTimer: number;
}

interface DroppedFruit {
  fruitType: 'apple' | 'orange';
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  age: number;
}

interface DigSpotEntity {
  gx: number;
  gz: number;
  dug: boolean;
  mesh: THREE.Group;
}

const BOTTLE_NOTES = [
  '“Try cooking 2 Turnips at the Plaza Pot for hearty Turnip Soup (80g)!”',
  '“A rainy morning waters every tilled plot automatically. Check the Bulletin Board!”',
  '“Strawberries regrow after harvest — plant a patch early for steady coins!”',
  '“Pumpkins and fruit make Pumpkin Pie (200g) at the village campfire.”',
  '“Here are 30 shiny coins washed ashore with this note!”',
];

export class ForageSystem {
  public readonly group = new THREE.Group();
  private readonly terrain: TerrainGrid;
  private readonly fruitTrees: FruitTreeEntity[] = [];
  private readonly droppedFruits: DroppedFruit[] = [];
  private readonly digSpots: DigSpotEntity[] = [];
  private bottle: { gx: number; gz: number; collected: boolean; mesh: THREE.Group } | null = null;
  private day = 1;

  constructor(terrain: TerrainGrid, layout: IslandLayout) {
    this.terrain = terrain;
    this.group.name = 'ForageSystem';
    this.spawnFruitTrees(layout.fruitTreePlacements);
  }

  private spawnFruitTrees(placements: { gx: number; gz: number; fruit: 'apple' | 'orange' }[]): void {

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x865b3d, roughness: 0.92, flatShading: true });
    const leafA = new THREE.MeshStandardMaterial({ color: 0x5ea85a, roughness: 0.84, flatShading: true });
    const leafB = new THREE.MeshStandardMaterial({ color: 0x76c26c, roughness: 0.84, flatShading: true });
    const appleMat = new THREE.MeshStandardMaterial({ color: 0xe64c54, emissive: 0xff8a80, emissiveIntensity: 0.14, roughness: 0.4 });
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf29330, emissive: 0xffc66e, emissiveIntensity: 0.14, roughness: 0.42 });

    placements.forEach((p, i) => {
      const cell = this.terrain.getCell(p.gx, p.gz);
      if (!cell || cell.type === 'water' || cell.blocked) return;
      cell.blocked = true;

      const { wx, wz } = this.terrain.gridToWorld(p.gx, p.gz);
      const wy = this.terrain.getSurfaceY(p.gx, p.gz);
      const g = new THREE.Group();
      g.position.set(wx, wy, wz);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.82, 6), trunkMat);
      trunk.position.y = 0.41;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      groundShadow(g,1.6,1.45);
      g.add(trunk);

      const crown = new THREE.Group();
      crown.position.y = 0.78;
      const b1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.66, 1), leafA);
      b1.position.y = 0.5;
      b1.scale.set(1.12, 0.94, 1.05);
      b1.castShadow = true;
      const b2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), leafB);
      b2.position.set(-0.28, 0.78, 0.14);
      b2.castShadow = true;
      const b3 = b2.clone();
      b3.position.set(.37,.61,-.07);
      const b4 = b2.clone();
      b4.position.set(.07,.94,-.1);
      crown.add(b1,b2,b3,b4);

      const fMat = p.fruit === 'apple' ? appleMat : orangeMat;
      const fruitOffsets: [number, number, number][] = [
        [-0.36, 0.36, 0.42],
        [0.34, 0.46, 0.36],
        [0.02, 0.28, 0.54],
        [0.24, 0.54, -0.34],
      ];
      const fruitMeshes: THREE.Mesh[] = [];
      for (const [ox, oy, oz] of fruitOffsets) {
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 7), fMat);
        f.position.set(ox, oy, oz);
        f.castShadow = true;
        crown.add(f);
        fruitMeshes.push(f);
      }

      g.add(crown);
      this.group.add(g);
      this.fruitTrees.push({
        id: `ft_${i}`,
        gx: p.gx,
        gz: p.gz,
        fruitType: p.fruit,
        cooldownDays: 0,
        group: g,
        crown,
        fruitMeshes,
        shakeTimer: 0,
      });
    });
  }

  public getNearestFruitTree(playerPos: THREE.Vector3): FruitTreeEntity | null {
    for (const ft of this.fruitTrees) {
      const d = Math.hypot(playerPos.x - ft.group.position.x, playerPos.z - ft.group.position.z);
      if (d <= 2.3) return ft;
    }
    return null;
  }

  public shakeFruitTree(ft: FruitTreeEntity): { droppedCount: number; worldPos: THREE.Vector3 } | null {
    if (ft.cooldownDays > 0) return null;
    ft.cooldownDays = 2;
    ft.shakeTimer = 0.55;
    for (const m of ft.fruitMeshes) m.visible = false;

    const count = 2 + (Math.random() > 0.45 ? 1 : 0);
    const fColor = ft.fruitType === 'apple' ? 0xe64c54 : 0xf29330;
    const fGeo = new THREE.SphereGeometry(0.135, 8, 7);
    const fMat = new THREE.MeshStandardMaterial({ color: fColor, emissive: fColor, emissiveIntensity: 0.25, roughness: 0.4 });
    const offsets: [number, number][] = [[-1, 1], [1, 1], [0, 1], [-1, 0], [1, 0]];
    let placed = 0;

    for (const [dx, dz] of offsets) {
      if (placed >= count) break;
      const cell = this.terrain.getCell(ft.gx + dx, ft.gz + dz);
      if (!cell || cell.type === 'water' || cell.blocked) continue;
      const { wx, wz } = this.terrain.gridToWorld(cell.gx, cell.gz);
      const wy = this.terrain.getSurfaceY(cell.gx, cell.gz) + 0.16;
      const mesh = new THREE.Mesh(fGeo, fMat);
      mesh.position.set(wx + (Math.random() - 0.5) * 0.25, wy, wz + (Math.random() - 0.5) * 0.25);
      mesh.castShadow = true;
      this.group.add(mesh);
      this.droppedFruits.push({
        fruitType: ft.fruitType,
        mesh,
        pos: mesh.position.clone(),
        age: 0,
      });
      placed++;
    }

    return { droppedCount: placed, worldPos: ft.group.position.clone().add(new THREE.Vector3(0, 1.3, 0)) };
  }

  public isDigSpot(gx: number, gz: number): boolean {
    return this.digSpots.some((d) => !d.dug && d.gx === gx && d.gz === gz);
  }

  public getNearestDigSpotWorld(pos: THREE.Vector3, maxDist = 14): { wx: number; wz: number } | null {
    let best: { wx: number; wz: number } | null = null;
    let bestDistSq = maxDist * maxDist;
    for (const d of this.digSpots) {
      if (d.dug) continue;
      const w = this.terrain.gridToWorld(d.gx, d.gz);
      const dx = w.wx - pos.x;
      const dz = w.wz - pos.z;
      const distSq = dx * dx + dz * dz;
      if (distSq <= bestDistSq) {
        bestDistSq = distSq;
        best = w;
      }
    }
    return best;
  }

  public digAt(gx: number, gz: number): { reward: 'fossil' | 'shinyShell' | 'strawberrySeed' | 'pumpkinSeed' | 'coins'; amount: number } | null {
    const spot = this.digSpots.find((d) => !d.dug && d.gx === gx && d.gz === gz);
    if (!spot) return null;
    spot.dug = true;
    spot.mesh.visible = false;

    const r = Math.random();
    if (r < 0.28) return { reward: 'fossil', amount: 1 };
    if (r < 0.54) return { reward: 'shinyShell', amount: 1 };
    if (r < 0.72) return { reward: 'strawberrySeed', amount: 1 };
    if (r < 0.84) return { reward: 'pumpkinSeed', amount: 1 };
    return { reward: 'coins', amount: 20 + Math.floor(Math.random() * 21) };
  }

  public isBottleNear(gx: number, gz: number): boolean {
    if (!this.bottle || this.bottle.collected) return false;
    return Math.abs(this.bottle.gx - gx) <= 1 && Math.abs(this.bottle.gz - gz) <= 1;
  }

  public collectBottle(): { note: string; coins: number } | null {
    if (!this.bottle || this.bottle.collected) return null;
    this.bottle.collected = true;
    this.bottle.mesh.visible = false;
    const note = BOTTLE_NOTES[Math.floor(Math.random() * BOTTLE_NOTES.length)];
    return { note, coins: 30 };
  }

  public ensureForDay(day: number): void {
    this.day = day;
    if (this.digSpots.length === 0) {
      this.spawnDailyDigSpots();
    }
    if (!this.bottle) {
      this.spawnDailyBottle();
    }
  }

  public advanceMorning(nextDay: number): void {
    this.day = nextDay;
    for (const ft of this.fruitTrees) {
      ft.cooldownDays = Math.max(0, ft.cooldownDays - 1);
      const ready = ft.cooldownDays === 0;
      for (const m of ft.fruitMeshes) m.visible = ready;
    }
    this.spawnDailyDigSpots();
    this.spawnDailyBottle();
  }

  private clearDigSpots(): void {
    for (const d of this.digSpots) this.group.remove(d.mesh);
    this.digSpots.length = 0;
  }

  private spawnDailyDigSpots(): void {
    this.clearDigSpots();
    const candidates: GridCoord[] = [
      { gx: 32 + Math.floor(Math.random() * 8), gz: 60 + Math.floor(Math.random() * 6) }, // Homestead Valley
      { gx: 34 + Math.floor(Math.random() * 10), gz: 26 + Math.floor(Math.random() * 6) }, // Pine Woods
      { gx: 46 + Math.floor(Math.random() * 20), gz: 97 + Math.floor(Math.random() * 3) }, // Golden Coast
    ];
    for (const c of candidates) {
      const safe = this.terrain.findNearestWalkableTile(c.gx, c.gz);
      this.addDigSpotMesh(safe.gx, safe.gz, false);
    }
  }

  private addDigSpotMesh(gx: number, gz: number, dug: boolean): void {
    const g = new THREE.Group();
    const { wx, wz } = this.terrain.gridToWorld(gx, gz);
    const wy = this.terrain.getSurfaceY(gx, gz) + 0.03;
    g.position.set(wx, wy, wz);

    const starMat = new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.9, depthWrite: false });
    const crackA = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.09), starMat);
    crackA.rotation.y = Math.PI / 4;
    const crackB = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.09), starMat);
    crackB.rotation.y = -Math.PI / 4;
    g.add(crackA, crackB);
    g.visible = !dug;

    this.group.add(g);
    this.digSpots.push({ gx, gz, dug, mesh: g });
  }

  private spawnDailyBottle(): void {
    if (this.bottle) {
      this.group.remove(this.bottle.mesh);
      this.bottle = null;
    }
    const gx = 42 + Math.floor(Math.random() * 28);
    const gz = 99;
    const safe = this.terrain.findNearestWalkableTile(gx, gz);
    this.addBottleMesh(safe.gx, safe.gz, false);
  }

  private addBottleMesh(gx: number, gz: number, collected: boolean): void {
    const g = new THREE.Group();
    const { wx, wz } = this.terrain.gridToWorld(gx, gz);
    const wy = this.terrain.getSurfaceY(gx, gz) + 0.1;
    g.position.set(wx, wy, wz);

    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xaef0e8,
      emissive: 0x7be0d6,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.85,
      roughness: 0.15,
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 8), glassMat);
    body.rotation.z = Math.PI / 2 - 0.15;
    const cork = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.06, 0.1, 6),
      new THREE.MeshStandardMaterial({ color: 0xc29062, roughness: 0.9 }),
    );
    cork.rotation.z = Math.PI / 2 - 0.15;
    cork.position.set(0.22, 0.03, 0);
    g.add(body, cork);
    g.visible = !collected;

    this.group.add(g);
    this.bottle = { gx, gz, collected, mesh: g };
  }

  public serialize(): ForageSaveState {
    const fruitTreeCooldowns: Record<string, number> = {};
    for (const ft of this.fruitTrees) {
      fruitTreeCooldowns[ft.id] = ft.cooldownDays;
    }
    return {
      day: this.day,
      fruitTreeCooldowns,
      digSpots: this.digSpots.map((d) => ({ gx: d.gx, gz: d.gz, dug: d.dug })),
      bottle: this.bottle ? { gx: this.bottle.gx, gz: this.bottle.gz, collected: this.bottle.collected } : null,
    };
  }

  public loadFromSave(saved: ForageSaveState | null, currentDay: number): void {
    this.day = currentDay;
    if (!saved || saved.day !== currentDay) {
      if (saved?.fruitTreeCooldowns) {
        for (const ft of this.fruitTrees) {
          ft.cooldownDays = Math.max(0, (saved.fruitTreeCooldowns[ft.id] ?? 0) - 1);
          for (const m of ft.fruitMeshes) m.visible = ft.cooldownDays === 0;
        }
      }
      this.spawnDailyDigSpots();
      this.spawnDailyBottle();
      return;
    }

    for (const ft of this.fruitTrees) {
      ft.cooldownDays = saved.fruitTreeCooldowns?.[ft.id] ?? 0;
      for (const m of ft.fruitMeshes) m.visible = ft.cooldownDays === 0;
    }

    this.clearDigSpots();
    if (saved.digSpots?.length) {
      for (const d of saved.digSpots) this.addDigSpotMesh(d.gx, d.gz, d.dug);
    } else {
      this.spawnDailyDigSpots();
    }

    if (this.bottle) {
      this.group.remove(this.bottle.mesh);
      this.bottle = null;
    }
    if (saved.bottle) {
      this.addBottleMesh(saved.bottle.gx, saved.bottle.gz, saved.bottle.collected);
    } else {
      this.spawnDailyBottle();
    }
  }

  public update(
    dt: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    onCollectFruit: (fruitType: CuriosityId, pos: THREE.Vector3) => void,
  ): void {
    // Shake wobble on fruit trees
    for (const ft of this.fruitTrees) {
      if (ft.shakeTimer > 0) {
        ft.shakeTimer = Math.max(0, ft.shakeTimer - dt);
        ft.crown.rotation.z = Math.sin(ft.shakeTimer * 42) * 0.14 * (ft.shakeTimer / 0.55);
      } else {
        ft.crown.rotation.z = Math.sin(elapsed * 1.1 + ft.gx) * 0.025;
      }
    }

    // Pulse dig spots gently
    for (const d of this.digSpots) {
      if (!d.dug) {
        const s = 0.85 + Math.sin(elapsed * 3.8 + d.gx) * 0.2;
        d.mesh.scale.set(s, 1, s);
      }
    }

    // Bob beach bottle gently
    if (this.bottle && !this.bottle.collected) {
      this.bottle.mesh.rotation.y = elapsed * 0.6;
      this.bottle.mesh.position.y = this.terrain.getSurfaceY(this.bottle.gx, this.bottle.gz) + 0.14 + Math.sin(elapsed * 2.8) * 0.05;
    }

    // Auto-collect dropped fruit when player walks over it
    for (let i = this.droppedFruits.length - 1; i >= 0; i--) {
      const f = this.droppedFruits[i];
      f.age += dt;
      f.mesh.position.y = f.pos.y + Math.sin(elapsed * 3.4 + i) * 0.05;
      f.mesh.rotation.y += dt * 1.4;
      if (f.age > 0.35 && Math.hypot(playerPos.x - f.pos.x, playerPos.z - f.pos.z) < 0.95) {
        this.group.remove(f.mesh);
        this.droppedFruits.splice(i, 1);
        onCollectFruit(f.fruitType, f.pos.clone());
      }
    }
  }
}
