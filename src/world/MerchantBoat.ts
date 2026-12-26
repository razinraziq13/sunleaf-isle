import * as THREE from 'three';
import type { TerrainGrid } from './TerrainGrid';

export class MerchantBoat {
  public readonly group = new THREE.Group();
  public readonly boatWorld = new THREE.Vector3();
  public isDocked = false;
  private readonly lanterns: THREE.PointLight[] = [];

  constructor(terrain: TerrainGrid, pierRect: { x0: number; z0: number; x1: number; z1: number }) {
    this.group.name = 'MerchantBoat';
    const px = (pierRect.x0 + pierRect.x1) / 2 + 3.4;
    const pz = pierRect.z1 - 2.0;
    const w = terrain.gridToWorld(px, pz);
    this.boatWorld.set(w.wx, 0, w.wz);
    this.group.position.copy(this.boatWorld);

    // Colorful Merchant Ship hull & striped sails
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x6e4326, roughness: 0.85, flatShading: true });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xf4c95d, roughness: 0.6 });
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.85, side: THREE.DoubleSide });
    const tealMat = new THREE.MeshStandardMaterial({ color: 0x2e8b8b, roughness: 0.75 });

    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.78, 4.8), hullMat);
    hull.position.y = 0.25;
    hull.castShadow = true;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.16, 4.94), trimMat);
    rail.position.y = 0.66;
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 1.4), tealMat);
    crate.position.set(-0.35, 1.0, -0.8);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.8, 8), hullMat);
    mast.position.set(0, 2.5, 0.35);
    const sail = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.85, 0.08), sailMat);
    sail.position.set(0, 3.05, 0.45);
    const banner = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 1.1), new THREE.MeshStandardMaterial({ color: 0xe65f4b }));
    banner.position.set(0, 4.35, -0.15);

    // Captain Koko (chibi sea captain w/ sailor cap!)
    const koko = new THREE.Group();
    koko.position.set(0.65, 0.68, 1.25);
    const coat = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.22, 5, 10), new THREE.MeshStandardMaterial({ color: 0x244675 }));
    coat.position.y = 0.36;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), new THREE.MeshStandardMaterial({ color: 0xf4cfa8 }));
    head.position.y = 0.82;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.16, 10), sailMat);
    cap.position.y = 1.06;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 10), trimMat);
    band.position.y = 1.0;
    koko.add(coat, head, cap, band);

    // Hanging bow & stern golden lanterns
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffe8a6, emissive: 0xffb347, emissiveIntensity: 1.0 });
    for (const lz of [-2.35, 2.35]) {
      const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), bulbMat);
      bulb.position.set(0, 1.35, lz);
      const pl = new THREE.PointLight(0xffb85c, 1.8, 9, 1.5);
      pl.position.set(0, 1.35, lz);
      this.lanterns.push(pl);
      this.group.add(bulb, pl);
    }

    this.group.add(hull, rail, crate, mast, sail, banner, koko);
    this.group.visible = false;
  }

  public syncDay(day: number): boolean {
    const dayOfSeason = ((Math.max(1, day) - 1) % 7) + 1;
    this.isDocked = dayOfSeason === 3 || dayOfSeason === 6;
    this.group.visible = this.isDocked;
    return this.isDocked;
  }

  public isNearBoat(pos: THREE.Vector3): boolean {
    if (!this.isDocked) return false;
    return Math.hypot(pos.x - this.boatWorld.x, pos.z - this.boatWorld.z) <= 5.2;
  }

  public update(elapsed: number, isTwilight: boolean): void {
    if (!this.isDocked) return;
    this.group.position.y = Math.sin(elapsed * 1.6) * 0.1;
    this.group.rotation.z = Math.sin(elapsed * 1.1) * 0.035;
    for (const pl of this.lanterns) {
      pl.intensity = isTwilight ? 4.8 : 0.9;
    }
  }
}
