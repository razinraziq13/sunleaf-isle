import * as THREE from 'three';
import type { SeasonId, WeatherType } from '../types';

export const WEATHER_ORDER: WeatherType[] = ['sunny', 'cloudy', 'rainy'];

interface DropEntry {
  x: number;
  y: number;
  z: number;
  speed: number;
}

interface SplashEntry {
  mesh: THREE.Mesh;
  age: number;
  life: number;
}

export class WeatherSystem {
  public readonly group = new THREE.Group();
  public currentWeather: WeatherType = 'sunny';

  private readonly dropCount = 210;
  private readonly dropMesh: THREE.InstancedMesh;
  private readonly dropMat: THREE.MeshBasicMaterial;
  private readonly drops: DropEntry[] = [];
  private readonly dummy = new THREE.Object3D();

  private readonly splashGroup = new THREE.Group();
  private readonly splashGeo = new THREE.RingGeometry(0.08, 0.13, 12);
  private readonly splashes: SplashEntry[] = [];
  private splashTimer = 0;
  private particleScale = 1.0;
  private activeDropCount = 210;

  public setParticleScale(scale: number): void {
    this.particleScale = Math.max(0.25, Math.min(1, scale));
    this.activeDropCount = Math.max(24, Math.floor(this.dropCount * this.particleScale));
    this.dropMesh.count = this.activeDropCount;
  }

  constructor() {
    this.group.name = 'WeatherSystem';
    const geo = new THREE.BoxGeometry(0.035, 0.42, 0.035);
    this.dropMat = new THREE.MeshBasicMaterial({
      color: 0xaadfff,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    this.dropMesh = new THREE.InstancedMesh(geo, this.dropMat, this.dropCount);
    this.dropMesh.frustumCulled = false;
    this.group.add(this.dropMesh);
    this.group.add(this.splashGroup);

    for (let i = 0; i < this.activeDropCount; i++) {
      this.drops.push({
        x: (Math.random() - 0.5) * 22,
        y: Math.random() * 11,
        z: (Math.random() - 0.5) * 22,
        speed: 9.5 + Math.random() * 3.5,
      });
    }
  }

  public rollMorningWeather(): WeatherType {
    const r = Math.random();
    if (r < 0.65) return 'sunny';
    if (r < 0.85) return 'cloudy';
    return 'rainy';
  }

  public cycleWeather(): WeatherType {
    const idx = WEATHER_ORDER.indexOf(this.currentWeather);
    this.currentWeather = WEATHER_ORDER[(idx + 1) % WEATHER_ORDER.length];
    return this.currentWeather;
  }

  public setWeather(weather: WeatherType): void {
    this.currentWeather = weather;
  }

  public getWeatherIcon(season: SeasonId): string {
    if (this.currentWeather === 'sunny') return '☀️';
    if (this.currentWeather === 'cloudy') return '☁️';
    return season === 'winter' ? '❄️' : '🌧️';
  }

  public getWeatherLabel(season: SeasonId): string {
    if (this.currentWeather === 'sunny') return 'Sunny';
    if (this.currentWeather === 'cloudy') return 'Cloudy';
    return season === 'winter' ? 'Snowy' : 'Rainy';
  }

  public getLightingModifiers(): { sunMult: number; hemiMult: number; fogMult: number; fogTint: number } {
    if (this.currentWeather === 'cloudy') {
      return { sunMult: 0.72, hemiMult: 0.92, fogMult: 1.25, fogTint: 0xbecad6 };
    }
    if (this.currentWeather === 'rainy') {
      return { sunMult: 0.52, hemiMult: 0.84, fogMult: 1.55, fogTint: 0x8ea3b8 };
    }
    return { sunMult: 1.0, hemiMult: 1.0, fogMult: 1.0, fogTint: 0xffffff };
  }

  public update(dt: number, centerPos: THREE.Vector3, season: SeasonId, isIndoors: boolean): void {
    const active = !isIndoors && this.currentWeather === 'rainy';
    this.group.visible = active;
    if (!active) return;

    const isSnow = season === 'winter';
    this.dropMat.color.setHex(isSnow ? 0xffffff : 0xaadfff);
    this.dropMat.opacity = isSnow ? 0.85 : 0.62;

    for (let i = 0; i < this.activeDropCount; i++) {
      const d = this.drops[i];
      const spd = isSnow ? d.speed * 0.16 : d.speed;
      d.y -= spd * dt;
      if (isSnow) {
        d.x += Math.sin(d.y + i) * 0.5 * dt;
      } else {
        d.x -= 1.2 * dt;
      }
      if (d.y < 0.05) {
        d.y = 9.5 + Math.random() * 2.5;
        d.x = (Math.random() - 0.5) * 22;
        d.z = (Math.random() - 0.5) * 22;
      }

      this.dummy.position.set(centerPos.x + d.x, centerPos.y + d.y, centerPos.z + d.z);
      this.dummy.rotation.set(0, 0, isSnow ? 0 : 0.12);
      if (isSnow) {
        this.dummy.scale.set(2.4, 0.24, 2.4);
      } else {
        this.dummy.scale.set(1, 1.3, 1);
      }
      this.dummy.updateMatrix();
      this.dropMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.dropMesh.instanceMatrix.needsUpdate = true;

    // Expanding ground splash rings for rain (not snow)
    if (!isSnow) {
      this.splashTimer -= dt;
      if (this.splashTimer <= 0) {
        this.splashTimer = 0.09 / Math.max(0.35, this.particleScale);
        const mat = new THREE.MeshBasicMaterial({
          color: 0xdff5ff,
          transparent: true,
          opacity: 0.62,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const m = new THREE.Mesh(this.splashGeo, mat);
        m.rotation.x = -Math.PI / 2;
        m.position.set(
          centerPos.x + (Math.random() - 0.5) * 14,
          centerPos.y + 0.05,
          centerPos.z + (Math.random() - 0.5) * 14,
        );
        this.splashGroup.add(m);
        this.splashes.push({ mesh: m, age: 0, life: 0.42 });
      }
    }

    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const s = this.splashes[i];
      s.age += dt;
      if (s.age >= s.life) {
        this.splashGroup.remove(s.mesh);
        (s.mesh.material as THREE.Material).dispose();
        this.splashes.splice(i, 1);
        continue;
      }
      const p = s.age / s.life;
      const sc = 0.5 + p * 2.2;
      s.mesh.scale.set(sc, sc, 1);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.58;
    }
  }
}
