import { groundShadow } from './ProceduralTextures';
import * as THREE from 'three';
import type { BugId, GridCoord, TimeOfDay } from '../types';
import type { TerrainGrid } from './TerrainGrid';

interface Butterfly {
  bugId: 'monarch' | 'blueMorpho';
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  radius: number;
  speed: number;
  phase: number;
  respawnTimer: number;
}

interface Firefly {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  respawnTimer: number;
}

interface GroundBug {
  bugId: 'ladybug' | 'goldenBeetle';
  group: THREE.Group;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  respawnTimer: number;
}

interface FishShadow {
  group: THREE.Group;
  tail: THREE.Mesh;
  baseX: number;
  baseZ: number;
  radiusX: number;
  radiusZ: number;
  speed: number;
  phase: number;
}

interface Critter {
  kind: 'bunny' | 'duck' | 'deer' | 'squirrel' | 'crab' | 'seagull' | 'fox' | 'frog';
  group: THREE.Group;
  homeTile: GridCoord;
  pos: THREE.Vector3;
  facing: number;
  state: 'idle' | 'move' | 'scurry';
  timer: number;
  target: THREE.Vector3 | null;
  hopPhase: number;
}

export class WildlifeSystem {
  public readonly group = new THREE.Group();
  private readonly terrain: TerrainGrid;
  private readonly butterflies: Butterfly[] = [];
  private readonly fireflies: Firefly[] = [];
  private readonly groundBugs: GroundBug[] = [];
  private readonly fishShadows: FishShadow[] = [];
  private readonly critters: Critter[] = [];

  constructor(terrain: TerrainGrid) {
    this.terrain = terrain;
    this.group.name = 'WildlifeSystem';

    this.buildButterflies();
    this.buildFireflies();
    this.buildGroundBugs();
    this.buildFishShadows();
    this.buildCritters();
    this.buildBiomeWildlife();
  }

  private buildBiomeWildlife(): void {
    const off = Math.floor((this.terrain.size - 128) / 2);
    const spawn = (kind: Critter['kind'], gx: number, gz: number) => {
      const tx = gx + off;
      const tz = gz + off;
      const safe = this.terrain.findNearestWalkableTile(tx, tz);
      const { wx, wz } = this.terrain.gridToWorld(safe.gx, safe.gz);
      const y = this.terrain.getSurfaceY(safe.gx, safe.gz);
      const g = new THREE.Group();
      if (kind === 'deer') {
        const mat = new THREE.MeshStandardMaterial({ color: 0xb87a4b, roughness: 0.85, flatShading: true });
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.85), mat);
        body.position.y = 0.62;
        const neck = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.46, 0.22), mat);
        neck.position.set(0, 0.92, 0.34);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.32), mat);
        head.position.set(0, 1.15, 0.44);
        const antMat = new THREE.MeshStandardMaterial({ color: 0x6e4f35 });
        for (const sx of [-0.1, 0.1]) {
          const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.28, 5), antMat);
          ant.position.set(sx, 1.34, 0.38);
          ant.rotation.z = sx > 0 ? -0.35 : 0.35;
          g.add(ant);
        }
        g.add(body, neck, head);
      } else if (kind === 'squirrel') {
        const mat = new THREE.MeshStandardMaterial({ color: 0x9e5f34, roughness: 0.88, flatShading: true });
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 6), mat);
        body.position.y = 0.18;
        const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.2, 4, 6), mat);
        tail.position.set(0, 0.32, -0.18);
        tail.rotation.x = -0.5;
        g.add(body, tail);
      } else if (kind === 'crab') {
        const mat = new THREE.MeshStandardMaterial({ color: 0xe85a48, roughness: 0.6, flatShading: true });
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.24), mat);
        body.position.y = 0.1;
        for (const sx of [-0.22, 0.22]) {
          const claw = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), mat);
          claw.position.set(sx, 0.14, 0.12);
          g.add(claw);
        }
        g.add(body);
      } else if (kind === 'seagull') {
        const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.42), white);
        const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 0.18), white);
        wingL.position.set(-0.28, 0.04, 0);
        const wingR = wingL.clone();
        wingR.position.x = 0.28;
        g.add(body, wingL, wingR);
      } else if (kind === 'fox') {
        const orange = new THREE.MeshStandardMaterial({ color: 0xd96b27, roughness: 0.85, flatShading: true });
        const white = new THREE.MeshStandardMaterial({ color: 0xfff8eb });
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.3, 0.66), orange);
        body.position.y = 0.3;
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 4), orange);
        head.rotation.x = Math.PI / 2;
        head.position.set(0, 0.44, 0.42);
        const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.28, 4, 6), orange);
        tail.position.set(0, 0.3, -0.4);
        tail.rotation.x = 1.1;
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), white);
        tip.position.set(0, 0.38, -0.58);
        g.add(body, head, tail, tip);
      } else {
        // frog
        const green = new THREE.MeshStandardMaterial({ color: 0x57b847, roughness: 0.6, flatShading: true });
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.15, 7, 6), green);
        body.scale.set(1.15, 0.78, 1.0);
        body.position.y = 0.11;
        g.add(body);
      }
      const startY = kind === 'seagull' ? y + 4.8 : y;
      const pos = new THREE.Vector3(wx, startY, wz);
      g.position.copy(pos);
      if (kind !== 'seagull') groundShadow(g, 0.55, 0.55);
      this.group.add(g);
      this.critters.push({
        kind,
        group: g,
        homeTile: safe,
        pos,
        facing: Math.random() * Math.PI * 2,
        state: 'idle',
        timer: 1.5 + Math.random() * 2.5,
        target: null,
        hopPhase: Math.random() * 6,
      });
    };

    // Pine Woods
    spawn('deer', 28, 28);
    spawn('deer', 43, 24);
    spawn('squirrel', 35, 22);
    // Golden Coast
    spawn('crab', 36, 97);
    spawn('crab', 74, 96);
    spawn('seagull', 58, 102);
    spawn('seagull', 78, 98);
    // Wildflower Meadow / Riverlands
    spawn('fox', 99, 55);
    spawn('fox', 104, 68);
    spawn('frog', 94, 62);
    spawn('frog', 84, 72);
  }

  public getPhotoSubjects(): { id: string; label: string; reward: number; pos: THREE.Vector3 }[] {
    const meta: Record<Critter['kind'], { label: string; reward: number }> = {
      bunny: { label: 'Meadow Bunny', reward: 40 },
      duck: { label: 'River Duck', reward: 40 },
      deer: { label: 'Woodland Deer', reward: 75 },
      squirrel: { label: 'Pine Squirrel', reward: 55 },
      crab: { label: 'Sand Crab', reward: 50 },
      seagull: { label: 'Coastal Seagull', reward: 60 },
      fox: { label: 'Red Fox', reward: 80 },
      frog: { label: 'Pond Frog', reward: 50 },
    };
    return this.critters.map((c) => ({
      id: `wildlife_${c.kind}`,
      label: meta[c.kind].label,
      reward: meta[c.kind].reward,
      pos: c.pos,
    }));
  }

  private buildButterflies(): void {
    const wingGeo = new THREE.BoxGeometry(0.24, 0.02, 0.19);
    wingGeo.translate(0.12, 0, 0);
    const bodyMat = new THREE.MeshBasicMaterial({ color: 0x3b2c24 });
    const bodyGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.16, 5);
    bodyGeo.rotateX(Math.PI / 2);

    const spots: [number, number][] = [
      [27, 55], [32, 57], [38, 56], [24, 62], [35, 63],
      [58, 55], [64, 54], [69, 57], [96, 56], [100, 60],
    ];

    spots.forEach(([gx, gz], i) => {
      const { wx, wz } = this.terrain.gridToWorld(gx, gz);
      const wy = this.terrain.getSurfaceY(gx, gz) + 1.05 + (i % 3) * 0.25;

      const isBlue = i % 3 === 1;
      const mat = new THREE.MeshBasicMaterial({ color: isBlue ? 0x36a2ff : 0xff8c2b, side: THREE.DoubleSide });
      const g = new THREE.Group();
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      const leftWing = new THREE.Mesh(wingGeo, mat);
      const rightWing = new THREE.Mesh(wingGeo, mat);
      rightWing.rotation.y = Math.PI;
      g.add(body, leftWing, rightWing);
      g.position.set(wx, wy, wz);
      this.group.add(g);

      this.butterflies.push({
        bugId: isBlue ? 'blueMorpho' : 'monarch',
        group: g,
        leftWing,
        rightWing,
        baseX: wx,
        baseY: wy,
        baseZ: wz,
        radius: 1.4 + (i % 3) * 0.65,
        speed: 0.65 + (i % 4) * 0.14,
        phase: i * 1.1,
        respawnTimer: 0,
      });
    });
  }

  private buildGroundBugs(): void {
    // 6 Meadow Ladybugs
    const ladySpots: [number, number][] = [
      [25, 58], [33, 62], [40, 56], [94, 52], [98, 58], [105, 60],
    ];
    const redMat = new THREE.MeshStandardMaterial({ color: 0xe64545, roughness: 0.35, flatShading: true });
    const darkMat = new THREE.MeshBasicMaterial({ color: 0x221b18 });
    for (let i = 0; i < ladySpots.length; i++) {
      const [gx, gz] = ladySpots[i];
      const { wx, wz } = this.terrain.gridToWorld(gx, gz);
      const wy = this.terrain.getSurfaceY(gx, gz) + 0.08;
      const g = new THREE.Group();
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), redMat);
      shell.scale.set(1.0, 0.72, 1.2);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), darkMat);
      head.position.set(0, 0.01, 0.14);
      g.add(shell, head);
      g.position.set(wx, wy, wz);
      this.group.add(g);
      this.groundBugs.push({ bugId: 'ladybug', group: g, baseX: wx, baseY: wy, baseZ: wz, phase: i * 1.3, respawnTimer: 0 });
    }

    // 4 Rare Golden Beetles in Whispering Pine Woods
    const beetleSpots: [number, number][] = [
      [23, 25], [31, 22], [40, 29], [49, 24],
    ];
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf7c948,
      emissive: 0xd99b1e,
      emissiveIntensity: 0.55,
      metalness: 0.75,
      roughness: 0.22,
      flatShading: true,
    });
    for (let i = 0; i < beetleSpots.length; i++) {
      const [gx, gz] = beetleSpots[i];
      const { wx, wz } = this.terrain.gridToWorld(gx, gz);
      const wy = this.terrain.getSurfaceY(gx, gz) + 0.25;
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.32), goldMat);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 4), goldMat);
      horn.rotation.x = Math.PI / 2;
      horn.position.set(0, 0.04, 0.22);
      g.add(body, horn);
      g.position.set(wx, wy, wz);
      this.group.add(g);
      this.groundBugs.push({ bugId: 'goldenBeetle', group: g, baseX: wx, baseY: wy, baseZ: wz, phase: i * 1.9, respawnTimer: 0 });
    }
  }

  public tryCatchBug(
    playerPos: THREE.Vector3,
    facingAngle: number,
    timeOfDay: TimeOfDay,
  ): { bugId: BugId; worldPos: THREE.Vector3 } | null {
    const netX = playerPos.x + Math.sin(facingAngle) * 1.05;
    const netZ = playerPos.z + Math.cos(facingAngle) * 1.05;
    const maxR2 = 2.4 * 2.4;

    if (timeOfDay !== 'twilight') {
      for (const b of this.butterflies) {
        if (b.respawnTimer > 0) continue;
        const dx = b.group.position.x - netX;
        const dz = b.group.position.z - netZ;
        if (dx * dx + dz * dz <= maxR2) {
          b.respawnTimer = 15;
          b.group.visible = false;
          return { bugId: b.bugId, worldPos: b.group.position.clone() };
        }
      }
    }

    if (timeOfDay === 'golden' || timeOfDay === 'twilight') {
      for (const ff of this.fireflies) {
        if (ff.respawnTimer > 0) continue;
        const dx = ff.mesh.position.x - netX;
        const dz = ff.mesh.position.z - netZ;
        if (dx * dx + dz * dz <= maxR2) {
          ff.respawnTimer = 15;
          ff.mesh.visible = false;
          return { bugId: 'firefly', worldPos: ff.mesh.position.clone() };
        }
      }
    }

    for (const gb of this.groundBugs) {
      if (gb.respawnTimer > 0) continue;
      const dx = gb.group.position.x - netX;
      const dz = gb.group.position.z - netZ;
      if (dx * dx + dz * dz <= maxR2) {
        gb.respawnTimer = 15;
        gb.group.visible = false;
        return { bugId: gb.bugId, worldPos: gb.group.position.clone() };
      }
    }

    return null;
  }

  private buildFireflies(): void {
    const geo = new THREE.SphereGeometry(0.075, 6, 5);
    const haloGeo = new THREE.SphereGeometry(0.22, 7, 6);
    const spots: [number, number][] = [
      [26, 54], [30, 56], [34, 55], [27, 61], [38, 58], [55, 55], [61, 56],
      [65, 59], [70, 57], [86, 56], [98, 63], [102, 65], [58, 97], [63, 104],
    ];
    spots.forEach(([gx, gz], i) => {
      const { wx, wz } = this.terrain.gridToWorld(gx, gz);
      const wy = this.terrain.getSurfaceY(gx, gz) + 0.85 + (i % 3) * 0.45;
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfff099,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xffd34d,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const halo = new THREE.Mesh(haloGeo, haloMat);
      mesh.add(halo);
      mesh.position.set(wx, wy, wz);
      mesh.visible = false;
      this.group.add(mesh);
      this.fireflies.push({ mesh, mat, baseX: wx, baseY: wy, baseZ: wz, phase: i * 0.85, respawnTimer: 0 });
    });
  }

  private buildFishShadows(): void {
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x1b5670,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    });
    const bodyGeo = new THREE.SphereGeometry(0.18, 8, 6);
    const tailGeo = new THREE.ConeGeometry(0.13, 0.24, 4);
    tailGeo.rotateZ(Math.PI / 2);

    const spots: { gx: number; gz: number; rx: number; rz: number; speed: number }[] = [
      { gx: 86, gz: 49, rx: 0.45, rz: 2.2, speed: 0.56 },   // Main River north
      { gx: 86, gz: 68, rx: 0.45, rz: 2.8, speed: 0.52 },   // Main River mid
      { gx: 100, gz: 64, rx: 1.5, rz: 1.1, speed: 0.62 },   // Koi Pond 1
      { gx: 102, gz: 66, rx: 1.4, rz: 0.9, speed: 0.48 },   // Koi Pond 2
      { gx: 59, gz: 107, rx: 1.8, rz: 1.2, speed: 0.5 },    // Fishing Pier West
      { gx: 67, gz: 107, rx: 1.8, rz: 1.2, speed: 0.54 },   // Fishing Pier East
    ];
    spots.forEach((sp, i) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(bodyGeo, shadowMat);
      body.scale.set(1.9, 0.22, 0.68);
      const tail = new THREE.Mesh(tailGeo, shadowMat);
      tail.position.set(-0.34, 0, 0);
      tail.scale.set(1, 0.35, 0.9);
      g.add(body, tail);

      const { wx, wz } = this.terrain.gridToWorld(sp.gx, sp.gz);
      g.position.set(wx, -0.09, wz);
      this.group.add(g);

      this.fishShadows.push({
        group: g,
        tail,
        baseX: wx,
        baseZ: wz,
        radiusX: sp.rx,
        radiusZ: sp.rz,
        speed: sp.speed,
        phase: i * 1.25,
      });
    });
  }

  private buildCritters(): void {
    const spawns: { kind: 'bunny' | 'duck'; tile: GridCoord }[] = [
      { kind: 'bunny', tile: { gx: 28, gz: 61 } },
      { kind: 'bunny', tile: { gx: 96, gz: 58 } },
      { kind: 'duck', tile: { gx: 83, gz: 59 } },
      { kind: 'duck', tile: { gx: 96, gz: 65 } },
    ];

    for (const sp of spawns) {
      const g = sp.kind === 'bunny' ? this.createBunnyMesh() : this.createDuckMesh();
      groundShadow(g,.78,.8);
      const safe = this.terrain.findNearestWalkableTile(sp.tile.gx, sp.tile.gz);
      const { wx, wz } = this.terrain.gridToWorld(safe.gx, safe.gz);
      const pos = new THREE.Vector3(wx, this.terrain.getHeightAtWorld(wx, wz), wz);
      g.position.copy(pos);
      this.group.add(g);

      this.critters.push({
        kind: sp.kind,
        group: g,
        homeTile: safe,
        pos,
        facing: Math.random() * Math.PI * 2,
        state: 'idle',
        timer: 1.5 + Math.random() * 2.5,
        target: null,
        hopPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  private createBunnyMesh(): THREE.Group {
    const g = new THREE.Group();
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.85, flatShading: true });
    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xffb3c1, roughness: 0.78 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x2b211a, roughness: 0.3 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 7), whiteMat);
    body.scale.set(0.95, 0.88, 1.15);
    body.position.y = 0.18;
    body.castShadow = true;

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 7), whiteMat);
    head.position.set(0, 0.34, 0.14);
    head.castShadow = true;

    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), whiteMat);
    tail.position.set(0, 0.16, -0.22);

    for (const sx of [-0.06, 0.06]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.14, 4, 6), whiteMat);
      ear.position.set(sx, 0.5, 0.1);
      ear.rotation.x = -0.15;
      ear.castShadow = true;
      const inner = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.1, 0.02), pinkMat);
      inner.position.set(sx, 0.5, 0.13);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 5), eyeMat);
      eye.position.set(sx * 1.15, 0.36, 0.26);
      g.add(ear, inner, eye);
    }

    g.add(body, head, tail);
    return g;
  }

  private createDuckMesh(): THREE.Group {
    const g = new THREE.Group();
    const featherMat = new THREE.MeshStandardMaterial({ color: 0xfff3b8, roughness: 0.82, flatShading: true });
    const wingMat = new THREE.MeshStandardMaterial({ color: 0xf2e19b, roughness: 0.82, flatShading: true });
    const billMat = new THREE.MeshStandardMaterial({ color: 0xf08c38, roughness: 0.6 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x2b211a, roughness: 0.3 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 7), featherMat);
    body.scale.set(0.95, 0.78, 1.22);
    body.position.y = 0.16;
    body.castShadow = true;

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 8, 7), featherMat);
    head.position.set(0, 0.34, 0.12);
    head.castShadow = true;

    const bill = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.12), billMat);
    bill.position.set(0, 0.31, 0.26);

    for (const sx of [-0.17, 0.17]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.2), wingMat);
      wing.position.set(sx, 0.19, -0.02);
      g.add(wing);
    }
    for (const sx of [-0.055, 0.055]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), eyeMat);
      eye.position.set(sx, 0.36, 0.23);
      g.add(eye);
    }

    g.add(body, head, bill);
    return g;
  }

  private pickCritterTarget(c: Critter, fleeFrom?: THREE.Vector3): THREE.Vector3 | null {
    const curGrid = this.terrain.worldToGrid(c.pos.x, c.pos.z);
    for (let i = 0; i < 12; i++) {
      const dx = Math.floor(Math.random() * 9) - 4;
      const dz = Math.floor(Math.random() * 9) - 4;
      const gx = c.homeTile.gx + dx;
      const gz = c.homeTile.gz + dz;
      const cell = this.terrain.getCell(gx, gz);
      if (!cell || cell.type === 'water' || cell.blocked || cell.elevation !== this.terrain.getCell(curGrid.gx, curGrid.gz)?.elevation) {
        continue;
      }
      const { wx, wz } = this.terrain.gridToWorld(gx, gz);
      if (fleeFrom && Math.hypot(wx - fleeFrom.x, wz - fleeFrom.z) < 3.2) continue;
      return new THREE.Vector3(wx, this.terrain.getHeightAtWorld(wx, wz), wz);
    }
    return null;
  }

  public update(dt: number, elapsed: number, playerPos: THREE.Vector3, timeOfDay: TimeOfDay): void {
    const isNightish = timeOfDay === 'twilight' || timeOfDay === 'golden';
    const showButterflies = timeOfDay !== 'twilight';

    // Butterflies (daytime flapping)
    for (const b of this.butterflies) {
      if (b.respawnTimer > 0) {
        b.respawnTimer = Math.max(0, b.respawnTimer - dt);
        b.group.visible = false;
        continue;
      }
      b.group.visible = showButterflies;
      if (!showButterflies) continue;
      const a = elapsed * b.speed + b.phase;
      b.group.position.set(
        b.baseX + Math.cos(a) * b.radius,
        b.baseY + Math.sin(a * 2.4) * 0.28,
        b.baseZ + Math.sin(a * 1.4) * b.radius * 0.8,
      );
      const dx = -Math.sin(a) * b.radius;
      const dz = Math.cos(a * 1.4) * 1.4 * b.radius * 0.8;
      b.group.rotation.y = Math.atan2(dx, dz);
      const flap = Math.sin(elapsed * 16 + b.phase) * 0.95;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }

    // Fireflies (golden hour & twilight pulse)
    for (const ff of this.fireflies) {
      if (ff.respawnTimer > 0) {
        ff.respawnTimer = Math.max(0, ff.respawnTimer - dt);
        ff.mesh.visible = false;
        continue;
      }
      ff.mesh.visible = isNightish;
      if (!isNightish) continue;
      const p = 0.5 + 0.5 * Math.sin(elapsed * 3.1 + ff.phase);
      const maxOp = timeOfDay === 'twilight' ? 0.96 : 0.6;
      ff.mat.opacity = p * maxOp;
      const halo = ff.mesh.children[0] as THREE.Mesh | undefined;
      if (halo) {
        (halo.material as THREE.MeshBasicMaterial).opacity = p * (timeOfDay === 'twilight' ? 0.34 : 0.18);
      }
      ff.mesh.position.set(
        ff.baseX + Math.sin(elapsed * 0.7 + ff.phase) * 0.8,
        ff.baseY + Math.cos(elapsed * 1.1 + ff.phase) * 0.35,
        ff.baseZ + Math.cos(elapsed * 0.6 + ff.phase) * 0.8,
      );
    }

    // Ground bugs (Ladybugs & Pine Woods Golden Beetles)
    for (const gb of this.groundBugs) {
      if (gb.respawnTimer > 0) {
        gb.respawnTimer = Math.max(0, gb.respawnTimer - dt);
        gb.group.visible = false;
        continue;
      }
      gb.group.visible = true;
      gb.group.position.set(
        gb.baseX + Math.sin(elapsed * 0.9 + gb.phase) * 0.35,
        gb.baseY + (gb.bugId === 'goldenBeetle' ? Math.sin(elapsed * 3.2 + gb.phase) * 0.04 : 0),
        gb.baseZ + Math.cos(elapsed * 0.7 + gb.phase) * 0.35,
      );
      gb.group.rotation.y = Math.cos(elapsed * 0.9 + gb.phase) * 0.8;
    }

    // Swimming fish shadows with wagging tails
    for (const f of this.fishShadows) {
      const ang = elapsed * f.speed + f.phase;
      const nx = f.baseX + Math.cos(ang) * f.radiusX;
      const nz = f.baseZ + Math.sin(ang * 2) * f.radiusZ;
      const dx = -Math.sin(ang) * f.radiusX;
      const dz = Math.cos(ang * 2) * 2 * f.radiusZ;
      f.group.position.set(nx, -0.09, nz);
      f.group.rotation.y = Math.atan2(-dz, dx);
      f.tail.rotation.y = Math.sin(elapsed * 8.5 + f.phase) * 0.32;
    }

    // Hopping bunnies, ducks & biome wildlife
    for (const c of this.critters) {
      if (c.kind === 'seagull') {
        const ang = elapsed * 0.45 + c.hopPhase;
        const hw = this.terrain.gridToWorld(c.homeTile.gx, c.homeTile.gz);
        const nx = hw.wx + Math.cos(ang) * 7.5;
        const nz = hw.wz + Math.sin(ang) * 5.2;
        c.pos.set(nx, 4.8 + Math.sin(elapsed * 2 + c.hopPhase) * 0.35, nz);
        c.group.position.copy(c.pos);
        c.group.rotation.y = Math.atan2(-Math.sin(ang), Math.cos(ang));
        c.group.rotation.z = 0.16;
        continue;
      }
      const distToPlayer = Math.hypot(playerPos.x - c.pos.x, playerPos.z - c.pos.z);
      if (distToPlayer < 2.6 && c.state !== 'scurry') {
        const flee = this.pickCritterTarget(c, playerPos);
        if (flee) {
          c.target = flee;
          c.state = 'scurry';
        }
      }

      if (c.state === 'idle') {
        c.timer -= dt;
        c.group.position.y = c.pos.y;
        c.group.rotation.z = THREE.MathUtils.lerp(c.group.rotation.z, 0, Math.min(1, dt * 8));
        if (c.timer <= 0) {
          c.target = this.pickCritterTarget(c);
          if (c.target) c.state = 'move';
          c.timer = 2.0 + Math.random() * 2.5;
        }
      } else if (c.target) {
        const dx = c.target.x - c.pos.x;
        const dz = c.target.z - c.pos.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.16) {
          c.state = 'idle';
          c.target = null;
          c.timer = 2.0 + Math.random() * 2.5;
        } else {
          const speed = c.state === 'scurry' ? 3.2 : c.kind === 'bunny' ? 1.85 : 1.15;
          const nx = c.pos.x + (dx / d) * Math.min(speed * dt, d);
          const nz = c.pos.z + (dz / d) * Math.min(speed * dt, d);
          const fg = this.terrain.worldToGrid(c.pos.x, c.pos.z);
          const tg = this.terrain.worldToGrid(nx, nz);
          if (this.terrain.canStep(fg.gx, fg.gz, tg.gx, tg.gz)) {
            c.pos.x = nx;
            c.pos.z = nz;
            c.pos.y = this.terrain.getHeightAtWorld(nx, nz);
            c.facing = Math.atan2(dx, dz);
            c.hopPhase += dt * (c.state === 'scurry' ? 16 : 9);
            if (c.kind === 'bunny') {
              c.group.position.y = c.pos.y + Math.abs(Math.sin(c.hopPhase)) * 0.24;
            } else {
              c.group.position.y = c.pos.y + Math.abs(Math.sin(c.hopPhase)) * 0.06;
              c.group.rotation.z = Math.sin(c.hopPhase) * 0.14;
            }
          } else {
            c.state = 'idle';
            c.target = null;
            c.timer = 1.6;
          }
        }
      }

      c.group.position.x = c.pos.x;
      c.group.position.z = c.pos.z;
      c.group.rotation.y = c.facing;
    }
  }
}
