import * as THREE from 'three';
import type { GridCoord, OreId } from '../types';
import { CAVE_SIZE, type CaveScene } from '../world/CaveScene';

interface RockNode {
  gx: number;
  gz: number;
  oreId: OreId;
  hp: number;
  mesh: THREE.Group;
  wobble: number;
}

export interface HitRockResult {
  hit: boolean;
  broken: boolean;
  oreId?: OreId;
  qty?: number;
  worldPos?: THREE.Vector3;
  revealedLadder?: boolean;
}

const ORE_VEIN_COLORS: Record<OreId, number> = {
  stone: 0x858894,
  copper: 0xd98043,
  iron: 0xc2ccd6,
  gold: 0xf7c948,
  amethyst: 0xb56ce8,
  emerald: 0x45c77c,
};

export class MiningSystem {
  public currentFloor = 1;
  private readonly cave: CaveScene;
  private readonly nodes = new Map<string, RockNode>();
  private downLadderTile: GridCoord | null = null;
  private downLadderMesh: THREE.Group | null = null;

  private readonly baseRockGeo = new THREE.DodecahedronGeometry(0.42, 0);
  private readonly veinGeo = new THREE.OctahedronGeometry(0.16, 0);
  private readonly baseRockMat = new THREE.MeshStandardMaterial({ color: 0x6f737d, roughness: 0.92, flatShading: true });
  private readonly toughRockMat = new THREE.MeshStandardMaterial({ color: 0x4d505c, roughness: 0.94, flatShading: true });
  private readonly veinMats: Partial<Record<OreId, THREE.MeshStandardMaterial>> = {};

  private getVeinMaterial(oreId: OreId): THREE.MeshStandardMaterial {
    if (!this.veinMats[oreId]) {
      const isGem = oreId === 'amethyst' || oreId === 'emerald';
      this.veinMats[oreId] = new THREE.MeshStandardMaterial({
        color: ORE_VEIN_COLORS[oreId],
        emissive: isGem ? ORE_VEIN_COLORS[oreId] : 0x000000,
        emissiveIntensity: isGem ? 0.65 : 0,
        roughness: isGem ? 0.2 : 0.45,
        metalness: isGem ? 0.1 : 0.5,
        flatShading: true,
      });
    }
    return this.veinMats[oreId]!;
  }

  constructor(cave: CaveScene) {
    this.cave = cave;
    this.cave.isRockAt = (gx, gz) => this.nodes.has(`${gx},${gz}`);
  }

  public isRockAt(gx: number, gz: number): boolean {
    return this.nodes.has(`${gx},${gz}`);
  }

  public getDownLadderTile(): GridCoord | null {
    return this.downLadderTile;
  }

  public isNearDownLadder(wx: number, wz: number): boolean {
    if (!this.downLadderTile) return false;
    const lp = this.cave.gridToWorld(this.downLadderTile.gx, this.downLadderTile.gz);
    const dx = wx - lp.wx;
    const dz = wz - lp.wz;
    return dx * dx + dz * dz <= 1.25 * 1.25;
  }

  private rollOreForFloor(floor: number): OreId {
    const r = Math.random();
    if (floor <= 3) {
      return r < 0.42 ? 'copper' : 'stone';
    }
    if (floor <= 6) {
      if (r < 0.34) return 'iron';
      if (r < 0.58) return 'copper';
      return 'stone';
    }
    // Floors 7–10: Gold & Gems!
    if (r < 0.24) return 'gold';
    if (r < 0.38) return 'amethyst';
    if (r < 0.50) return 'emerald';
    if (r < 0.72) return 'iron';
    return 'stone';
  }

  public generateFloor(floor: number): void {
    this.currentFloor = Math.max(1, Math.min(10, floor));
    this.nodes.clear();
    this.downLadderTile = null;
    this.downLadderMesh = null;
    this.cave.dynamicFloorGroup.clear();

    const targetCount = 28 + Math.min(10, this.currentFloor);
    let placed = 0;
    let attempts = 0;
    while (placed < targetCount && attempts < 400) {
      attempts++;
      const gx = 2 + Math.floor(Math.random() * (CAVE_SIZE - 4));
      const gz = 2 + Math.floor(Math.random() * (CAVE_SIZE - 4));
      const key = `${gx},${gz}`;
      if (this.nodes.has(key)) continue;
      // Keep Exit Ladder & Spawn zone clear
      if (gx >= 10 && gx <= 14 && gz >= 18 && gz <= 22) continue;
      // Keep Cave Pool & immediate shore clear
      if (gx >= 3 && gx <= 8 && gz >= 13 && gz <= 18) continue;

      const oreId = this.rollOreForFloor(this.currentFloor);
      const hp = oreId === 'stone' ? 2 : oreId === 'copper' ? 2 : oreId === 'iron' ? 3 : 4;
      const g = new THREE.Group();
      const { wx, wz } = this.cave.gridToWorld(gx, gz);
      g.position.set(wx, 0, wz);

      const rockMesh = new THREE.Mesh(
        this.baseRockGeo,
        oreId === 'iron' || oreId === 'gold' ? this.toughRockMat : this.baseRockMat,
      );
      rockMesh.position.y = 0.34;
      rockMesh.scale.set(1.0 + Math.random() * 0.14, 0.85 + Math.random() * 0.25, 1.0 + Math.random() * 0.14);
      rockMesh.rotation.y = Math.random() * Math.PI * 2;
      rockMesh.castShadow = true;
      rockMesh.receiveShadow = true;
      g.add(rockMesh);

      if (oreId !== 'stone') {
        const veinMat = this.getVeinMaterial(oreId);
        for (let i = 0; i < 3; i++) {
          const ang = (i / 3) * Math.PI * 2 + Math.random() * 0.6;
          const v = new THREE.Mesh(this.veinGeo, veinMat);
          v.position.set(Math.cos(ang) * 0.28, 0.35 + (i === 1 ? 0.18 : 0.02), Math.sin(ang) * 0.28);
          v.rotation.set(Math.random(), ang, Math.random());
          g.add(v);
        }
      }

      this.cave.dynamicFloorGroup.add(g);
      this.nodes.set(key, { gx, gz, oreId, hp, mesh: g, wobble: 0 });
      placed++;
    }
  }

  public hitRock(gx: number, gz: number, pickaxeTier: 'basic' | 'iron'): HitRockResult {
    const key = `${gx},${gz}`;
    const node = this.nodes.get(key);
    if (!node) return { hit: false, broken: false };

    const worldPos = node.mesh.position.clone().add(new THREE.Vector3(0, 0.45, 0));
    const dmg = pickaxeTier === 'iron' ? 99 : 1; // Iron Pickaxe breaks any cave rock in 1 hit!
    node.hp -= dmg;

    if (node.hp > 0) {
      node.wobble = 1.0;
      return { hit: true, broken: false, oreId: node.oreId, worldPos };
    }

    // Rock breaks!
    this.cave.dynamicFloorGroup.remove(node.mesh);
    this.nodes.delete(key);

    let revealedLadder = false;
    if (this.currentFloor < 10 && !this.downLadderTile) {
      const remaining = this.nodes.size;
      if (remaining === 0 || Math.random() < 0.24) {
        this.spawnDownLadder(gx, gz);
        revealedLadder = true;
      }
    }

    const qty = node.oreId === 'stone' ? 1 + (Math.random() < 0.45 ? 1 : 0) : 1 + (Math.random() < 0.35 ? 1 : 0);
    return {
      hit: true,
      broken: true,
      oreId: node.oreId,
      qty,
      worldPos,
      revealedLadder,
    };
  }

  private spawnDownLadder(gx: number, gz: number): void {
    this.downLadderTile = { gx, gz };
    const { wx, wz } = this.cave.gridToWorld(gx, gz);
    const g = new THREE.Group();
    g.position.set(wx, 0.02, wz);

    const hole = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.05, 0.76),
      new THREE.MeshBasicMaterial({ color: 0x0e1017 }),
    );
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xa87447, roughness: 0.85, flatShading: true });
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.72), woodMat);
    railL.position.set(-0.22, 0.04, 0);
    const railR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.72), woodMat);
    railR.position.set(0.22, 0.04, 0);
    g.add(hole, railL, railR);
    for (let i = 0; i < 4; i++) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.06), woodMat);
      rung.position.set(0, 0.05, -0.24 + i * 0.16);
      g.add(rung);
    }
    const glow = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.56, 16),
      new THREE.MeshBasicMaterial({ color: 0x8df0a8, transparent: true, opacity: 0.75, side: THREE.DoubleSide }),
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.03;
    g.add(glow);

    this.downLadderMesh = g;
    this.cave.dynamicFloorGroup.add(g);
  }

  public update(dt: number, elapsed: number): void {
    for (const node of this.nodes.values()) {
      if (node.wobble > 0) {
        node.wobble = Math.max(0, node.wobble - dt * 5.2);
        const s = Math.sin(node.wobble * Math.PI * 4) * node.wobble * 0.14;
        node.mesh.rotation.z = s;
        node.mesh.scale.set(1 + Math.abs(s) * 0.4, 1 - Math.abs(s) * 0.35, 1 + Math.abs(s) * 0.4);
      } else {
        node.mesh.rotation.z = 0;
        node.mesh.scale.set(1, 1, 1);
      }
    }
    if (this.downLadderMesh) {
      const pulse = 1 + Math.sin(elapsed * 4.5) * 0.05;
      this.downLadderMesh.scale.set(pulse, 1, pulse);
    }
  }
}
