import * as THREE from 'three';
import type { GridCoord } from '../types';
import { BUG_DEFS, CROP_DEFS, CURIOSITY_DEFS, FISH_DEFS, ORE_DEFS } from '../systems/ShopSystem';

export const MUSEUM_W = 26;
export const MUSEUM_D = 18;

interface SwimmingExhibit {
  group: THREE.Group;
  angle: number;
  radiusX: number;
  radiusZ: number;
  y: number;
  speed: number;
}

interface FlappingExhibit {
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  phase: number;
}

export class MuseumScene {
  public readonly group = new THREE.Group();
  public readonly spawnTile: GridCoord = { gx: 13, gz: 14 };
  public readonly exitTile: GridCoord = { gx: 13, gz: 16 };
  public readonly curatorTile: GridCoord = { gx: 13, gz: 9 };

  private readonly exhibitGroup = new THREE.Group();
  private readonly swimmingFish: SwimmingExhibit[] = [];
  private readonly flappingBugs: FlappingExhibit[] = [];
  private readonly exhibitMats = new Map<string, THREE.MeshStandardMaterial>();

  private getExhibitMat(key: string, make: () => THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
    let mat = this.exhibitMats.get(key);
    if (!mat) {
      mat = make();
      this.exhibitMats.set(key, mat);
    }
    return mat;
  }

  constructor() {
    this.group.name = 'MuseumScene';
    this.exhibitGroup.name = 'MuseumExhibits';

    // Bright airy museum lighting
    const hemi = new THREE.HemisphereLight(0xfffaf0, 0x9c8b78, 1.35);
    this.group.add(hemi);
    const key = new THREE.DirectionalLight(0xfff4df, 1.45);
    key.position.set(10, 18, 12);
    this.group.add(key);

    // 26x18 marble checkerboard floor
    const floorGeo = new THREE.BoxGeometry(1, 0.25, 1);
    const floorMat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.05 });
    const floorMesh = new THREE.InstancedMesh(floorGeo, floorMat, MUSEUM_W * MUSEUM_D);
    floorMesh.receiveShadow = true;
    const dummy = new THREE.Object3D();
    const mA = new THREE.Color(0xf7f2e8);
    const mB = new THREE.Color(0xe6dfd0);
    let idx = 0;
    for (let gz = 0; gz < MUSEUM_D; gz++) {
      for (let gx = 0; gx < MUSEUM_W; gx++) {
        const { wx, wz } = this.gridToWorld(gx, gz);
        dummy.position.set(wx, -0.125, wz);
        dummy.updateMatrix();
        floorMesh.setMatrixAt(idx, dummy.matrix);
        floorMesh.setColorAt(idx, (gx + gz) % 2 === 0 ? mA : mB);
        idx++;
      }
    }
    floorMesh.instanceMatrix.needsUpdate = true;
    if (floorMesh.instanceColor) floorMesh.instanceColor.needsUpdate = true;
    this.group.add(floorMesh);

    // Walls (North, West, East)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.78, flatShading: true });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x4ba3a8, roughness: 0.5 });
    const nWall = new THREE.Mesh(new THREE.BoxGeometry(MUSEUM_W + 0.8, 3.6, 0.5), wallMat);
    nWall.position.set(0, 1.8, -MUSEUM_D / 2 - 0.25);
    const wWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.6, MUSEUM_D + 0.8), wallMat);
    wWall.position.set(-MUSEUM_W / 2 - 0.25, 1.8, 0);
    const eWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.6, MUSEUM_D + 0.8), wallMat);
    eWall.position.set(MUSEUM_W / 2 + 0.25, 1.8, 0);
    const nTrim = new THREE.Mesh(new THREE.BoxGeometry(MUSEUM_W + 0.6, 0.24, 0.6), trimMat);
    nTrim.position.set(0, 3.65, -MUSEUM_D / 2 - 0.25);
    this.group.add(nWall, wWall, eWall, nTrim);

    // Wing 1: West Aquarium Tank (glowing turquoise glass!)
    const tankPos = this.gridToWorld(4.5, 7.5);
    const tankBase = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.7, 9.6),
      new THREE.MeshStandardMaterial({ color: 0x7d766b, roughness: 0.8, flatShading: true }),
    );
    tankBase.position.set(tankPos.wx, 0.35, tankPos.wz);
    const tankWater = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 2.2, 9.2),
      new THREE.MeshStandardMaterial({
        color: 0x3ec4d8,
        emissive: 0x166d85,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.34,
        roughness: 0.15,
        depthWrite: false,
      }),
    );
    tankWater.position.set(tankPos.wx, 1.8, tankPos.wz);
    this.group.add(tankBase, tankWater);

    // Wing 2: Center-North Fossil & Gem Pedestal plinths
    const pedMat = new THREE.MeshStandardMaterial({ color: 0xd9cfc0, roughness: 0.75, flatShading: true });
    for (let i = 0; i < 6; i++) {
      const gx = 9 + (i % 3) * 4;
      const gz = i < 3 ? 3 : 6;
      const pw = this.gridToWorld(gx, gz);
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.95), pedMat);
      ped.position.set(pw.wx, 0.45, pw.wz);
      this.group.add(ped);
    }

    // Wing 3: East Bug & Flora Terrarium case
    const terPos = this.gridToWorld(21.5, 7.5);
    const terBase = new THREE.Mesh(
      new THREE.BoxGeometry(5.4, 0.68, 9.6),
      new THREE.MeshStandardMaterial({ color: 0x7c5a3f, roughness: 0.85, flatShading: true }),
    );
    terBase.position.set(terPos.wx, 0.34, terPos.wz);
    const terFloor = new THREE.Mesh(
      new THREE.BoxGeometry(5.1, 0.1, 9.3),
      new THREE.MeshStandardMaterial({ color: 0x6cb862, roughness: 0.9 }),
    );
    terFloor.position.set(terPos.wx, 0.72, terPos.wz);
    const terGlass = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 2.0, 9.4),
      new THREE.MeshStandardMaterial({
        color: 0xe6fff2,
        transparent: true,
        opacity: 0.22,
        roughness: 0.1,
        depthWrite: false,
      }),
    );
    terGlass.position.set(terPos.wx, 1.75, terPos.wz);
    this.group.add(terBase, terFloor, terGlass);

    // Curator Desk & NPC (center)
    const cw = this.gridToWorld(this.curatorTile.gx, this.curatorTile.gz);
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.85, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x8a5b38, roughness: 0.84, flatShading: true }),
    );
    desk.position.set(cw.wx, 0.425, cw.wz);
    this.group.add(desk);

    const curator = new THREE.Group();
    curator.position.set(cw.wx, 0, cw.wz - 0.85);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.32, 4, 8), new THREE.MeshStandardMaterial({ color: 0x4ba3a8, roughness: 0.8 }));
    body.position.y = 0.42;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf4cfb0, roughness: 0.8 }));
    head.position.y = 0.9;
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.14, 8), new THREE.MeshStandardMaterial({ color: 0x3f3630, roughness: 0.8 }));
    hat.position.y = 1.15;
    curator.add(body, head, hat);
    this.group.add(curator);

    // Exit Mat
    const ex = this.gridToWorld(this.exitTile.gx, this.exitTile.gz);
    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.05, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x4ba3a8, roughness: 0.9 }),
    );
    mat.position.set(ex.wx, 0.025, ex.wz);
    this.group.add(mat);

    this.group.add(this.exhibitGroup);
  }

  public syncDonations(donations: Set<string>): void {
    this.exhibitGroup.clear();
    this.swimmingFish.length = 0;
    this.flappingBugs.length = 0;

    let fishIdx = 0;
    let gemIdx = 0;
    let bugIdx = 0;

    const tankCenter = this.gridToWorld(4.5, 7.5);
    const terCenter = this.gridToWorld(21.5, 7.5);

    for (const key of donations) {
      const [kind, id] = key.split(':');
      if (kind === 'fish') {
        const def = FISH_DEFS[id as keyof typeof FISH_DEFS];
        if (!def) continue;
        const fishMat = this.getExhibitMat(`fish:${def.color}`, () => new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.4 }));
        const fg = new THREE.Group();
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), fishMat);
        body.scale.set(1.4, 0.85, 0.65);
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 4), fishMat);
        tail.rotation.z = Math.PI / 2;
        tail.position.x = -0.34;
        fg.add(body, tail);
        this.exhibitGroup.add(fg);
        this.swimmingFish.push({
          group: fg,
          angle: fishIdx * 1.1,
          radiusX: 1.1 + (fishIdx % 3) * 0.45,
          radiusZ: 2.2 + (fishIdx % 3) * 0.7,
          y: 1.15 + (fishIdx % 4) * 0.38,
          speed: 0.65 + (fishIdx % 3) * 0.16,
        });
        fishIdx++;
      } else if (kind === 'curiosity' || kind === 'ore') {
        const gx = 9 + (gemIdx % 3) * 4;
        const gz = (Math.floor(gemIdx / 3) % 2 === 0) ? 3 : 6;
        const pw = this.gridToWorld(gx, gz);
        const color =
          kind === 'ore'
            ? (ORE_DEFS[id as keyof typeof ORE_DEFS]?.color ?? '#f2c144')
            : id === 'fossil'
              ? '#e6dcc8'
              : id === 'pearlShell'
                ? '#f7e6ff'
                : '#ffd4a3';
        const gemMat = this.getExhibitMat(`gem:${color}`, () =>
          new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.2, roughness: 0.28 }),
        );
        const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), gemMat);
        mesh.position.set(pw.wx + ((gemIdx >= 6) ? 0.28 : 0), 1.32, pw.wz);
        this.exhibitGroup.add(mesh);
        void CURIOSITY_DEFS;
        gemIdx++;
      } else if (kind === 'bug' || kind === 'crop') {
        const ox = ((bugIdx % 2) - 0.5) * 2.2;
        const oz = -3.0 + Math.floor(bugIdx / 2) * 1.6;
        if (kind === 'bug') {
          const def = BUG_DEFS[id as keyof typeof BUG_DEFS];
          const col = def?.color ?? 0xff8c2b;
          const bg = new THREE.Group();
          bg.position.set(terCenter.wx + ox, 1.55 + (bugIdx % 3) * 0.22, terCenter.wz + oz);
          const wingGeo = new THREE.BoxGeometry(0.26, 0.02, 0.2);
          wingGeo.translate(0.13, 0, 0);
          const wMat = this.getExhibitMat(`bug:${col}`, () => new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide }));
          const wingL = new THREE.Mesh(wingGeo, wMat);
          const wingR = new THREE.Mesh(wingGeo, wMat);
          wingR.rotation.y = Math.PI;
          bg.add(wingL, wingR);
          this.exhibitGroup.add(bg);
          this.flappingBugs.push({ wingL, wingR, phase: bugIdx * 1.3 });
        } else {
          const cropCol = id === 'strawberry' ? 0xeb5360 : id === 'pumpkin' ? 0xf29235 : 0xf7e6ff;
          const cropMat = this.getExhibitMat(`crop:${cropCol}`, () => new THREE.MeshStandardMaterial({ color: cropCol, roughness: 0.55 }));
          const cm = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), cropMat);
          cm.position.set(terCenter.wx + ox, 1.05, terCenter.wz + oz);
          this.exhibitGroup.add(cm);
          void CROP_DEFS;
        }
        bugIdx++;
      }
    }

    // Keep unused warning quiet
    void tankCenter;
  }

  public gridToWorld(gx: number, gz: number): { wx: number; wz: number } {
    return { wx: gx - MUSEUM_W / 2 + 0.5, wz: gz - MUSEUM_D / 2 + 0.5 };
  }

  public worldToGrid(wx: number, wz: number): GridCoord {
    return { gx: Math.floor(wx + MUSEUM_W / 2), gz: Math.floor(wz + MUSEUM_D / 2) };
  }

  public isWalkable(wx: number, wz: number): boolean {
    const { gx, gz } = this.worldToGrid(wx, wz);
    if (gx < 1 || gx >= MUSEUM_W - 1 || gz < 1 || gz >= MUSEUM_D - 1) return false;
    // Aquarium tank footprint
    if (gx >= 2 && gx <= 7 && gz >= 3 && gz <= 12) return false;
    // Terrarium footprint
    if (gx >= 19 && gx <= 24 && gz >= 3 && gz <= 12) return false;
    // Curator desk
    if (gx >= 12 && gx <= 14 && gz === 9) return false;
    return true;
  }

  public isNearExit(wx: number, wz: number): boolean {
    const e = this.gridToWorld(this.exitTile.gx, this.exitTile.gz);
    return Math.hypot(wx - e.wx, wz - e.wz) <= 1.8;
  }

  public isNearCurator(wx: number, wz: number): boolean {
    const c = this.gridToWorld(this.curatorTile.gx, this.curatorTile.gz);
    return Math.hypot(wx - c.wx, wz - c.wz) <= 2.3;
  }

  public update(elapsed: number): void {
    const tc = this.gridToWorld(4.5, 7.5);
    for (const f of this.swimmingFish) {
      const a = elapsed * f.speed + f.angle;
      const nx = tc.wx + Math.cos(a) * f.radiusX;
      const nz = tc.wz + Math.sin(a) * f.radiusZ;
      f.group.position.set(nx, f.y + Math.sin(elapsed * 2 + f.angle) * 0.1, nz);
      f.group.rotation.y = Math.atan2(-Math.sin(a) * f.radiusX, Math.cos(a) * f.radiusZ) + Math.PI / 2;
    }
    for (const b of this.flappingBugs) {
      const flap = Math.sin(elapsed * 12 + b.phase) * 0.85;
      b.wingL.rotation.z = flap;
      b.wingR.rotation.z = -flap;
    }
  }
}
