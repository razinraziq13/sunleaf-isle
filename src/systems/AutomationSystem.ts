import * as THREE from 'three';
import type { ArtisanProductId, MachineKind, PlacedMachine } from '../types';
import { isInsideFarmPlot } from '../world/IslandGenerator';
import type { TerrainGrid } from '../world/TerrainGrid';
import type { PropsManager } from '../world/Props';
import type { ParticleSystem } from './ParticleSystem';
import { ARTISAN_DEFS } from './ShopSystem';

interface MachineEntry {
  data: PlacedMachine;
  group: THREE.Group;
  rotor?: THREE.Object3D;
  bees?: THREE.Object3D;
  sprayTimer: number;
  sprayEmitTimer: number;
  bubbleEl: HTMLElement;
  bounce: number;
}

export class AutomationSystem {
  public readonly group = new THREE.Group();
  private readonly terrain: TerrainGrid;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly floatingLayer: HTMLElement;
  private readonly entries = new Map<string, MachineEntry>();
  private readonly projVec = new THREE.Vector3();

  constructor(terrain: TerrainGrid, camera: THREE.PerspectiveCamera, floatingLayer: HTMLElement) {
    this.terrain = terrain;
    this.camera = camera;
    this.floatingLayer = floatingLayer;
    this.group.name = 'AutomationSystem';
  }

  private key(gx: number, gz: number): string {
    return `${gx},${gz}`;
  }

  public hasMachine(gx: number, gz: number): boolean {
    return this.entries.has(this.key(gx, gz));
  }

  public getMachine(gx: number, gz: number): PlacedMachine | null {
    return this.entries.get(this.key(gx, gz))?.data ?? null;
  }

  public isSprinkler(kind: MachineKind): boolean {
    return kind === 'copperSprinkler' || kind === 'ironSprinkler';
  }

  public placeMachine(gx: number, gz: number, kind: MachineKind, animate = true, saved?: PlacedMachine): void {
    const k = this.key(gx, gz);
    if (this.entries.has(k)) return;
    const cell = this.terrain.getCell(gx, gz);
    if (!cell) return;
    cell.blocked = true;

    const { wx, wz } = this.terrain.gridToWorld(gx, gz);
    const baseY = this.terrain.getSurfaceY(gx, gz);
    const built = this.buildMesh(kind);
    built.group.position.set(wx, baseY, wz);
    this.group.add(built.group);

    const bubbleEl = document.createElement('div');
    bubbleEl.className = 'machine-ready-bubble';
    this.floatingLayer.appendChild(bubbleEl);

    const data: PlacedMachine = saved
      ? { ...saved }
      : {
          gx,
          gz,
          kind,
          state: kind === 'beeHouse' ? 'working' : 'idle',
          daysRemaining: kind === 'beeHouse' ? 2 : 0,
          outputProduct: kind === 'beeHouse' ? 'goldenHoney' : undefined,
        };

    this.entries.set(k, {
      data,
      group: built.group,
      rotor: built.rotor,
      bees: built.bees,
      sprayTimer: 0,
      sprayEmitTimer: 0,
      bubbleEl,
      bounce: animate ? 1.0 : 0,
    });
  }

  public removeMachine(gx: number, gz: number): MachineKind | 'busy' | null {
    const k = this.key(gx, gz);
    const entry = this.entries.get(k);
    if (!entry) return null;
    const { state, kind, daysRemaining } = entry.data;
    // Bee houses immediately start another two-day cycle after collection.
    if (state !== 'idle' && !(kind === 'beeHouse' && state === 'working' && daysRemaining === 2)) return 'busy';
    this.group.remove(entry.group);
    entry.bubbleEl.remove();
    this.entries.delete(k);
    const cell = this.terrain.getCell(gx, gz);
    if (cell) cell.blocked = false;
    return entry.data.kind;
  }

  public startProcessing(gx: number, gz: number, product: ArtisanProductId, days = 1): boolean {
    const entry = this.entries.get(this.key(gx, gz));
    if (!entry || this.isSprinkler(entry.data.kind) || entry.data.state !== 'idle') return false;
    entry.data.state = 'working';
    entry.data.daysRemaining = days;
    entry.data.outputProduct = product;
    entry.bounce = 0.7;
    return true;
  }

  public collectProduct(gx: number, gz: number): { product: ArtisanProductId; worldPos: THREE.Vector3 } | null {
    const entry = this.entries.get(this.key(gx, gz));
    if (!entry || entry.data.state !== 'ready' || !entry.data.outputProduct) return null;
    const product = entry.data.outputProduct;
    const worldPos = entry.group.position.clone().add(new THREE.Vector3(0, 1.05, 0));

    if (entry.data.kind === 'beeHouse') {
      entry.data.state = 'working';
      entry.data.daysRemaining = 2;
      entry.data.outputProduct = 'goldenHoney';
    } else {
      entry.data.state = 'idle';
      entry.data.daysRemaining = 0;
      entry.data.outputProduct = undefined;
    }
    entry.bounce = 0.9;
    entry.bubbleEl.classList.remove('visible');
    return { product, worldPos };
  }

  public advanceMorning(
    terrain: TerrainGrid,
    props: PropsManager,
    particles: ParticleSystem,
  ): { wateredCount: number; readyCount: number } {
    let wateredCount = 0;
    let readyCount = 0;

    for (const entry of this.entries.values()) {
      const d = entry.data;
      if (d.kind === 'copperSprinkler' || d.kind === 'ironSprinkler') {
        const offsets: [number, number][] =
          d.kind === 'copperSprinkler'
            ? [[1, 0], [-1, 0], [0, 1], [0, -1]]
            : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
        for (const [dx, dz] of offsets) {
          const tx = d.gx + dx;
          const tz = d.gz + dz;
          if (!isInsideFarmPlot(tx, tz)) continue;
          const cell = terrain.getCell(tx, tz);
          if (cell && cell.type === 'tilled') {
            terrain.setTileType(tx, tz, 'watered');
            wateredCount++;
            const lw = terrain.gridToWorld(tx, tz);
            particles.spawnWaterDroplets(new THREE.Vector3(lw.wx, terrain.getSurfaceY(tx, tz), lw.wz));
          }
        }
        entry.sprayTimer = 4.2;
      } else if (d.state === 'working') {
        d.daysRemaining -= 1;
        if (d.daysRemaining <= 0) {
          d.daysRemaining = 0;
          d.state = 'ready';
          if (d.kind === 'beeHouse') {
            const nearFlower = this.hasFlowerBedWithin(props, d.gx, d.gz, 3);
            d.outputProduct = nearFlower ? 'flowerHoney' : 'goldenHoney';
          }
          readyCount++;
        }
      }
    }
    return { wateredCount, readyCount };
  }

  private hasFlowerBedWithin(props: PropsManager, gx: number, gz: number, radius: number): boolean {
    for (let dz = -radius; dz <= radius; dz++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (props.getDecor(gx + dx, gz + dz) === 'flowerBed') return true;
      }
    }
    return false;
  }

  public loadFromSave(list: PlacedMachine[]): void {
    for (const m of list) {
      if (!isInsideFarmPlot(m.gx, m.gz)) continue;
      this.placeMachine(m.gx, m.gz, m.kind, false, m);
    }
  }

  public serialize(): PlacedMachine[] {
    return Array.from(this.entries.values()).map((e) => ({ ...e.data }));
  }

  public hideAllBubbles(): void {
    for (const entry of this.entries.values()) {
      entry.bubbleEl.classList.remove('visible');
    }
  }

  private buildMesh(kind: MachineKind): { group: THREE.Group; rotor?: THREE.Object3D; bees?: THREE.Object3D } {
    const g = new THREE.Group();

    if (kind === 'copperSprinkler' || kind === 'ironSprinkler') {
      const isIron = kind === 'ironSprinkler';
      const baseMat = new THREE.MeshStandardMaterial({
        color: isIron ? 0x5c6670 : 0xc97b42,
        metalness: 0.55,
        roughness: 0.4,
        flatShading: true,
      });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.22, 8), baseMat);
      base.position.y = 0.11;
      base.castShadow = true;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.28, 6), baseMat);
      stem.position.y = 0.34;
      stem.castShadow = true;
      const rotor = new THREE.Group();
      rotor.position.y = 0.46;
      const armA = new THREE.Mesh(new THREE.BoxGeometry(isIron ? 0.54 : 0.42, 0.07, 0.07), baseMat);
      const armB = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, isIron ? 0.54 : 0.42), baseMat);
      const tipMat = new THREE.MeshStandardMaterial({ color: 0x62c4e8, roughness: 0.3 });
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), tipMat);
      rotor.add(armA, armB, cap);
      g.add(base, stem, rotor);
      return { group: g, rotor };
    }

    if (kind === 'beeHouse') {
      const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf5cc62, roughness: 0.85, flatShading: true });
      const roofMat = new THREE.MeshStandardMaterial({ color: 0x9c6239, roughness: 0.88, flatShading: true });
      const legs = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.52), roofMat);
      legs.position.y = 0.09;
      legs.castShadow = true;
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.58, 0.62), yellowMat);
      box.position.y = 0.46;
      box.castShadow = true;
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.06), new THREE.MeshBasicMaterial({ color: 0x2a1b10 }));
      slit.position.set(0, 0.42, 0.31);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.34, 4), roofMat);
      roof.position.y = 0.9;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;

      const bees = new THREE.Group();
      bees.position.y = 0.82;
      const beeMat = new THREE.MeshBasicMaterial({ color: 0xffd54f });
      for (let i = 0; i < 2; i++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), beeMat);
        b.position.set(Math.cos(i * Math.PI) * 0.48, (i === 0 ? 0.08 : -0.06), Math.sin(i * Math.PI) * 0.48);
        bees.add(b);
      }
      g.add(legs, box, slit, roof, bees);
      return { group: g, bees };
    }

    if (kind === 'mayoMaker') {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.32, 0.68, 8),
        new THREE.MeshStandardMaterial({ color: 0xfff5e0, roughness: 0.48, flatShading: true }),
      );
      body.position.y = 0.34;
      body.castShadow = true;
      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.29, 0.29, 0.1, 8),
        new THREE.MeshStandardMaterial({ color: 0xd9a86c, roughness: 0.78 }),
      );
      rim.position.y = 0.66;
      const crank = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.06, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x7a4e32, roughness: 0.85 }),
      );
      crank.position.set(0.14, 0.75, 0);
      g.add(body, rim, crank);
      return { group: g };
    }

    if (kind === 'preservesJar') {
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.28, 0.64, 8),
        new THREE.MeshStandardMaterial({ color: 0xa86f42, roughness: 0.86, flatShading: true }),
      );
      barrel.position.y = 0.32;
      barrel.castShadow = true;
      const bandMat = new THREE.MeshStandardMaterial({ color: 0x525660, metalness: 0.45, roughness: 0.55 });
      const b1 = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.025, 5, 10), bandMat);
      b1.rotation.x = Math.PI / 2;
      b1.position.y = 0.2;
      const b2 = b1.clone();
      b2.position.y = 0.46;
      const lid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.27, 0.1, 8),
        new THREE.MeshStandardMaterial({ color: 0xd95f76, roughness: 0.5 }),
      );
      lid.position.y = 0.67;
      g.add(barrel, b1, b2, lid);
      return { group: g };
    }

    // cheesePress
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x9c683d, roughness: 0.86, flatShading: true });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.56), woodMat);
    base.position.y = 0.07;
    base.castShadow = true;
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 0.1), woodMat);
    postL.position.set(-0.24, 0.42, 0);
    const postR = postL.clone();
    postR.position.x = 0.24;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.12, 0.16), woodMat);
    beam.position.set(0, 0.78, 0);
    const cheese = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.22, 8),
      new THREE.MeshStandardMaterial({ color: 0xf7c948, roughness: 0.6, flatShading: true }),
    );
    cheese.position.y = 0.25;
    g.add(base, postL, postR, beam, cheese);
    return { group: g };
  }

  public update(dt: number, elapsed: number, isOutdoor: boolean, particles?: ParticleSystem): void {
    if (!isOutdoor) {
      this.hideAllBubbles();
      return;
    }

    for (const entry of this.entries.values()) {
      // Bounce on place/insert/collect
      if (entry.bounce > 0) {
        entry.bounce = Math.max(0, entry.bounce - dt * 4.5);
        const s = 1 + Math.sin(entry.bounce * Math.PI) * 0.2;
        entry.group.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
      } else if (entry.data.state === 'working' && !this.isSprinkler(entry.data.kind)) {
        // Gentle working wobble
        const w = Math.sin(elapsed * 5.2 + entry.data.gx) * 0.045;
        entry.group.scale.set(1 + w, 1 - w, 1 + w);
      } else {
        entry.group.scale.set(1, 1, 1);
      }

      // Orbiting bees around Bee House
      if (entry.bees) {
        entry.bees.rotation.y = elapsed * 1.9 + entry.data.gx;
        entry.bees.position.y = 0.82 + Math.sin(elapsed * 4.2 + entry.data.gz) * 0.06;
      }

      // Sprinkler morning spinning water spray
      if (entry.rotor && entry.sprayTimer > 0) {
        entry.sprayTimer = Math.max(0, entry.sprayTimer - dt);
        entry.rotor.rotation.y += dt * 11.0;
        entry.sprayEmitTimer -= dt;
        if (entry.sprayEmitTimer <= 0 && particles) {
          entry.sprayEmitTimer = 0.25;
          particles.spawnWaterDroplets(entry.group.position.clone().add(new THREE.Vector3(0, 0.38, 0)));
        }
      }

      // Floating bobbing ready product icon
      if (entry.data.state === 'ready' && entry.data.outputProduct) {
        const def = ARTISAN_DEFS[entry.data.outputProduct];
        entry.bubbleEl.textContent = def.icon;
        this.projVec.set(
          entry.group.position.x,
          entry.group.position.y + 1.38 + Math.sin(elapsed * 3.8 + entry.data.gx) * 0.08,
          entry.group.position.z,
        );
        this.projVec.project(this.camera);
        if (this.projVec.z < 1) {
          const sx = (this.projVec.x * 0.5 + 0.5) * window.innerWidth;
          const sy = (-this.projVec.y * 0.5 + 0.5) * window.innerHeight;
          entry.bubbleEl.style.left = `${Math.round(sx)}px`;
          entry.bubbleEl.style.top = `${Math.round(sy)}px`;
          entry.bubbleEl.classList.add('visible');
        } else {
          entry.bubbleEl.classList.remove('visible');
        }
      } else {
        entry.bubbleEl.classList.remove('visible');
      }
    }
  }
}
