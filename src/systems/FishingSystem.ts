import * as THREE from 'three';
import type { FishType, WaterBiome } from '../types';
import { rollFishForBiome } from './ShopSystem';
import type { TerrainGrid } from '../world/TerrainGrid';

export type FishingPhase = 'idle' | 'waiting' | 'bite';

interface Ripple {
  mesh: THREE.Mesh;
  age: number;
  life: number;
}

export class FishingSystem {
  public readonly group = new THREE.Group();
  public phase: FishingPhase = 'idle';

  private readonly camera: THREE.PerspectiveCamera;
  private readonly floatingLayer: HTMLElement;
  private readonly bobber: THREE.Group;
  private readonly line: THREE.Line;
  private readonly linePositions: Float32Array;
  private readonly biteEl: HTMLElement;
  private readonly ripples: Ripple[] = [];
  private readonly rippleGeo = new THREE.RingGeometry(0.14, 0.2, 20);

  private readonly bobberBasePos = new THREE.Vector3();
  private waitTimer = 0;
  private biteTimer = 0;
  private rippleTimer = 0;
  private bobberElapsed = 0;
  private onMissed?: () => void;
  private onBite?: () => void;
  private currentBiome: WaterBiome = 'river';
  private isGoldRod = false;
  private allowNocturnalOcean = false;

  private readonly projVec = new THREE.Vector3();

  constructor(
    camera: THREE.PerspectiveCamera,
    floatingLayer: HTMLElement,
    onMissed?: () => void,
    onBite?: () => void,
  ) {
    this.camera = camera;
    this.floatingLayer = floatingLayer;
    this.onMissed = onMissed;
    this.onBite = onBite;
    this.group.name = 'FishingSystem';

    // Procedural red & white bobber
    this.bobber = new THREE.Group();
    const topRed = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xe84848, roughness: 0.3 }),
    );
    const botWhite = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }),
    );
    const peg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.14, 6),
      new THREE.MeshStandardMaterial({ color: 0xffe484, roughness: 0.5 }),
    );
    peg.position.y = 0.1;
    this.bobber.add(topRed, botWhite, peg);
    this.bobber.visible = false;
    this.group.add(this.bobber);

    // Fishing line connecting rod tip to bobber
    this.linePositions = new Float32Array(2 * 3);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(this.linePositions, 3));
    const lineMat = new THREE.LineBasicMaterial({ color: 0xf7f7f7, transparent: true, opacity: 0.85 });
    this.line = new THREE.Line(lineGeo, lineMat);
    this.line.visible = false;
    this.group.add(this.line);

    // Floating "!" bite indicator
    this.biteEl = document.createElement('div');
    this.biteEl.className = 'fishing-bite-alert';
    this.biteEl.textContent = '!';
    this.floatingLayer.appendChild(this.biteEl);
  }

  public canCastAt(terrain: TerrainGrid, gx: number, gz: number): boolean {
    const cell = terrain.getCell(gx, gz);
    return !!cell && cell.type === 'water';
  }

  public getBobberWorldPos(): THREE.Vector3 {
    return this.bobberBasePos.clone();
  }

  public cast(
    rodTipWorld: THREE.Vector3,
    targetWaterWorld: THREE.Vector3,
    biome: WaterBiome = 'river',
    isGoldRod = false,
    allowNocturnalOcean = false,
  ): void {
    this.phase = 'waiting';
    this.currentBiome = biome;
    this.isGoldRod = isGoldRod;
    this.allowNocturnalOcean = allowNocturnalOcean;
    this.bobberBasePos.copy(targetWaterWorld);
    this.bobberBasePos.y = -0.02;
    this.bobber.position.copy(this.bobberBasePos);
    this.bobber.visible = true;
    this.line.visible = true;
    this.updateLine(rodTipWorld);

    this.waitTimer = (isGoldRod ? 1.5 : 2.0) + Math.random() * 2.5;
    this.biteTimer = 0;
    this.rippleTimer = 0;
    this.bobberElapsed = 0;
    this.biteEl.classList.remove('visible');
    this.spawnRipple();
  }

  public handleAction(): { result: 'caught'; fishType: FishType } | { result: 'too_early' } | null {
    if (this.phase === 'bite') {
      const fishType = rollFishForBiome(this.currentBiome, this.isGoldRod, this.allowNocturnalOcean);
      this.resetVisuals();
      this.phase = 'idle';
      return { result: 'caught', fishType };
    }
    if (this.phase === 'waiting') {
      this.resetVisuals();
      this.phase = 'idle';
      return { result: 'too_early' };
    }
    return null;
  }

  public cancel(): void {
    if (this.phase === 'idle') return;
    this.resetVisuals();
    this.phase = 'idle';
  }

  private resetVisuals(): void {
    this.bobber.visible = false;
    this.line.visible = false;
    this.biteEl.classList.remove('visible');
  }

  private spawnRipple(): void {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const m = new THREE.Mesh(this.rippleGeo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(this.bobberBasePos.x, 0.04, this.bobberBasePos.z);
    m.scale.set(0.5, 0.5, 1);
    this.group.add(m);
    this.ripples.push({ mesh: m, age: 0, life: 0.72 });
  }

  private updateLine(rodTipWorld: THREE.Vector3): void {
    this.linePositions[0] = rodTipWorld.x;
    this.linePositions[1] = rodTipWorld.y;
    this.linePositions[2] = rodTipWorld.z;
    this.linePositions[3] = this.bobber.position.x;
    this.linePositions[4] = this.bobber.position.y + 0.1;
    this.linePositions[5] = this.bobber.position.z;
    this.line.geometry.attributes.position.needsUpdate = true;
  }

  public update(dt: number, rodTipWorld: THREE.Vector3): void {
    // Update ripples even after reel-in
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.age += dt;
      if (r.age >= r.life) {
        this.group.remove(r.mesh);
        (r.mesh.material as THREE.Material).dispose();
        this.ripples.splice(i, 1);
        continue;
      }
      const p = r.age / r.life;
      const scale = 0.6 + p * 3.4;
      r.mesh.scale.set(scale, scale, 1);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.72;
    }

    if (this.phase === 'idle') return;

    this.bobberElapsed += dt;
    if (this.phase === 'waiting') {
      this.waitTimer -= dt;
      this.bobber.position.y = this.bobberBasePos.y + Math.sin(this.bobberElapsed * 3.2) * 0.035;
      this.updateLine(rodTipWorld);

      if (this.waitTimer <= 0) {
        this.phase = 'bite';
        this.biteTimer = this.isGoldRod ? 2.0 : 1.2;
        this.rippleTimer = 0;
        this.spawnRipple();
        this.onBite?.();
      }
    } else if (this.phase === 'bite') {
      this.biteTimer -= dt;
      this.rippleTimer -= dt;
      if (this.rippleTimer <= 0) {
        this.spawnRipple();
        this.rippleTimer = 0.28;
      }
      // Dip bobber under water sharply
      this.bobber.position.y = this.bobberBasePos.y - 0.11 + Math.sin(this.bobberElapsed * 28) * 0.04;
      this.updateLine(rodTipWorld);

      this.projVec.set(this.bobberBasePos.x, 0.78, this.bobberBasePos.z);
      this.projVec.project(this.camera);
      const sx = (this.projVec.x * 0.5 + 0.5) * window.innerWidth;
      const sy = (-this.projVec.y * 0.5 + 0.5) * window.innerHeight;
      this.biteEl.style.left = `${Math.round(sx)}px`;
      this.biteEl.style.top = `${Math.round(sy)}px`;
      this.biteEl.classList.add('visible');

      if (this.biteTimer <= 0) {
        this.resetVisuals();
        this.phase = 'idle';
        this.onMissed?.();
      }
    }
  }
}
