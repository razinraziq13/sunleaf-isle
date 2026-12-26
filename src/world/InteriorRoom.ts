import * as THREE from 'three';

export const ROOM_SIZE = 10;

export class InteriorRoom {
  public readonly group = new THREE.Group();
  private readonly windowGlassMat: THREE.MeshStandardMaterial;
  private readonly bedTiles = new Set<string>(['1,1', '2,1', '1,2', '2,2']);
  private readonly exitTiles = new Set<string>(['4,9', '5,9']);
  private readonly mirrorTile = { gx: 8, gz: 1 };
  private readonly tier2Group = new THREE.Group();
  private readonly tier3Group = new THREE.Group();
  public currentTier: 1 | 2 | 3 = 1;

  constructor() {
    this.group.name = 'InteriorRoom';

    // Warm dedicated interior lighting
    const hemi = new THREE.HemisphereLight(0xfff4e0, 0x7c5a40, 1.18);
    this.group.add(hemi);

    const key = new THREE.DirectionalLight(0xffe8c6, 1.65);
    key.position.set(6, 11, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    const cam = key.shadow.camera;
    cam.left = -8; cam.right = 8; cam.top = 8; cam.bottom = -8; cam.near = 1; cam.far = 28;
    this.group.add(key);

    // 10x10 oak floor tiles via InstancedMesh
    const floorGeo = new THREE.BoxGeometry(1, 0.24, 1);
    const floorMat = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0.0 });
    const floorMesh = new THREE.InstancedMesh(floorGeo, floorMat, ROOM_SIZE * ROOM_SIZE);
    floorMesh.receiveShadow = true;
    const dummy = new THREE.Object3D();
    const plankA = new THREE.Color(0xc99a69);
    const plankB = new THREE.Color(0xb88959);
    let idx = 0;
    for (let gz = 0; gz < ROOM_SIZE; gz++) {
      for (let gx = 0; gx < ROOM_SIZE; gx++) {
        const { wx, wz } = this.gridToWorld(gx, gz);
        dummy.position.set(wx, -0.12, wz);
        dummy.updateMatrix();
        floorMesh.setMatrixAt(idx, dummy.matrix);
        floorMesh.setColorAt(idx, (gx + gz) % 2 === 0 ? plankA : plankB);
        idx++;
      }
    }
    floorMesh.instanceMatrix.needsUpdate = true;
    if (floorMesh.instanceColor) floorMesh.instanceColor.needsUpdate = true;
    this.group.add(floorMesh);

    // Cutaway outer base rim
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x6b452c, roughness: 0.88, flatShading: true });
    const wallTopMat = new THREE.MeshStandardMaterial({ color: 0xfff3e0, roughness: 0.88, flatShading: true });
    const wainscotMat = new THREE.MeshStandardMaterial({ color: 0xd9b892, roughness: 0.86, flatShading: true });

    // North back wall (z = -5.12)
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(ROOM_SIZE + 0.4, 3.0, 0.28), wallTopMat);
    northWall.position.set(0, 1.5, -ROOM_SIZE / 2 - 0.14);
    northWall.receiveShadow = true;
    northWall.castShadow = true;
    this.group.add(northWall);

    const northWainscot = new THREE.Mesh(new THREE.BoxGeometry(ROOM_SIZE + 0.2, 1.0, 0.08), wainscotMat);
    northWainscot.position.set(0, 0.5, -ROOM_SIZE / 2 + 0.02);
    northWainscot.receiveShadow = true;
    this.group.add(northWainscot);

    const northRail = new THREE.Mesh(new THREE.BoxGeometry(ROOM_SIZE + 0.4, 0.14, 0.34), trimMat);
    northRail.position.set(0, 3.05, -ROOM_SIZE / 2 - 0.14);
    this.group.add(northRail);

    // West back wall (x = -5.12)
    const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.0, ROOM_SIZE + 0.4), wallTopMat);
    westWall.position.set(-ROOM_SIZE / 2 - 0.14, 1.5, 0);
    westWall.receiveShadow = true;
    westWall.castShadow = true;
    this.group.add(westWall);

    const westWainscot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, ROOM_SIZE + 0.2), wainscotMat);
    westWainscot.position.set(-ROOM_SIZE / 2 + 0.02, 0.5, 0);
    westWainscot.receiveShadow = true;
    this.group.add(westWainscot);

    const westRail = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, ROOM_SIZE + 0.4), trimMat);
    westRail.position.set(-ROOM_SIZE / 2 - 0.14, 3.05, 0);
    this.group.add(westRail);

    // Framed Window on North wall reflecting outdoor weather/time
    this.windowGlassMat = new THREE.MeshStandardMaterial({
      color: 0xaee0f7,
      emissive: 0xaee0f7,
      emissiveIntensity: 0.72,
      roughness: 0.2,
    });
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 0.14), trimMat);
    winFrame.position.set(1.2, 1.85, -ROOM_SIZE / 2 + 0.04);
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(1.82, 1.08, 0.16), this.windowGlassMat);
    winGlass.position.set(1.2, 1.85, -ROOM_SIZE / 2 + 0.05);
    const winBarV = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.12, 0.2), trimMat);
    winBarV.position.set(1.2, 1.85, -ROOM_SIZE / 2 + 0.06);
    const winBarH = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.09, 0.2), trimMat);
    winBarH.position.set(1.2, 1.85, -ROOM_SIZE / 2 + 0.06);
    this.group.add(winFrame, winGlass, winBarV, winBarH);

    // Player's Cozy Bed (NW corner occupying gx 1..2, gz 1..2)
    this.buildBed();

    // Standing Wooden Wardrobe Mirror (NE wall: gx 8, gz 1)
    this.buildWardrobeMirror();
    this.buildTierExpansions();

    // Front Door Exit Welcome Rug (south center: gx 4..5, gz 9)
    const rugMat = new THREE.MeshStandardMaterial({ color: 0x89ba7a, roughness: 0.92, flatShading: true });
    const rugTrim = new THREE.MeshStandardMaterial({ color: 0x5c8b52, roughness: 0.9 });
    const exitBorder = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.04, 0.86), rugTrim);
    exitBorder.position.set(0, 0.02, 4.5);
    exitBorder.receiveShadow = true;
    const exitRug = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.05, 0.68), rugMat);
    exitRug.position.set(0, 0.028, 4.5);
    exitRug.receiveShadow = true;
    this.group.add(exitBorder, exitRug);
  }

  private buildBed(): void {
    const bed = new THREE.Group();
    const p = this.gridToWorld(1.5, 1.5);
    bed.position.set(p.wx, 0, p.wz);

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8c5c39, roughness: 0.85, flatShading: true });
    const sheetMat = new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.9 });
    const quiltMat = new THREE.MeshStandardMaterial({ color: 0xe38470, roughness: 0.88, flatShading: true });
    const pillowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, flatShading: true });

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.34, 1.88), woodMat);
    frame.position.y = 0.22;
    frame.castShadow = true;
    frame.receiveShadow = true;

    const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.92, 0.16), woodMat);
    headboard.position.set(0, 0.48, -0.88);
    headboard.castShadow = true;

    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.22, 1.72), sheetMat);
    mattress.position.set(0, 0.42, 0.02);
    mattress.receiveShadow = true;

    const quilt = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.2, 1.12), quiltMat);
    quilt.position.set(0, 0.46, 0.34);
    quilt.castShadow = true;
    quilt.receiveShadow = true;

    const pillow = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.18, 0.46), pillowMat);
    pillow.position.set(0, 0.56, -0.52);
    pillow.castShadow = true;

    bed.add(frame, headboard, mattress, quilt, pillow);
    this.group.add(bed);
  }

  private buildWardrobeMirror(): void {
    const p = this.gridToWorld(this.mirrorTile.gx, this.mirrorTile.gz);
    const g = new THREE.Group();
    g.position.set(p.wx, 0, p.wz);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8c5c39, roughness: 0.82, flatShading: true });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xc2ecfa,
      emissive: 0x73bfd9,
      emissiveIntensity: 0.35,
      roughness: 0.12,
      metalness: 0.35,
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.45), woodMat);
    base.position.y = 0.09;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.85, 0.14), woodMat);
    frame.position.set(0, 1.05, -0.05);
    frame.castShadow = true;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.56, 0.16), glassMat);
    glass.position.set(0, 1.05, -0.04);
    g.add(base, frame, glass);
    this.group.add(g);
  }

  public isMirrorTile(gx: number, gz: number): boolean {
    return gx === this.mirrorTile.gx && gz === this.mirrorTile.gz;
  }

  public isNearMirror(wx: number, wz: number): boolean {
    const p = this.gridToWorld(this.mirrorTile.gx, this.mirrorTile.gz);
    return Math.hypot(wx - p.wx, wz - p.wz) <= 1.85;
  }

  public updateWindowTint(color: THREE.Color, isTwilight: boolean): void {
    this.windowGlassMat.color.copy(color);
    this.windowGlassMat.emissive.copy(color);
    this.windowGlassMat.emissiveIntensity = isTwilight ? 0.55 : 0.9;
  }

  public gridToWorld(gx: number, gz: number): { wx: number; wz: number } {
    const half = (ROOM_SIZE - 1) / 2;
    return { wx: gx - half, wz: gz - half };
  }

  public worldToGrid(wx: number, wz: number): { gx: number; gz: number } {
    const half = (ROOM_SIZE - 1) / 2;
    return { gx: Math.round(wx + half), gz: Math.round(wz + half) };
  }

  public inBounds(gx: number, gz: number): boolean {
    return gx >= 0 && gx < ROOM_SIZE && gz >= 0 && gz < ROOM_SIZE;
  }

  public isBedTile(gx: number, gz: number): boolean {
    return this.bedTiles.has(`${gx},${gz}`);
  }

  public isNearBed(wx: number, wz: number): boolean {
    const p = this.gridToWorld(1.5, 1.5);
    return Math.hypot(wx - p.wx, wz - p.wz) <= 1.95;
  }

  public isExitTile(gx: number, gz: number): boolean {
    return this.exitTiles.has(`${gx},${gz}`);
  }

  public isNearExit(wx: number, wz: number): boolean {
    const p = this.gridToWorld(4.5, 9.0);
    return Math.hypot(wx - p.wx, wz - p.wz) <= 1.65;
  }

  private buildTierExpansions(): void {
    const plankMat = new THREE.MeshStandardMaterial({ color: 0xb88959, roughness: 0.85, flatShading: true });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xfff3e0, roughness: 0.88, flatShading: true });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x6b452c, roughness: 0.86, flatShading: true });
    const counterMat = new THREE.MeshStandardMaterial({ color: 0xe6d6bc, roughness: 0.78 });

    // Tier 2: Homestead Expansion (east kitchen wing + warm counter nook!)
    const wing2 = new THREE.Mesh(new THREE.BoxGeometry(4, 0.24, 12), plankMat);
    wing2.position.set(7, -0.12, 1);
    wing2.receiveShadow = true;
    const wing2Wall = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.0, 0.28), wallMat);
    wing2Wall.position.set(7, 1.5, -5.14);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.86, 0.9), trimMat);
    counter.position.set(6.8, 0.43, -4.35);
    counter.castShadow = true;
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.08, 0.98), counterMat);
    counterTop.position.set(6.8, 0.9, -4.35);
    const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshStandardMaterial({ color: 0x6fa8b8, metalness: 0.3, roughness: 0.4 }));
    kettle.position.set(6.2, 1.1, -4.35);
    this.tier2Group.add(wing2, wing2Wall, counter, counterTop, kettle);
    this.tier2Group.visible = false;
    this.group.add(this.tier2Group);

    // Tier 3: Grand Island Villa (extra south-east loft & grand hearth fireplace!)
    const wing3 = new THREE.Mesh(new THREE.BoxGeometry(6, 0.24, 2), plankMat);
    wing3.position.set(6, -0.12, 8);
    wing3.receiveShadow = true;
    const loft = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.42, 3.0), trimMat);
    loft.position.set(7.1, 0.21, 5.2);
    loft.receiveShadow = true;
    const loftRug = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 2.0), new THREE.MeshStandardMaterial({ color: 0xc95b4e, roughness: 0.9 }));
    loftRug.position.set(7.1, 0.45, 5.2);
    const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.1, 0.8), new THREE.MeshStandardMaterial({ color: 0x8f6b58, roughness: 0.9 }));
    hearth.position.set(8.2, 1.05, -4.5);
    const fireGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshStandardMaterial({ color: 0xffa630, emissive: 0xff7b24, emissiveIntensity: 1.2 }));
    fireGlow.position.set(8.2, 0.55, -4.1);
    this.tier3Group.add(wing3, loft, loftRug, hearth, fireGlow);
    this.tier3Group.visible = false;
    this.group.add(this.tier3Group);
  }

  public setTier(tier: 1 | 2 | 3): void {
    this.currentTier = tier;
    this.tier2Group.visible = tier >= 2;
    this.tier3Group.visible = tier >= 3;
  }

  public getDoorSpawnPos(): { wx: number; wz: number } {
    return this.gridToWorld(4.5, 8.0);
  }
}
