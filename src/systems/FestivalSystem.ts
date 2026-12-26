import * as THREE from 'three';
import type { GridCoord, SeasonId } from '../types';
import { getSeasonDay } from './SeasonSystem';
import type { TerrainGrid } from '../world/TerrainGrid';

export interface FestivalInfo {
  id: SeasonId;
  name: string;
  icon: string;
  summary: string;
  rewardLabel: string;
}

export const FESTIVAL_INFO: Record<SeasonId, FestivalInfo> = {
  spring: {
    id: 'spring',
    name: 'Blossom Fair',
    icon: '🌸',
    summary: 'Glowing pink lanterns fill Cozy Town! Find all 5 hidden Flower Tokens around the square.',
    rewardLabel: '150g + Flower Crown',
  },
  summer: {
    id: 'summer',
    name: 'Beach Luau',
    icon: '🔥',
    summary: 'Join the Golden Coast bonfire! Start the 60s Fishing Contest and catch 3 fish in time.',
    rewardLabel: '200g + Explorer Hat',
  },
  autumn: {
    id: 'autumn',
    name: 'Harvest Market',
    icon: '🎃',
    summary: 'Bring your best Crop or Cooked Dish to the Harvest Display Table for the blue ribbon!',
    rewardLabel: '250g + Pumpkin Beret',
  },
  winter: {
    id: 'winter',
    name: 'Starlight Night',
    icon: '🎄',
    summary: 'Gather around the giant glowing Starlight Tree for the villagers’ Secret Gift Exchange!',
    rewardLabel: 'Rare Furniture + Cozy Beanie',
  },
};

interface TokenEntry {
  gx: number;
  gz: number;
  mesh: THREE.Mesh;
  collected: boolean;
}

export class FestivalSystem {
  public readonly group = new THREE.Group();
  public readonly boothTile: GridCoord;
  public readonly boothWorld = new THREE.Vector3();
  public activeSeason: SeasonId | null = null;
  public isFestivalActive = false;

  // Blossom Fair hidden Flower Tokens
  private readonly flowerTokens: TokenEntry[] = [];
  public tokensCollected = 0;

  // Summer Beach Luau 60s Fishing Contest
  public contestActive = false;
  public contestTimeLeft = 0;
  public contestCatchCount = 0;

  private readonly terrain: TerrainGrid;
  private starMesh?: THREE.Mesh;
  private bonfireFlame?: THREE.Mesh;
  private bonfireLight?: THREE.PointLight;

  constructor(terrain: TerrainGrid, private readonly off: number) {
    this.boothTile = { gx: 63 + off, gz: 56 + off };
    this.terrain = terrain;
    this.group.name = 'FestivalSystem';
    const bw = terrain.gridToWorld(this.boothTile.gx, this.boothTile.gz);
    this.boothWorld.set(bw.wx, terrain.getSurfaceY(this.boothTile.gx, this.boothTile.gz), bw.wz);
  }

  public isNearFestivalBooth(pos: THREE.Vector3): boolean {
    if (!this.isFestivalActive) return false;
    return Math.hypot(pos.x - this.boothWorld.x, pos.z - this.boothWorld.z) <= 2.3;
  }

  public getFestivalKey(season: SeasonId): string {
    return `festival_${season}`;
  }

  public syncFestival(season: SeasonId, day: number, completedFestivals: Set<string>, forceActive = false): void {
    const active = forceActive || getSeasonDay(day) === 7;
    if (this.isFestivalActive === active && this.activeSeason === season) return;

    this.group.clear();
    this.flowerTokens.length = 0;
    this.starMesh = undefined;
    this.bonfireFlame = undefined;
    this.bonfireLight = undefined;
    this.isFestivalActive = active;
    this.activeSeason = active ? season : null;
    this.tokensCollected = 0;
    this.contestActive = false;

    if (!active) return;

    // Shared Cozy Town bunting banner poles across the plaza
    this.buildBuntingBanner(56, 54, 71, 54, season === 'spring' ? 0xff9eb5 : season === 'summer' ? 0xffc857 : season === 'autumn' ? 0xe87c3e : 0x8ad8f5);
    this.buildBuntingBanner(56, 62, 71, 62, season === 'spring' ? 0xffe066 : season === 'summer' ? 0x56d3c8 : season === 'autumn' ? 0xd94f3d : 0xf7e6a3);

    const bw = this.boothWorld;

    if (season === 'spring') {
      // Glowing pink lanterns + Festival Booth
      const booth = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.85, 0.9),
        new THREE.MeshStandardMaterial({ color: 0xffb3c8, roughness: 0.8, flatShading: true }),
      );
      booth.position.set(bw.x, bw.y + 0.425, bw.z);
      booth.castShadow = true;
      this.group.add(booth);

      for (const [lx, lz] of [[57, 56], [69, 56], [59, 60], [67, 60]]) {
        const lw = this.terrain.gridToWorld(lx + this.off, lz + this.off);
        const ly = this.terrain.getSurfaceY(lx + this.off, lz + this.off);
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.28, 8, 6),
          new THREE.MeshStandardMaterial({ color: 0xffb3d1, emissive: 0xff6ea1, emissiveIntensity: 1.1 }),
        );
        orb.position.set(lw.wx, ly + 1.4, lw.wz);
        const lgt = new THREE.PointLight(0xff8fb8, 3.0, 7, 1.5);
        lgt.position.set(lw.wx, ly + 1.4, lw.wz);
        this.group.add(orb, lgt);
      }

      if (!completedFestivals.has(this.getFestivalKey('spring'))) {
        const tokenCoords: [number, number][] = [
          [55, 53], [72, 53], [56, 63], [71, 63], [64, 51],
        ];
        const tMat = new THREE.MeshStandardMaterial({
          color: 0xff8fb8,
          emissive: 0xff4f8f,
          emissiveIntensity: 0.9,
          flatShading: true,
        });
        for (const [x, z] of tokenCoords) {
          const gx = x + this.off, gz = z + this.off;
          const tw = this.terrain.gridToWorld(gx, gz);
          const ty = this.terrain.getSurfaceY(gx, gz);
          const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), tMat);
          mesh.position.set(tw.wx, ty + 0.55, tw.wz);
          this.group.add(mesh);
          this.flowerTokens.push({ gx, gz, mesh, collected: false });
        }
      }
    } else if (season === 'summer') {
      // Festival Booth + Golden Coast Beach Bonfire
      const booth = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.85, 0.9),
        new THREE.MeshStandardMaterial({ color: 0x56d3c8, roughness: 0.78, flatShading: true }),
      );
      booth.position.set(bw.x, bw.y + 0.425, bw.z);
      booth.castShadow = true;
      this.group.add(booth);

      const bf = this.terrain.gridToWorld(58 + this.off, 99 + this.off);
      const fy = this.terrain.getSurfaceY(58 + this.off, 99 + this.off);
      const logs = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.7, 0.25, 7),
        new THREE.MeshStandardMaterial({ color: 0x6b442a, roughness: 0.92, flatShading: true }),
      );
      logs.position.set(bf.wx, fy + 0.12, bf.wz);
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.45, 1.15, 7),
        new THREE.MeshStandardMaterial({ color: 0xffaa3b, emissive: 0xff621f, emissiveIntensity: 1.5 }),
      );
      flame.position.set(bf.wx, fy + 0.75, bf.wz);
      const lgt = new THREE.PointLight(0xff9436, 7.0, 14, 1.3);
      lgt.position.set(bf.wx, fy + 1.2, bf.wz);
      this.bonfireFlame = flame;
      this.bonfireLight = lgt;
      this.group.add(logs, flame, lgt);
    } else if (season === 'autumn') {
      // Harvest Display Table with pumpkins & hay bales
      const table = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.75, 1.1),
        new THREE.MeshStandardMaterial({ color: 0xa86f42, roughness: 0.88, flatShading: true }),
      );
      table.position.set(bw.x, bw.y + 0.375, bw.z);
      table.castShadow = true;
      const pMat = new THREE.MeshStandardMaterial({ color: 0xf28c38, roughness: 0.75, flatShading: true });
      for (const ox of [-0.65, 0, 0.65]) {
        const pk = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), pMat);
        pk.scale.set(1.1, 0.8, 1.1);
        pk.position.set(bw.x + ox, bw.y + 0.92, bw.z);
        this.group.add(pk);
      }
      this.group.add(table);
    } else {
      // Winter Starlight Night: Giant glowing festive pine tree!
      const tree = new THREE.Group();
      tree.position.set(bw.x, bw.y, bw.z);
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.42, 0.9, 6),
        new THREE.MeshStandardMaterial({ color: 0x6b442a, roughness: 0.9 }),
      );
      trunk.position.y = 0.45;
      const foliageMat = new THREE.MeshStandardMaterial({ color: 0x2f6b47, roughness: 0.85, flatShading: true });
      for (let i = 0; i < 3; i++) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1.65 - i * 0.38, 1.55 - i * 0.15, 8), foliageMat);
        cone.position.y = 1.45 + i * 0.95;
        cone.castShadow = true;
        tree.add(cone);
      }
      const ornamentCols = [0xff6b6b, 0xffe066, 0x6cd0dc, 0xff9eb5];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = i % 2 === 0 ? 1.15 : 0.85;
        const y = i % 2 === 0 ? 1.4 : 2.35;
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 7, 6),
          new THREE.MeshStandardMaterial({ color: ornamentCols[i % 4], emissive: ornamentCols[i % 4], emissiveIntensity: 0.7 }),
        );
        orb.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        tree.add(orb);
      }
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.38, 0),
        new THREE.MeshStandardMaterial({ color: 0xffe46b, emissive: 0xffc83b, emissiveIntensity: 1.5 }),
      );
      star.position.y = 4.25;
      this.starMesh = star;
      const lgt = new THREE.PointLight(0xffe494, 8.5, 16, 1.3);
      lgt.position.y = 3.2;
      tree.add(star, lgt);
      this.group.add(tree);
    }
  }

  private buildBuntingBanner(x0: number, z0: number, x1: number, z1: number, color: number): void {
    const a = this.terrain.gridToWorld(x0 + this.off, z0 + this.off);
    const b = this.terrain.gridToWorld(x1 + this.off, z1 + this.off);
    const y = this.terrain.getSurfaceY(x0 + this.off, z0 + this.off);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x7c5030, roughness: 0.9 });
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.8, 0.16), postMat);
    p1.position.set(a.wx, y + 1.4, a.wz);
    const p2 = p1.clone();
    p2.position.set(b.wx, y + 1.4, b.wz);
    this.group.add(p1, p2);

    const flagMat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.25, side: THREE.DoubleSide });
    const count = 9;
    for (let i = 1; i <= count; i++) {
      const t = i / (count + 1);
      const flag = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 3), flagMat);
      flag.rotation.x = Math.PI;
      flag.position.set(
        THREE.MathUtils.lerp(a.wx, b.wx, t),
        y + 2.55 - Math.sin(t * Math.PI) * 0.42,
        THREE.MathUtils.lerp(a.wz, b.wz, t),
      );
      this.group.add(flag);
    }
  }

  public collectNearestToken(pos: THREE.Vector3): { worldPos: THREE.Vector3; count: number; done: boolean } | null {
    if (!this.isFestivalActive || this.activeSeason !== 'spring') return null;
    for (const tk of this.flowerTokens) {
      if (tk.collected) continue;
      if (Math.hypot(pos.x - tk.mesh.position.x, pos.z - tk.mesh.position.z) <= 1.7) {
        tk.collected = true;
        tk.mesh.visible = false;
        this.tokensCollected++;
        return {
          worldPos: tk.mesh.position.clone(),
          count: this.tokensCollected,
          done: this.tokensCollected >= this.flowerTokens.length,
        };
      }
    }
    return null;
  }

  public startFishingContest(): void {
    this.contestActive = true;
    this.contestTimeLeft = 60;
    this.contestCatchCount = 0;
  }

  public recordContestCatch(): { count: number; won: boolean } | null {
    if (!this.contestActive) return null;
    this.contestCatchCount++;
    if (this.contestCatchCount >= 3) {
      this.contestActive = false;
      return { count: this.contestCatchCount, won: true };
    }
    return { count: this.contestCatchCount, won: false };
  }

  public getStatusBanner(): string | null {
    if (!this.isFestivalActive || !this.activeSeason) return null;
    const info = FESTIVAL_INFO[this.activeSeason];
    if (this.contestActive) {
      return `🎣 Contest: ${Math.ceil(this.contestTimeLeft)}s (${this.contestCatchCount}/3)`;
    }
    if (this.activeSeason === 'spring' && this.flowerTokens.length > 0 && this.tokensCollected < this.flowerTokens.length) {
      return `${info.icon} ${info.name}: ${this.tokensCollected}/5 Tokens`;
    }
    return `${info.icon} ${info.name}!`;
  }

  public update(dt: number, elapsed: number, onContestTimeout?: () => void): void {
    if (!this.isFestivalActive) return;

    if (this.contestActive) {
      this.contestTimeLeft = Math.max(0, this.contestTimeLeft - dt);
      if (this.contestTimeLeft <= 0) {
        this.contestActive = false;
        onContestTimeout?.();
      }
    }

    for (const tk of this.flowerTokens) {
      if (!tk.collected) {
        tk.mesh.rotation.y = elapsed * 2.2;
        tk.mesh.position.y = this.terrain.getSurfaceY(tk.gx, tk.gz) + 0.55 + Math.sin(elapsed * 3.5 + tk.gx) * 0.1;
      }
    }
    if (this.starMesh) {
      this.starMesh.rotation.y = elapsed * 1.4;
      this.starMesh.scale.setScalar(1 + Math.sin(elapsed * 3.0) * 0.08);
    }
    if (this.bonfireFlame && this.bonfireLight) {
      const fl = Math.sin(elapsed * 12) * 0.14;
      this.bonfireFlame.scale.set(1 + fl * 0.3, 1 + fl, 1 + fl * 0.3);
      this.bonfireLight.intensity = 7.0 + fl * 3.5;
    }
  }
}
