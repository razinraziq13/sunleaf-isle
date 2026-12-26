import * as THREE from 'three';
import type { CropType, GridCoord, InventoryState, SeasonId } from '../types';
import type { TerrainGrid } from '../world/TerrainGrid';

export const LIGHTHOUSE_COST = { wood: 30, iron: 10, coins: 400 };
export const WINDMILL_COST = { wood: 25, copper: 8, coins: 350 };

export interface BundleDef {
  id: SeasonId;
  label: string;
  icon: string;
  requirementText: string;
  rewardLabel: string;
  canDonate: (inv: InventoryState) => boolean;
  consume: (inv: InventoryState) => void;
}

export const COMMUNITY_BUNDLES: BundleDef[] = [
  {
    id: 'spring',
    label: 'Spring Harvest Bundle',
    icon: '🌸',
    requirementText: '2 Turnips + 1 Strawberry',
    rewardLabel: 'Swift Boots (+20% Sprint Speed)',
    canDonate: (inv) => (inv.crops.turnip ?? 0) >= 2 && (inv.crops.strawberry ?? 0) >= 1,
    consume: (inv) => {
      inv.crops.turnip -= 2;
      inv.crops.strawberry -= 1;
    },
  },
  {
    id: 'summer',
    label: 'Summer Sun Bundle',
    icon: '☀️',
    requirementText: '1 Summer Melon + 1 Sea Bass',
    rewardLabel: 'Expanded Backpack (+25% Sell Bonus)',
    canDonate: (inv) => (inv.crops.melon ?? 0) >= 1 && (inv.fish.seaBass ?? 0) >= 1,
    consume: (inv) => {
      inv.crops.melon -= 1;
      inv.fish.seaBass -= 1;
    },
  },
  {
    id: 'autumn',
    label: 'Autumn Bounty Bundle',
    icon: '🍂',
    requirementText: '1 Pumpkin + 1 Autumn Yam',
    rewardLabel: 'Hot Air Balloon → Sky Cloud Islet!',
    canDonate: (inv) => (inv.crops.pumpkin ?? 0) >= 1 && (inv.crops.yam ?? 0) >= 1,
    consume: (inv) => {
      inv.crops.pumpkin -= 1;
      inv.crops.yam -= 1;
    },
  },
  {
    id: 'winter',
    label: 'Winter Starlight Bundle',
    icon: '❄️',
    requirementText: '1 Winter Frostberry + 1 Copper Ore',
    rewardLabel: 'Town Legend Crown (+300g Gift)',
    canDonate: (inv) => (inv.crops.frostberry ?? 0) >= 1 && (inv.ores.copper ?? 0) >= 1,
    consume: (inv) => {
      inv.crops.frostberry -= 1;
      inv.ores.copper -= 1;
    },
  },
];

export class CommunityProjectSystem {
  public readonly group = new THREE.Group();
  public lighthouseBuilt = false;
  public windmillBuilt = false;
  public windmillCrop: CropType | null = null;
  public windmillReady = false;
  public readonly completedBundles = new Set<SeasonId>();

  private readonly lighthouseGroup = new THREE.Group();
  private readonly lighthouseBeamPivot = new THREE.Group();
  private readonly lighthouseBeamMat: THREE.MeshBasicMaterial;
  private readonly windmillGroup = new THREE.Group();
  private readonly windmillSailsPivot = new THREE.Group();
  private readonly balloonGroup = new THREE.Group();

  public readonly lighthouseTile: GridCoord = { gx: 90, gz: 20 };
  public readonly windmillTile: GridCoord = { gx: 35, gz: 49 };
  public readonly balloonTile: GridCoord = { gx: 86, gz: 23 };
  private readonly terrain: TerrainGrid;
  public readonly windmillWorld = new THREE.Vector3();
  public readonly balloonWorld = new THREE.Vector3();

  constructor(terrain: TerrainGrid) {
    this.terrain = terrain;
    this.group.name = 'CommunityProjects';
    const off = Math.floor((terrain.size - 128) / 2);
    this.lighthouseTile = { gx: 90 + off, gz: 20 + off };
    this.windmillTile = { gx: 35 + off, gz: 49 + off };
    this.balloonTile = { gx: 86 + off, gz: 23 + off };

    // 1. Cliffside Lighthouse (red-and-white striped tower with rotating golden beam!)
    const lw = terrain.gridToWorld(this.lighthouseTile.gx, this.lighthouseTile.gz);
    const ly = terrain.getSurfaceY(this.lighthouseTile.gx, this.lighthouseTile.gz);
    this.lighthouseGroup.position.set(lw.wx, ly, lw.wz);
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.72, flatShading: true });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xd94b43, roughness: 0.72, flatShading: true });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.85, flatShading: true });
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xffe89c,
      emissive: 0xffc642,
      emissiveIntensity: 1.6,
      roughness: 0.25,
    });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, 0.4, 10), new THREE.MeshStandardMaterial({ color: 0x9b9288, roughness: 0.9 }));
    base.position.y = 0.2;
    this.lighthouseGroup.add(base);
    for (let i = 0; i < 4; i++) {
      const rBot = 0.88 - i * 0.08;
      const rTop = 0.8 - i * 0.08;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 0.95, 10), i % 2 === 0 ? whiteMat : redMat);
      seg.position.y = 0.85 + i * 0.95;
      seg.castShadow = true;
      this.lighthouseGroup.add(seg);
    }
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.62, 0.14, 10), darkMat);
    deck.position.y = 4.25;
    const lampRoom = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.72, 10), lampMat);
    lampRoom.position.y = 4.65;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.68, 10), redMat);
    cap.position.y = 5.34;
    this.lighthouseGroup.add(deck, lampRoom, cap);

    this.lighthouseBeamMat = new THREE.MeshBasicMaterial({
      color: 0xffe885,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.lighthouseBeamPivot.position.set(0, 4.65, 0);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 16, 12, 1, true), this.lighthouseBeamMat);
    beam.rotation.z = -Math.PI / 2;
    beam.position.x = 8;
    this.lighthouseBeamPivot.add(beam);
    this.lighthouseGroup.add(this.lighthouseBeamPivot);
    this.lighthouseGroup.visible = false;
    this.group.add(this.lighthouseGroup);

    // 2. Farm Windmill (rotating wooden sails!)
    const ww = terrain.gridToWorld(this.windmillTile.gx, this.windmillTile.gz);
    const wy = terrain.getSurfaceY(this.windmillTile.gx, this.windmillTile.gz);
    this.windmillWorld.set(ww.wx, wy, ww.wz);
    this.windmillGroup.position.set(ww.wx, wy, ww.wz);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xb7aa98, roughness: 0.88, flatShading: true });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8f5d38, roughness: 0.82, flatShading: true });
    const clothMat = new THREE.MeshStandardMaterial({ color: 0xfff5dc, roughness: 0.85, flatShading: true });

    const wTower = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.96, 3.2, 8), stoneMat);
    wTower.position.y = 1.6;
    wTower.castShadow = true;
    const wRoof = new THREE.Mesh(new THREE.ConeGeometry(0.82, 0.85, 8), redMat);
    wRoof.position.y = 3.55;
    wRoof.castShadow = true;
    this.windmillSailsPivot.position.set(0, 2.75, 0.72);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.85, 0.08), woodMat);
      spar.position.y = 0.95;
      const sail = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.45, 0.04), clothMat);
      sail.position.set(0.24, 1.1, 0.02);
      arm.add(spar, sail);
      this.windmillSailsPivot.add(arm);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.18, 8), woodMat);
    hub.rotation.x = Math.PI / 2;
    this.windmillSailsPivot.add(hub);
    this.windmillGroup.add(wTower, wRoof, this.windmillSailsPivot);
    this.windmillGroup.visible = false;
    this.group.add(this.windmillGroup);

    // 3. Hot Air Balloon -> Sky Cloud Islet (unlocked when 3 seasonal bundles complete!)
    const bw = terrain.gridToWorld(this.balloonTile.gx, this.balloonTile.gz);
    const by = terrain.getSurfaceY(this.balloonTile.gx, this.balloonTile.gz);
    this.balloonWorld.set(bw.wx, by, bw.wz);
    this.balloonGroup.position.set(bw.wx, by, bw.wz);
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.95), woodMat);
    basket.position.y = 0.35;
    basket.castShadow = true;
    const envelope = new THREE.Mesh(
      new THREE.SphereGeometry(1.35, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xf47a60, roughness: 0.72, flatShading: true }),
    );
    envelope.scale.set(1, 1.22, 1);
    envelope.position.y = 3.15;
    envelope.castShadow = true;
    const stripe = new THREE.Mesh(
      new THREE.TorusGeometry(1.33, 0.14, 6, 14),
      new THREE.MeshStandardMaterial({ color: 0xffe066, roughness: 0.65 }),
    );
    stripe.rotation.x = Math.PI / 2;
    stripe.position.y = 3.1;
    for (const [rx, rz] of [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]]) {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 4), darkMat);
      rope.position.set(rx, 1.25, rz);
      this.balloonGroup.add(rope);
    }
    this.balloonGroup.add(basket, envelope, stripe);
    this.balloonGroup.visible = false;
    this.group.add(this.balloonGroup);
  }

  public hasSwiftBoots(): boolean {
    return this.completedBundles.has('spring');
  }

  public hasBackpackBonus(): boolean {
    return this.completedBundles.has('summer');
  }

  public isBalloonUnlocked(): boolean {
    return this.completedBundles.has('autumn') || this.completedBundles.size >= 3;
  }

  public applyVisibility(): void {
    this.lighthouseGroup.visible = this.lighthouseBuilt;
    this.windmillGroup.visible = this.windmillBuilt;
    this.balloonGroup.visible = this.isBalloonUnlocked();
    const lc = this.terrain.getCell(this.lighthouseTile.gx, this.lighthouseTile.gz);
    if (lc && this.lighthouseBuilt) lc.blocked = true;
    const wc = this.terrain.getCell(this.windmillTile.gx, this.windmillTile.gz);
    if (wc && this.windmillBuilt) wc.blocked = true;
  }

  public isNearWindmill(pos: THREE.Vector3): boolean {
    return this.windmillBuilt && Math.hypot(pos.x - this.windmillWorld.x, pos.z - this.windmillWorld.z) <= 2.35;
  }

  public isNearBalloon(pos: THREE.Vector3): boolean {
    return this.isBalloonUnlocked() && Math.hypot(pos.x - this.balloonWorld.x, pos.z - this.balloonWorld.z) <= 2.5;
  }

  public advanceMorning(): boolean {
    if (this.windmillBuilt && this.windmillCrop && !this.windmillReady) {
      this.windmillReady = true;
      return true;
    }
    return false;
  }

  public update(dt: number, elapsed: number, isTwilight: boolean): void {
    if (this.lighthouseBuilt) {
      this.lighthouseBeamPivot.rotation.y += dt * 0.72;
      this.lighthouseBeamPivot.visible = isTwilight;
      this.lighthouseBeamMat.opacity = isTwilight ? 0.28 + Math.sin(elapsed * 2) * 0.05 : 0;
    }
    if (this.windmillBuilt) {
      this.windmillSailsPivot.rotation.z -= dt * (this.windmillCrop ? 1.8 : 0.75);
    }
    if (this.balloonGroup.visible) {
      this.balloonGroup.position.y = this.balloonWorld.y + Math.sin(elapsed * 1.4) * 0.14;
    }
  }
}
