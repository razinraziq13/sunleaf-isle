import * as THREE from 'three';
import type { SeasonId, TimeOfDay } from '../types';

export interface SeasonPalette {
  id: SeasonId;
  label: string;
  grassA: number;
  grassB: number;
  grassHigh: number;
  sandA: number;
  sandB: number;
  dirt: number;
  cliff: number;
  cliffDark: number;
  water: number;
  seabed: number;
  pineA: number;
  pineB: number;
  roundA: number;
  roundB: number;
  blossomA: number;
  blossomB: number;
  skyTint: number;
  skyTintStrength: number;
  particleColor: number;
  particleMode: 'petals' | 'fireflies' | 'leaves' | 'snow';
}

export const SEASON_ORDER: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];

export const SEASON_PALETTES: Record<SeasonId, SeasonPalette> = {
  spring: {
    id: 'spring',
    label: 'Spring',
    grassA: 0x7dc76d,
    grassB: 0x74bf6a,
    grassHigh: 0x91cf7f,
    sandA: 0xf2dca6,
    sandB: 0xecd297,
    dirt: 0xc99c6b,
    cliff: 0xa67c52,
    cliffDark: 0x8f6742,
    water: 0x5ec0df,
    seabed: 0x3b96b8,
    pineA: 0x4e8c57,
    pineB: 0x5ea366,
    roundA: 0x67b362,
    roundB: 0x7ec972,
    blossomA: 0xffb3c8,
    blossomB: 0xffccd9,
    skyTint: 0xdff4ff,
    skyTintStrength: 0.08,
    particleColor: 0xffbfd1,
    particleMode: 'petals',
  },
  summer: {
    id: 'summer',
    label: 'Summer',
    grassA: 0x6bb85c,
    grassB: 0x5ea850,
    grassHigh: 0x78c468,
    sandA: 0xf7e1a0,
    sandB: 0xf0d68e,
    dirt: 0xcf9b5e,
    cliff: 0xb07c4f,
    cliffDark: 0x94653d,
    water: 0x42bde6,
    seabed: 0x268eb8,
    pineA: 0x3e824c,
    pineB: 0x4f995c,
    roundA: 0x56a84f,
    roundB: 0x70be60,
    blossomA: 0xf5c35e,
    blossomB: 0xffe08a,
    skyTint: 0xfff0b8,
    skyTintStrength: 0.14,
    particleColor: 0xffe970,
    particleMode: 'fireflies',
  },
  autumn: {
    id: 'autumn',
    label: 'Autumn',
    grassA: 0xd4a957,
    grassB: 0xc49a4c,
    grassHigh: 0xdeb464,
    sandA: 0xe6cda0,
    sandB: 0xdcc08f,
    dirt: 0xb38254,
    cliff: 0x915b3b,
    cliffDark: 0x7a4b2f,
    water: 0x4fa0b8,
    seabed: 0x34778c,
    pineA: 0x8f5d38,
    pineB: 0xad6f3c,
    roundA: 0xde7a3c,
    roundB: 0xf0a642,
    blossomA: 0xc94f3d,
    blossomB: 0xe8734d,
    skyTint: 0xffc694,
    skyTintStrength: 0.24,
    particleColor: 0xe87a3e,
    particleMode: 'leaves',
  },
  winter: {
    id: 'winter',
    label: 'Winter',
    grassA: 0xf0f6fa,
    grassB: 0xe2edf5,
    grassHigh: 0xffffff,
    sandA: 0xdce4e8,
    sandB: 0xcfd9e0,
    dirt: 0xa69d94,
    cliff: 0x788491,
    cliffDark: 0x626e7a,
    water: 0x76b8de,
    seabed: 0x487ea3,
    pineA: 0x4d7370,
    pineB: 0xbfd4db,
    roundA: 0xcfe0e8,
    roundB: 0xe6f0f5,
    blossomA: 0xb8d4f0,
    blossomB: 0xe0eefa,
    skyTint: 0xd8ebff,
    skyTintStrength: 0.34,
    particleColor: 0xffffff,
    particleMode: 'snow',
  },
};

export function getSeasonForDay(day: number): SeasonId {
  const idx = Math.floor((Math.max(1, day) - 1) / 7) % 4;
  return SEASON_ORDER[idx];
}

export function getSeasonDay(day: number): number {
  return ((Math.max(1, day) - 1) % 7) + 1;
}

export function getNextSeason(season: SeasonId): SeasonId {
  const idx = SEASON_ORDER.indexOf(season);
  return SEASON_ORDER[(idx + 1) % SEASON_ORDER.length];
}

interface AmbientParticle {
  x: number;
  y: number;
  z: number;
  phase: number;
  speed: number;
  scale: number;
}

export class SeasonSystem {
  public readonly group = new THREE.Group();
  public currentSeason: SeasonId = 'spring';

  private readonly count = 90;
  private activeCount = 90;
  private readonly mesh: THREE.InstancedMesh;

  public setParticleScale(scale: number): void {
    const clamped = Math.max(0.25, Math.min(1, scale));
    this.activeCount = Math.max(16, Math.floor(this.count * clamped));
    this.mesh.count = this.activeCount;
  }
  private readonly mat: THREE.MeshBasicMaterial;
  private readonly particles: AmbientParticle[] = [];
  private readonly dummy = new THREE.Object3D();

  constructor() {
    this.group.name = 'SeasonParticles';
    const geo = new THREE.CircleGeometry(.062,6).scale(1.28,.82,1);
    this.mat = new THREE.MeshBasicMaterial({
      color: SEASON_PALETTES.spring.particleColor,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.mesh = new THREE.InstancedMesh(geo, this.mat, this.count);
    this.mesh.frustumCulled = false;
    this.group.add(this.mesh);

    for (let i = 0; i < this.activeCount; i++) {
      this.particles.push({
        x: (Math.random() - 0.5) * 20,
        y: 0.8 + Math.random() * 6.5,
        z: (Math.random() - 0.5) * 20,
        phase: Math.random() * Math.PI * 2,
        speed: 0.45 + Math.random() * 0.55,
        scale: 0.7 + Math.random() * 0.75,
      });
    }
  }

  public getPalette(): SeasonPalette {
    return SEASON_PALETTES[this.currentSeason];
  }

  public setSeason(season: SeasonId): SeasonPalette {
    this.currentSeason = season;
    const p = SEASON_PALETTES[season];
    this.mat.color.setHex(p.particleColor);
    return p;
  }

  public update(dt: number, elapsed: number, centerPos: THREE.Vector3, timeOfDay: TimeOfDay, isIndoors: boolean): void {
    this.group.visible = !isIndoors;
    if (isIndoors) return;

    const palette = this.getPalette();
    const isFireflies = palette.particleMode === 'fireflies';

    if (isFireflies) {
      // Fireflies softly appear during Golden Hour & Twilight
      const targetOpacity = timeOfDay === 'twilight' ? 0.92 : timeOfDay === 'golden' ? 0.62 : 0.08;
      this.mat.opacity = THREE.MathUtils.lerp(this.mat.opacity, targetOpacity, Math.min(1, dt * 3));
    } else {
      this.mat.opacity = palette.particleMode === 'snow' ? 0.88 : 0.8;
    }

    for (let i = 0; i < this.activeCount; i++) {
      const pt = this.particles[i];
      if (isFireflies) {
        pt.x += Math.sin(elapsed * 0.7 + pt.phase) * dt * 0.45;
        pt.y = 0.9 + Math.sin(elapsed * 1.1 + pt.phase * 1.3) * 0.7 + (i % 5) * 0.45;
        pt.z += Math.cos(elapsed * 0.6 + pt.phase) * dt * 0.45;
      } else {
        const fallSpeed = palette.particleMode === 'snow' ? 0.85 : palette.particleMode === 'leaves' ? 1.1 : 0.72;
        pt.y -= fallSpeed * pt.speed * dt;
        pt.x += Math.sin(elapsed * 1.3 + pt.phase) * 0.6 * dt;
        pt.z += Math.cos(elapsed * 0.9 + pt.phase) * 0.35 * dt;
        if (pt.y < 0.25) {
          pt.y = 6.2 + Math.random() * 2.2;
          pt.x = (Math.random() - 0.5) * 20;
          pt.z = (Math.random() - 0.5) * 20;
        }
      }

      // Wrap relative to player camera target
      if (pt.x > 10) pt.x -= 20;
      if (pt.x < -10) pt.x += 20;
      if (pt.z > 10) pt.z -= 20;
      if (pt.z < -10) pt.z += 20;

      const s = isFireflies
        ? pt.scale * (0.55 + 0.45 * Math.sin(elapsed * 4.5 + pt.phase))
        : pt.scale;

      this.dummy.position.set(centerPos.x + pt.x, centerPos.y + pt.y, centerPos.z + pt.z);
      if (isFireflies) {
        this.dummy.rotation.set(0, elapsed + pt.phase, 0);
      } else {
        this.dummy.rotation.set(elapsed * 1.6 + pt.phase, elapsed * 1.1 + pt.phase, Math.sin(elapsed + pt.phase));
      }
      this.dummy.scale.set(s, s, s);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
