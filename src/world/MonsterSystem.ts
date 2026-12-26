import * as THREE from 'three';
import type { GridCoord, OreId } from '../types';
import type { TerrainGrid } from './TerrainGrid';

export interface MonsterLoot {
  coins: number;
  ore?: OreId;
  pos: THREE.Vector3;
  name: string;
}

interface MonsterEntity {
  kind: 'slime' | 'goblin' | 'sprite';
  name: string;
  mesh: THREE.Group;
  home: THREE.Vector3;
  pos: THREE.Vector3;
  hp: number;
  maxHp: number;
  knockVx: number;
  knockVz: number;
  respawnTimer: number;
  phase: number;
}

interface RuinsChest {
  gx: number;
  gz: number;
  mesh: THREE.Group;
  lid: THREE.Mesh;
  opened: boolean;
  pos: THREE.Vector3;
}

export class MonsterSystem {
  public readonly group = new THREE.Group();
  private readonly monsters: MonsterEntity[] = [];
  private readonly chests: RuinsChest[] = [];
  public playerHearts = 3;
  private bumpCooldown = 0;

  constructor(
    private readonly terrain: TerrainGrid,
    monsterZone: { x0: number; z0: number; x1: number; z1: number },
    chestTiles: GridCoord[],
  ) {
    this.group.name = 'MonsterSystem';

    // Spawn cozy low-poly monsters (Slimes, Goblins, Rock Sprites)
    const defs: { kind: MonsterEntity['kind']; name: string; hp: number; ox: number; oz: number }[] = [
      { kind: 'slime', name: 'Bouncy Slime', hp: 2, ox: 25, oz: 28 },
      { kind: 'slime', name: 'Bouncy Slime', hp: 2, ox: 58, oz: 40 },
      { kind: 'goblin', name: 'Forest Goblin', hp: 3, ox: 42, oz: 62 },
      { kind: 'goblin', name: 'Forest Goblin', hp: 3, ox: 88, oz: 48 },
      { kind: 'sprite', name: 'Rock Sprite', hp: 3, ox: 72, oz: 78 },
      { kind: 'sprite', name: 'Rock Sprite', hp: 3, ox: 108, oz: 66 },
    ];
    defs.forEach((d, i) => {
      const gx = monsterZone.x0 + d.ox;
      const gz = monsterZone.z0 + d.oz;
      const safe = terrain.findNearestWalkableTile(gx, gz);
      const w = terrain.gridToWorld(safe.gx, safe.gz);
      const y = terrain.getSurfaceY(safe.gx, safe.gz);
      const mesh = this.buildMonsterMesh(d.kind);
      const pos = new THREE.Vector3(w.wx, y, w.wz);
      mesh.position.copy(pos);
      this.group.add(mesh);
      this.monsters.push({
        kind: d.kind,
        name: d.name,
        mesh,
        home: pos.clone(),
        pos,
        hp: d.hp,
        maxHp: d.hp,
        knockVx: 0,
        knockVz: 0,
        respawnTimer: 0,
        phase: i * 1.4,
      });
    });

    // Daily Ancient Ruins treasure chests
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8f5b34, roughness: 0.85, flatShading: true });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4c95d, metalness: 0.55, roughness: 0.3 });
    for (const ct of chestTiles) {
      const w = terrain.gridToWorld(ct.gx, ct.gz);
      const y = terrain.getSurfaceY(ct.gx, ct.gz);
      const cg = new THREE.Group();
      cg.position.set(w.wx, y, w.wz);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.52, 0.68), woodMat);
      base.position.y = 0.26;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.1, 0.72), goldMat);
      band.position.y = 0.42;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.22, 0.7), woodMat);
      lid.position.set(0, 0.62, 0);
      cg.add(base, band, lid);
      this.group.add(cg);
      this.chests.push({ gx: ct.gx, gz: ct.gz, mesh: cg, lid, opened: false, pos: new THREE.Vector3(w.wx, y, w.wz) });
    }
  }

  private buildMonsterMesh(kind: MonsterEntity['kind']): THREE.Group {
    const g = new THREE.Group();
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x221b18 });
    if (kind === 'slime') {
      const mat = new THREE.MeshStandardMaterial({ color: 0x7be082, roughness: 0.25, transparent: true, opacity: 0.9, flatShading: true });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), mat);
      body.scale.set(1.15, 0.8, 1.15);
      body.position.y = 0.32;
      g.add(body);
      for (const sx of [-0.14, 0.14]) {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), eyeMat);
        e.position.set(sx, 0.34, 0.38);
        g.add(e);
      }
    } else if (kind === 'goblin') {
      const mat = new THREE.MeshStandardMaterial({ color: 0x6ea64b, roughness: 0.8, flatShading: true });
      const tunic = new THREE.MeshStandardMaterial({ color: 0x8f5b34, roughness: 0.9 });
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.26, 4, 8), tunic);
      body.position.y = 0.36;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 7), mat);
      head.position.y = 0.72;
      for (const sx of [-0.26, 0.26]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 4), mat);
        ear.rotation.z = sx > 0 ? -1.1 : 1.1;
        ear.position.set(sx, 0.74, 0);
        g.add(ear);
      }
      g.add(body, head);
    } else {
      const mat = new THREE.MeshStandardMaterial({ color: 0x8c879c, roughness: 0.88, flatShading: true });
      const gem = new THREE.MeshStandardMaterial({ color: 0xc27bff, emissive: 0x7c38b8, emissiveIntensity: 0.7 });
      const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), mat);
      body.position.y = 0.44;
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), gem);
      crystal.position.y = 0.92;
      g.add(body, crystal);
    }
    return g;
  }

  public syncDailyChests(openedToday: boolean): void {
    for (const c of this.chests) {
      c.opened = openedToday;
      c.lid.rotation.x = openedToday ? -0.9 : 0;
    }
  }

  public collectChestNear(playerPos: THREE.Vector3): { coins: number; ore: OreId; pos: THREE.Vector3 } | null {
    for (const c of this.chests) {
      if (c.opened) continue;
      if (Math.hypot(playerPos.x - c.pos.x, playerPos.z - c.pos.z) <= 2.2) {
        c.opened = true;
        c.lid.rotation.x = -0.9;
        const ore: OreId = Math.random() < 0.5 ? 'amethyst' : 'emerald';
        return { coins: 90 + Math.floor(Math.random() * 60), ore, pos: c.pos.clone().add(new THREE.Vector3(0, 1.0, 0)) };
      }
    }
    return null;
  }

  public swingSword(playerPos: THREE.Vector3, facingAngle: number, swordTier: 1 | 2): MonsterLoot | null {
    const dirX = Math.sin(facingAngle);
    const dirZ = Math.cos(facingAngle);
    for (const m of this.monsters) {
      if (m.respawnTimer > 0) continue;
      const dx = m.pos.x - playerPos.x;
      const dz = m.pos.z - playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 2.6) {
        m.hp -= swordTier === 2 ? 2 : 1;
        m.knockVx = (dx / Math.max(0.1, dist)) * 6 + dirX * 2;
        m.knockVz = (dz / Math.max(0.1, dist)) * 6 + dirZ * 2;
        if (m.hp <= 0) {
          m.respawnTimer = 25;
          m.mesh.visible = false;
          const ore: OreId = m.kind === 'sprite' ? 'iron' : m.kind === 'goblin' ? 'copper' : 'stone';
          return {
            coins: m.kind === 'slime' ? 25 : m.kind === 'goblin' ? 40 : 55,
            ore,
            pos: m.pos.clone().add(new THREE.Vector3(0, 0.9, 0)),
            name: m.name,
          };
        }
        return { coins: 0, pos: m.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), name: m.name };
      }
    }
    return null;
  }

  public update(dt: number, elapsed: number, playerPos: THREE.Vector3, paused: boolean): { fainted: boolean; bumped: boolean } {
    let fainted = false;
    let bumped = false;
    if (this.bumpCooldown > 0) this.bumpCooldown = Math.max(0, this.bumpCooldown - dt);

    for (const m of this.monsters) {
      if (m.respawnTimer > 0) {
        m.respawnTimer = Math.max(0, m.respawnTimer - dt);
        if (m.respawnTimer === 0) {
          m.hp = m.maxHp;
          m.pos.copy(m.home);
          m.mesh.visible = true;
        }
        continue;
      }
      if (paused) continue;

      // Apply knockback decay
      if (Math.abs(m.knockVx) > 0.05 || Math.abs(m.knockVz) > 0.05) {
        m.pos.x += m.knockVx * dt;
        m.pos.z += m.knockVz * dt;
        m.knockVx *= Math.pow(0.05, dt);
        m.knockVz *= Math.pow(0.05, dt);
      } else {
        m.pos.x = m.home.x + Math.sin(elapsed * 0.7 + m.phase) * 2.2;
        m.pos.z = m.home.z + Math.cos(elapsed * 0.6 + m.phase) * 2.2;
      }
      const bounce = Math.abs(Math.sin(elapsed * 3.8 + m.phase)) * (m.kind === 'slime' ? 0.3 : 0.14);
      m.mesh.position.set(m.pos.x, this.terrain.getHeightAtWorld(m.pos.x, m.pos.z) + bounce, m.pos.z);

      const d = Math.hypot(playerPos.x - m.pos.x, playerPos.z - m.pos.z);
      if (d < 0.85 && this.bumpCooldown <= 0) {
        this.bumpCooldown = 1.6;
        this.playerHearts = Math.max(0, this.playerHearts - 1);
        bumped = true;
        if (this.playerHearts <= 0) {
          this.playerHearts = 3;
          fainted = true;
        }
      }
    }
    return { fainted, bumped };
  }
}
