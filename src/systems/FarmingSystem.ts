import * as THREE from 'three';
import type { CropData, CropType, SeasonId } from '../types';
import { isInsideGreenhouse } from '../world/IslandGenerator';
import { CROP_DEFS } from './ShopSystem';
import type { TerrainGrid } from '../world/TerrainGrid';

interface CropInstance {
  gx: number;
  gz: number;
  cropType: CropType;
  daysGrown: number;
  visualStage: 0 | 1 | 2;
  group: THREE.Group;
  glowRing?: THREE.Mesh;
  glowMat?: THREE.MeshStandardMaterial;
  popProgress: number;
}

export class FarmingSystem {
  public readonly group = new THREE.Group();
  private readonly terrain: TerrainGrid;
  private readonly crops = new Map<string, CropInstance>();

  constructor(terrain: TerrainGrid) {
    this.terrain = terrain;
    this.group.name = 'Crops';
  }

  private key(gx: number, gz: number): string {
    return `${gx},${gz}`;
  }

  private getVisualStage(cropType: CropType, daysGrown: number): 0 | 1 | 2 {
    const growDays = CROP_DEFS[cropType].growDays;
    if (daysGrown >= growDays) return 2;
    if (daysGrown > 0) return 1;
    return 0;
  }

  public hasCrop(gx: number, gz: number): boolean {
    return this.crops.has(this.key(gx, gz));
  }

  public isMature(gx: number, gz: number): boolean {
    const c = this.crops.get(this.key(gx, gz));
    return !!c && c.visualStage === 2;
  }

  public getCrop(gx: number, gz: number): (CropData & { visualStage: 0 | 1 | 2 }) | null {
    const c = this.crops.get(this.key(gx, gz));
    if (!c) return null;
    return {
      gx: c.gx,
      gz: c.gz,
      cropType: c.cropType,
      daysGrown: c.daysGrown,
      visualStage: c.visualStage,
    };
  }

  public plantCrop(gx: number, gz: number, cropType: CropType, daysGrown = 0, animate = true): void {
    const k = this.key(gx, gz);
    this.removeCropMesh(k);

    const visualStage = this.getVisualStage(cropType, daysGrown);
    const built = this.buildCropMesh(cropType, visualStage);
    const { wx, wz } = this.terrain.gridToWorld(gx, gz);
    const baseY = this.terrain.getSurfaceY(gx, gz);
    built.group.position.set(wx, baseY + 0.01, wz);

    if (animate) {
      built.group.scale.set(0.2, 0.2, 0.2);
    }

    this.group.add(built.group);
    this.crops.set(k, {
      gx,
      gz,
      cropType,
      daysGrown,
      visualStage,
      group: built.group,
      glowRing: built.glowRing,
      glowMat: built.glowMat,
      popProgress: animate ? 0 : 1,
    });
  }

  /** Returns the harvested CropType, or null if not mature. Regrowing crops (strawberry) reset to mid-growth. */
  public harvestCrop(gx: number, gz: number): CropType | null {
    const k = this.key(gx, gz);
    const inst = this.crops.get(k);
    if (!inst || inst.visualStage < 2) return null;

    const harvestedType = inst.cropType;
    if (CROP_DEFS[harvestedType].regrows) {
      this.plantCrop(gx, gz, harvestedType, Math.max(1, CROP_DEFS[harvestedType].growDays - 1), true);
    } else {
      this.removeCropMesh(k);
    }
    return harvestedType;
  }

  private removeCropMesh(k: string): void {
    const existing = this.crops.get(k);
    if (existing) {
      this.group.remove(existing.group);
      this.crops.delete(k);
    }
  }

  /** Advances every crop standing on a watered tile by 1 day of growth (winter pauses growth outside the unlocked Greenhouse). */
  public advanceWateredCrops(season: SeasonId = 'spring', greenhouseUnlocked = false): number {
    let grown = 0;
    const toGrow: { gx: number; gz: number; cropType: CropType; nextDays: number }[] = [];
    for (const c of this.crops.values()) {
      const winterHardy = c.cropType === 'frostberry';
      if (season === 'winter' && !winterHardy && !(greenhouseUnlocked && isInsideGreenhouse(c.gx, c.gz))) continue;
      const cell = this.terrain.getCell(c.gx, c.gz);
      const maxDays = CROP_DEFS[c.cropType].growDays;
      if (cell && cell.type === 'watered' && c.daysGrown < maxDays) {
        toGrow.push({ gx: c.gx, gz: c.gz, cropType: c.cropType, nextDays: c.daysGrown + 1 });
      }
    }
    for (const item of toGrow) {
      this.plantCrop(item.gx, item.gz, item.cropType, item.nextDays, false);
      grown++;
    }
    return grown;
  }

  private buildCropMesh(
    cropType: CropType,
    stage: 0 | 1 | 2,
  ): {
    group: THREE.Group;
    glowRing?: THREE.Mesh;
    glowMat?: THREE.MeshStandardMaterial;
  } {
    const g = new THREE.Group();
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x62bd58, roughness: 0.78, flatShading: true });
    const leafLightMat = new THREE.MeshStandardMaterial({ color: 0x82d66b, roughness: 0.78, flatShading: true });

    // Shared sprout stage
    if (stage === 0) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.14, 5), leafMat);
      stem.position.y = 0.07;
      for (const side of [-1, 1]) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.085, 7, 5), leafLightMat);
        leaf.scale.set(1.3, 0.35, 0.7);
        leaf.position.set(side * 0.09, 0.15, 0);
        leaf.rotation.z = side * -0.45;
        leaf.castShadow = true;
        g.add(leaf);
      }
      g.add(stem);
      return { group: g };
    }

    if (cropType === 'turnip') {
      if (stage === 1) {
        const bulb = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 10, 8),
          new THREE.MeshStandardMaterial({ color: 0xf7eef8, roughness: 0.7, flatShading: true }),
        );
        bulb.scale.set(1.05, 0.7, 1.05);
        bulb.position.y = 0.06;
        bulb.castShadow = true;
        g.add(bulb);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 5), i % 2 === 0 ? leafMat : leafLightMat);
          leaf.position.set(Math.cos(a) * 0.1, 0.24, Math.sin(a) * 0.1);
          leaf.rotation.z = -Math.cos(a) * 0.55;
          leaf.rotation.x = Math.sin(a) * 0.55;
          leaf.castShadow = true;
          g.add(leaf);
        }
        return { group: g };
      }

      const glowMat = new THREE.MeshStandardMaterial({
        color: 0xfff8f2,
        emissive: 0xffe49c,
        emissiveIntensity: 0.28,
        roughness: 0.52,
        flatShading: true,
      });
      const purpleMat = new THREE.MeshStandardMaterial({
        color: 0xa66bc9,
        emissive: 0xd9a8ff,
        emissiveIntensity: 0.22,
        roughness: 0.55,
        flatShading: true,
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), glowMat);
      bulb.scale.set(1.05, 0.92, 1.05);
      bulb.position.y = 0.18;
      bulb.castShadow = true;
      g.add(bulb);

      const crownTint = new THREE.Mesh(
        new THREE.SphereGeometry(0.243, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.44),
        purpleMat,
      );
      crownTint.scale.set(1.05, 0.92, 1.05);
      crownTint.position.y = 0.18;
      g.add(crownTint);

      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.2;
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.36, 5), i % 2 === 0 ? leafMat : leafLightMat);
        leaf.position.set(Math.cos(a) * 0.08, 0.48, Math.sin(a) * 0.08);
        leaf.rotation.z = -Math.cos(a) * 0.42;
        leaf.rotation.x = Math.sin(a) * 0.42;
        leaf.castShadow = true;
        g.add(leaf);
      }

      const glowRing = this.createGlowRing(0xffe484);
      g.add(glowRing);
      return { group: g, glowRing, glowMat };
    }

    if (cropType === 'strawberry') {
      // Lush green bush for both stage 1 and stage 2
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 0), leafMat);
      bush.scale.set(1.15, 0.85, 1.15);
      bush.position.y = 0.19;
      bush.castShadow = true;
      g.add(bush);

      if (stage === 1) {
        const blossomMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
        for (const [ox, oy, oz] of [[-0.14, 0.28, 0.14], [0.16, 0.24, 0.12], [0.02, 0.35, -0.14]]) {
          const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), blossomMat);
          b.position.set(ox, oy, oz);
          g.add(b);
        }
        return { group: g };
      }

      const glowMat = new THREE.MeshStandardMaterial({
        color: 0xe84c5a,
        emissive: 0xff8a95,
        emissiveIntensity: 0.26,
        roughness: 0.45,
        flatShading: true,
      });
      const berryOffsets: [number, number, number][] = [
        [-0.16, 0.2, 0.2],
        [0.16, 0.18, 0.18],
        [0, 0.3, 0.19],
        [-0.15, 0.26, -0.16],
        [0.15, 0.24, -0.16],
      ];
      for (const [ox, oy, oz] of berryOffsets) {
        const berry = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 7), glowMat);
        berry.scale.set(0.92, 1.12, 0.92);
        berry.position.set(ox, oy, oz);
        berry.castShadow = true;
        g.add(berry);
      }

      const glowRing = this.createGlowRing(0xff9aa6);
      g.add(glowRing);
      return { group: g, glowRing, glowMat };
    }

    // Seasonal Signature Crops (Summer Melon, Autumn Yam, Winter Frostberry)
    if (cropType === 'melon' || cropType === 'yam' || cropType === 'frostberry') {
      const bodyColor = cropType === 'melon' ? 0x62bd68 : cropType === 'yam' ? 0xa359a3 : 0x7fd4ff;
      const emissiveColor = cropType === 'melon' ? 0x3b8a42 : cropType === 'yam' ? 0x6a316a : 0x5ab8f0;
      const mat = new THREE.MeshStandardMaterial({
        color: bodyColor,
        emissive: stage === 2 ? emissiveColor : 0x000000,
        emissiveIntensity: stage === 2 ? 0.35 : 0,
        roughness: 0.7,
        flatShading: true,
      });
      const r = stage === 1 ? 0.14 : cropType === 'melon' ? 0.27 : 0.21;
      const body = new THREE.Mesh(
        cropType === 'yam' ? new THREE.CapsuleGeometry(r * 0.65, r * 0.9, 5, 8) : new THREE.DodecahedronGeometry(r, 0),
        mat,
      );
      body.position.y = r * 0.85;
      body.castShadow = true;
      g.add(body);
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), leafLightMat);
      leaf.scale.set(1.2, 0.35, 0.8);
      leaf.position.set(0, r * 1.75, 0);
      g.add(leaf);
      if (stage === 2) {
        const ring = this.createGlowRing(cropType === 'frostberry' ? 0xb5ecff : 0xffe48a);
        g.add(ring);
        return { group: g, glowRing: ring, glowMat: mat };
      }
      return { group: g };
    }

    // Pumpkin
    if (stage === 1) {
      const vine = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 5, 12), leafMat);
      vine.rotation.x = Math.PI / 2;
      vine.position.y = 0.06;
      g.add(vine);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), i % 2 === 0 ? leafMat : leafLightMat);
        leaf.scale.set(1.2, 0.4, 1.2);
        leaf.position.set(Math.cos(a) * 0.18, 0.14, Math.sin(a) * 0.18);
        leaf.castShadow = true;
        g.add(leaf);
      }
      return { group: g };
    }

    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xf28d35,
      emissive: 0xffbe6b,
      emissiveIntensity: 0.22,
      roughness: 0.56,
      flatShading: true,
    });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), glowMat);
    body.scale.set(1.12, 0.82, 1.12);
    body.position.y = 0.22;
    body.castShadow = true;
    g.add(body);

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.055, 0.18, 6),
      new THREE.MeshStandardMaterial({ color: 0x4f7d3a, roughness: 0.88, flatShading: true }),
    );
    stem.position.set(0.02, 0.48, 0);
    stem.rotation.z = -0.25;
    stem.castShadow = true;
    g.add(stem);

    const glowRing = this.createGlowRing(0xffc970);
    g.add(glowRing);
    return { group: g, glowRing, glowMat };
  }

  private createGlowRing(color: number): THREE.Mesh {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.4, 18),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.035;
    return ring;
  }

  public update(dt: number, elapsed: number): void {
    for (const c of this.crops.values()) {
      if (c.popProgress < 1) {
        c.popProgress = Math.min(1, c.popProgress + dt * 5.2);
        const p = c.popProgress;
        const s = Math.min(1.18, p * 1.32) - (p > 0.72 ? (p - 0.72) * 0.65 : 0);
        c.group.scale.set(s, s, s);
      } else {
        // Gentle world-offset breeze sway across planted fields
        c.group.rotation.z = Math.sin(elapsed * 1.9 + c.gx * 0.65 + c.gz * 0.5) * 0.045;
        if (c.visualStage === 2) {
          const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.8 + c.gx + c.gz);
          c.group.scale.set(1 + pulse * 0.04, 1 + pulse * 0.055, 1 + pulse * 0.04);
          if (c.glowMat) c.glowMat.emissiveIntensity = 0.2 + pulse * 0.26;
          if (c.glowRing) {
            const mat = c.glowRing.material as THREE.MeshBasicMaterial;
            mat.opacity = 0.35 + pulse * 0.35;
            const rs = 0.92 + pulse * 0.16;
            c.glowRing.scale.set(rs, rs, 1);
          }
        }
      }
    }
  }

  public serialize(): CropData[] {
    return Array.from(this.crops.values()).map((c) => ({
      gx: c.gx,
      gz: c.gz,
      cropType: c.cropType,
      daysGrown: c.daysGrown,
    }));
  }

  public loadFromSave(crops: CropData[]): void {
    for (const k of Array.from(this.crops.keys())) {
      this.removeCropMesh(k);
    }
    for (const c of crops) {
      this.plantCrop(c.gx, c.gz, c.cropType, c.daysGrown, false);
    }
  }
}
