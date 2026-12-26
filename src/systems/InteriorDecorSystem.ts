import * as THREE from 'three';
import type { IndoorFurnitureId, PlacedFurniture } from '../types';
import { INDOOR_DEFS } from './ShopSystem';
import type { InteriorRoom } from '../world/InteriorRoom';

interface FurnitureInstance {
  data: PlacedFurniture;
  mesh: THREE.Group;
  flickerLight?: THREE.PointLight;
  flameMesh?: THREE.Mesh;
}

export class InteriorDecorSystem {
  public readonly group = new THREE.Group();
  public isDecorMode = false;
  public activeId: IndoorFurnitureId = 'rug';
  public previewRotation: 0 | 1 | 2 | 3 = 0;

  private readonly room: InteriorRoom;
  private readonly floorItems = new Map<string, FurnitureInstance>();
  private readonly solidItems = new Map<string, FurnitureInstance>();
  private readonly previewGroup = new THREE.Group();
  private readonly previewHighlight: THREE.Mesh;
  private previewGhost: THREE.Group | null = null;
  private lastGhostId: IndoorFurnitureId | null = null;

  constructor(room: InteriorRoom) {
    this.room = room;
    this.group.name = 'InteriorDecorSystem';

    this.previewHighlight = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.92),
      new THREE.MeshBasicMaterial({
        color: 0x8df0a8,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
      }),
    );
    this.previewHighlight.rotation.x = -Math.PI / 2;
    this.previewHighlight.position.y = 0.03;
    this.previewGroup.add(this.previewHighlight);
    this.previewGroup.visible = false;
    this.group.add(this.previewGroup);
  }

  private key(gx: number, gz: number): string {
    return `${gx},${gz}`;
  }

  public rotatePreview(): void {
    this.previewRotation = ((this.previewRotation + 1) % 4) as 0 | 1 | 2 | 3;
  }

  public isBlocked(gx: number, gz: number): boolean {
    if (!this.room.inBounds(gx, gz)) return true;
    if (this.room.isBedTile(gx, gz)) return true;
    return this.solidItems.has(this.key(gx, gz));
  }

  public canPlaceAt(gx: number, gz: number, id: IndoorFurnitureId): boolean {
    if (!this.room.inBounds(gx, gz)) return false;
    if (this.room.isBedTile(gx, gz) || this.room.isExitTile(gx, gz)) return false;
    const def = INDOOR_DEFS[id];
    const k = this.key(gx, gz);
    if (def.isFloorLayer) return !this.floorItems.has(k);
    return !this.solidItems.has(k);
  }

  public placeAt(gx: number, gz: number, id: IndoorFurnitureId, rotation: 0 | 1 | 2 | 3): boolean {
    if (!this.canPlaceAt(gx, gz, id)) return false;
    const def = INDOOR_DEFS[id];
    const built = this.buildFurnitureMesh(id, false);
    const { wx, wz } = this.room.gridToWorld(gx, gz);
    built.mesh.position.set(wx, 0, wz);
    built.mesh.rotation.y = rotation * (Math.PI / 2);
    this.group.add(built.mesh);

    const inst: FurnitureInstance = {
      data: { id, gx, gz, rotation },
      mesh: built.mesh,
      flickerLight: built.flickerLight,
      flameMesh: built.flameMesh,
    };
    if (def.isFloorLayer) this.floorItems.set(this.key(gx, gz), inst);
    else this.solidItems.set(this.key(gx, gz), inst);
    return true;
  }

  /** Picks up furniture at (gx, gz) — prioritizes solid item over floor rug — and returns its id. */
  public pickupAt(gx: number, gz: number): IndoorFurnitureId | null {
    const k = this.key(gx, gz);
    const solid = this.solidItems.get(k);
    if (solid) {
      this.group.remove(solid.mesh);
      this.solidItems.delete(k);
      return solid.data.id;
    }
    const floor = this.floorItems.get(k);
    if (floor) {
      this.group.remove(floor.mesh);
      this.floorItems.delete(k);
      return floor.data.id;
    }
    return null;
  }

  public hasAnyAt(gx: number, gz: number): boolean {
    const k = this.key(gx, gz);
    return this.solidItems.has(k) || this.floorItems.has(k);
  }

  public hasFireplace(): boolean {
    for (const v of this.solidItems.values()) {
      if (v.data.id === 'fireplace') return true;
    }
    return false;
  }

  public serialize(): PlacedFurniture[] {
    const out: PlacedFurniture[] = [];
    for (const v of this.floorItems.values()) out.push({ ...v.data });
    for (const v of this.solidItems.values()) out.push({ ...v.data });
    return out;
  }

  public loadFromSave(items: PlacedFurniture[]): void {
    for (const v of this.floorItems.values()) this.group.remove(v.mesh);
    for (const v of this.solidItems.values()) this.group.remove(v.mesh);
    this.floorItems.clear();
    this.solidItems.clear();
    for (const item of items) {
      this.placeAt(item.gx, item.gz, item.id, item.rotation);
    }
  }

  public update(elapsed: number, targetGx: number, targetGz: number, canAffordOrOwn: boolean): void {
    // Flicker fireplace lights gently
    for (const v of this.solidItems.values()) {
      if (v.flickerLight) {
        const f = Math.sin(elapsed * 9.5 + v.data.gx) * 0.5 + Math.cos(elapsed * 14.3) * 0.35;
        v.flickerLight.intensity = 4.2 + f * 0.85;
      }
      if (v.flameMesh) {
        const s = 0.9 + Math.sin(elapsed * 12.0 + v.data.gz) * 0.14;
        v.flameMesh.scale.set(1, s, 1);
      }
    }

    if (!this.isDecorMode || !this.room.inBounds(targetGx, targetGz)) {
      this.previewGroup.visible = false;
      return;
    }

    this.previewGroup.visible = true;
    const { wx, wz } = this.room.gridToWorld(targetGx, targetGz);
    this.previewGroup.position.set(wx, 0, wz);

    const valid = this.canPlaceAt(targetGx, targetGz, this.activeId) && canAffordOrOwn;
    (this.previewHighlight.material as THREE.MeshBasicMaterial).color.setHex(valid ? 0x8df0a8 : 0xf29a8d);

    if (this.lastGhostId !== this.activeId) {
      if (this.previewGhost) this.previewGroup.remove(this.previewGhost);
      this.previewGhost = this.buildFurnitureMesh(this.activeId, true).mesh;
      this.previewGroup.add(this.previewGhost);
      this.lastGhostId = this.activeId;
    }
    if (this.previewGhost) {
      this.previewGhost.rotation.y = this.previewRotation * (Math.PI / 2);
    }
  }

  private buildFurnitureMesh(
    id: IndoorFurnitureId,
    isGhost: boolean,
  ): { mesh: THREE.Group; flickerLight?: THREE.PointLight; flameMesh?: THREE.Mesh } {
    const g = new THREE.Group();
    const mkMat = (color: number, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.82,
        flatShading: true,
        transparent: isGhost,
        opacity: isGhost ? 0.55 : 1,
        ...extra,
      });

    if (id === 'rug') {
      const border = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.03, 0.96), mkMat(0xdf826e));
      border.position.y = 0.015;
      border.receiveShadow = !isGhost;
      const inner = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.036, 0.74), mkMat(0xfff1d6));
      inner.position.y = 0.019;
      inner.receiveShadow = !isGhost;
      g.add(border, inner);
      return { mesh: g };
    }

    if (id === 'table') {
      const wood = mkMat(0xb8814d);
      const dark = mkMat(0x7c5033);
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.78), wood);
      top.position.y = 0.52;
      top.castShadow = !isGhost;
      top.receiveShadow = !isGhost;
      g.add(top);
      for (const sx of [-0.34, 0.34]) {
        for (const sz of [-0.28, 0.28]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), dark);
          leg.position.set(sx, 0.25, sz);
          leg.castShadow = !isGhost;
          g.add(leg);
        }
      }
      return { mesh: g };
    }

    if (id === 'bookshelf') {
      const frame = mkMat(0x8a5b38);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.38, 0.42), frame);
      body.position.set(0, 0.69, -0.18);
      body.castShadow = !isGhost;
      body.receiveShadow = !isGhost;
      g.add(body);
      const bookColors = [0xd96b62, 0x62a87c, 0x5c8fc9, 0xf2c14e, 0xa875c4];
      for (const ry of [0.34, 0.72, 1.08]) {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.06, 0.44), mkMat(0x6b4428));
        shelf.position.set(0, ry - 0.14, -0.16);
        g.add(shelf);
        for (let i = 0; i < 4; i++) {
          const book = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, 0.24, 0.24),
            mkMat(bookColors[(i + Math.round(ry * 5)) % bookColors.length]),
          );
          book.position.set(-0.26 + i * 0.17, ry, -0.08);
          g.add(book);
        }
      }
      return { mesh: g };
    }

    if (id === 'pottedPlant') {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.34, 8), mkMat(0xc97352));
      pot.position.y = 0.17;
      pot.castShadow = !isGhost;
      const leaf1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), mkMat(0x62b55b));
      leaf1.position.set(0, 0.56, 0);
      leaf1.castShadow = !isGhost;
      const leaf2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 0), mkMat(0x82cf72));
      leaf2.position.set(0.16, 0.74, 0.08);
      leaf2.castShadow = !isGhost;
      g.add(pot, leaf1, leaf2);
      return { mesh: g };
    }

    if (id === 'floorLamp') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.08, 10), mkMat(0x6b4c35));
      base.position.y = 0.04;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.18, 8), mkMat(0x8a6445));
      pole.position.y = 0.62;
      pole.castShadow = !isGhost;
      const shadeMat = mkMat(0xffe7a8, { emissive: 0xffc066, emissiveIntensity: isGhost ? 0.2 : 1.05 });
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.34, 10), shadeMat);
      shade.position.y = 1.24;
      shade.castShadow = !isGhost;
      g.add(base, pole, shade);
      if (!isGhost) {
        const light = new THREE.PointLight(0xffcf80, 3.6, 7.5, 1.45);
        light.position.set(0, 1.22, 0);
        g.add(light);
      }
      return { mesh: g };
    }

    if (id === 'welcomeWreath') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 8, 16), mkMat(0x56964b));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.06;
      const bow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.14), mkMat(0xe65f4b));
      bow.position.set(0, 0.1, 0.3);
      g.add(ring, bow);
      return { mesh: g };
    }

    if (id === 'starryRug') {
      const rug = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.04, 1.18), mkMat(0x283663));
      rug.position.y = 0.02;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), new THREE.MeshStandardMaterial({ color: 0xffd966, emissive: 0xffc845, emissiveIntensity: 0.45 }));
      star.scale.set(1, 0.25, 1);
      star.position.y = 0.05;
      g.add(rug, star);
      return { mesh: g };
    }

    if (id === 'celestialLamp') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.1, 10), mkMat(0x303b66));
      base.position.y = 0.05;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.25, 6), mkMat(0xf4c95d));
      pole.position.y = 0.68;
      const orbMat = new THREE.MeshStandardMaterial({ color: 0xe6f2ff, emissive: 0x8cc8ff, emissiveIntensity: 1.0 });
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 1), orbMat);
      orb.position.y = 1.38;
      const pl = new THREE.PointLight(0x9cd0ff, 2.2, 8, 1.5);
      pl.position.y = 1.38;
      g.add(base, pole, orb, pl);
      return { mesh: g };
    }

    // Brick Fireplace
    const brick = mkMat(0xb05d47);
    const mantle = mkMat(0x7c4e32);
    const dark = mkMat(0x2d2420);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.05, 0.56), brick);
    base.position.set(0, 0.525, -0.14);
    base.castShadow = !isGhost;
    base.receiveShadow = !isGhost;
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.14, 0.66), mantle);
    top.position.set(0, 1.08, -0.12);
    top.castShadow = !isGhost;
    const flue = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.36), brick);
    flue.position.set(0, 1.44, -0.2);
    flue.castShadow = !isGhost;
    const firebox = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.48, 0.18), dark);
    firebox.position.set(0, 0.28, 0.08);
    const flameMat = mkMat(0xffa63d, { emissive: 0xff7b29, emissiveIntensity: isGhost ? 0.2 : 2.1 });
    const flameMesh = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 6), flameMat);
    flameMesh.position.set(0, 0.24, 0.13);
    g.add(base, top, flue, firebox, flameMesh);

    if (!isGhost) {
      const flickerLight = new THREE.PointLight(0xff9b4a, 4.2, 8.5, 1.4);
      flickerLight.position.set(0, 0.55, 0.45);
      g.add(flickerLight);
      return { mesh: g, flickerLight, flameMesh };
    }
    return { mesh: g };
  }
}
