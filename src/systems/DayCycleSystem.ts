import { skyDome } from '../world/SkyDome';
import * as THREE from 'three';
import type { TimeOfDay } from '../types';
import type { SeasonPalette } from './SeasonSystem';

interface LightKeyframe {
  t: number; // 0..1 progress across the day
  sunColor: THREE.Color;
  sunIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  zenith: THREE.Color;
  bgColor: THREE.Color;
  fogDensity: number;
  lanternFactor: number;
  sunPos: THREE.Vector3;
}

const KEYFRAMES: LightKeyframe[] = [
  {
    // Morning — crisp pastel sunlight
    t: 0.0,
    sunColor: new THREE.Color(0xffe2b1),
    sunIntensity: 2.55,
    hemiSky: new THREE.Color(0xc8ecff),
    hemiGround: new THREE.Color(0xffc895),
    hemiIntensity: 1.28,
    bgColor: new THREE.Color(0xfbd9ba),
    zenith: new THREE.Color(0x67c7eb),
    fogDensity: 0.011,
    lanternFactor: 0.1,
    sunPos: new THREE.Vector3(14, 20, 12),
  },
  {
    // Afternoon — warm bright sun overhead
    t: 0.36,
    sunColor: new THREE.Color(0xffedc8),
    sunIntensity: 2.85,
    hemiSky: new THREE.Color(0xbce6ff),
    hemiGround: new THREE.Color(0xe0bd8b),
    hemiIntensity: 1.42,
    bgColor: new THREE.Color(0x90d4ee),
    zenith: new THREE.Color(0x3899df),
    fogDensity: 0.0098,
    lanternFactor: 0.0,
    sunPos: new THREE.Vector3(4, 25, 10),
  },
  {
    // Golden hour — honey amber glow
    t: 0.72,
    sunColor: new THREE.Color(0xffb46b),
    sunIntensity: 2.35,
    hemiSky: new THREE.Color(0xffcfa6),
    hemiGround: new THREE.Color(0xdc947e),
    hemiIntensity: 1.28,
    bgColor: new THREE.Color(0xffb279),
    zenith: new THREE.Color(0x8986c8),
    fogDensity: 0.0145,
    lanternFactor: 0.55,
    sunPos: new THREE.Vector3(-16, 11, 10),
  },
  {
    // Twilight — rich cozy indigo dusk contrasted against warm golden lanterns
    t: 0.87,
    sunColor: new THREE.Color(0x90a4f0),
    sunIntensity: 0.95,
    hemiSky: new THREE.Color(0x6b7ad4),
    hemiGround: new THREE.Color(0x78628a),
    hemiIntensity: 0.72,
    bgColor: new THREE.Color(0x524c8c),
    zenith: new THREE.Color(0x23255e),
    fogDensity: 0.014,
    lanternFactor: 1.0,
    sunPos: new THREE.Vector3(-18, 9, -8),
  },
  {
    // Night — deep cozy indigo sky with crisp golden lantern pools
    t: 1,
    sunColor: new THREE.Color(0x7b93f0),
    sunIntensity: 0.85,
    hemiSky: new THREE.Color(0x6678cf),
    hemiGround: new THREE.Color(0x5c4d7a),
    hemiIntensity: 0.78,
    bgColor: new THREE.Color(0x262b5c),
    zenith: new THREE.Color(0x131942),
    fogDensity: 0.0175,
    lanternFactor: 1,
    sunPos: new THREE.Vector3(-10,18,-12),
  },
];

export class DayCycleSystem {
  public readonly sunLight: THREE.DirectionalLight;
  public readonly hemiLight: THREE.HemisphereLight;
  private readonly sky = skyDome();
  private readonly rim = new THREE.DirectionalLight(0xffce8b, .35);
  private readonly scene: THREE.Scene;
  private readonly fog: THREE.FogExp2;
  private readonly onLanternGlow?: (factor: number) => void;

  /** 0.0 = morning, 1.0 = twilight (takes ~240s real time, pauses gently at twilight) */
  private dayProgress = 0.0;
  private readonly dayDurationSec = 240;

  private readonly tmpColor = new THREE.Color();
  private readonly sunOffset = new THREE.Vector3(14, 20, 12);
  private readonly shadowRight = new THREE.Vector3();
  private readonly shadowUp = new THREE.Vector3();
  private readonly focusPos = new THREE.Vector3(0, 0, 0);
  private readonly skyTintColor = new THREE.Color(0xffffff);
  private skyTintStrength = 0;
  private weatherSunMult = 1;
  private weatherHemiMult = 1;
  private weatherFogMult = 1;
  private qualityFogBoost = 1;
  private readonly weatherFogTint = new THREE.Color(0xffffff);
  private readonly currentWindowColor = new THREE.Color(0xaee0f7);
  private outdoorLightsVisible = true;

  public setOutdoorLightsEnabled(enabled: boolean): void {
    this.outdoorLightsVisible = enabled;
    this.sunLight.visible = enabled;
    this.hemiLight.visible = enabled;
    this.rim.visible = this.sky.visible = enabled;
    if (!enabled) {
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.setHex(0x28232c);
      }
      this.fog.density = 0;
    } else {
      this.applyLighting();
    }
  }

  public setEnvironmentModifiers(
    palette: SeasonPalette,
    weatherMods: { sunMult: number; hemiMult: number; fogMult: number; fogTint: number },
  ): void {
    this.skyTintColor.setHex(palette.skyTint);
    this.skyTintStrength = palette.skyTintStrength;
    this.weatherSunMult = weatherMods.sunMult;
    this.weatherHemiMult = weatherMods.hemiMult;
    this.weatherFogMult = weatherMods.fogMult;
    this.weatherFogTint.setHex(weatherMods.fogTint);
    this.applyLighting();
  }

  public getWindowTintColor(): THREE.Color {
    return this.currentWindowColor;
  }

  public setQualityTuning(shadowHalfExtent: number, fogBoost: number): void {
    const cam = this.sunLight.shadow.camera;
    if (cam.right !== shadowHalfExtent) {
      cam.left = -shadowHalfExtent;
      cam.right = shadowHalfExtent;
      cam.top = shadowHalfExtent;
      cam.bottom = -shadowHalfExtent;
      cam.updateProjectionMatrix();
      this.sunLight.shadow.needsUpdate = true;
    }
    this.qualityFogBoost = fogBoost;
    this.applyLighting();
  }

  public followTarget(pos: THREE.Vector3): void {
    // Quantize in the shadow camera plane, including when the sun is oblique.
    const { camera, mapSize } = this.sunLight.shadow;
    const texel = (camera.right-camera.left) / mapSize.x;
    this.shadowRight.crossVectors(camera.up, this.sunOffset).normalize();
    this.shadowUp.crossVectors(this.sunOffset, this.shadowRight).normalize();
    const u = pos.dot(this.shadowRight), v = pos.dot(this.shadowUp);
    this.focusPos.copy(pos)
      .addScaledVector(this.shadowRight, Math.round(u/texel)*texel-u)
      .addScaledVector(this.shadowUp, Math.round(v/texel)*texel-v);
    this.sunLight.target.position.copy(this.focusPos);
    this.sunLight.position.copy(this.focusPos).add(this.sunOffset);
  }

  constructor(scene: THREE.Scene, onLanternGlow?: (factor: number) => void) {
    this.scene = scene;
    this.onLanternGlow = onLanternGlow;

    this.hemiLight = new THREE.HemisphereLight(0xc8ecff, 0x7c8f59, 1.05);
    scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 2.55);
    this.sunLight.position.set(14, 20, 12);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.radius = 1.65;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;

    const cam = this.sunLight.shadow.camera;
    cam.near = 1;
    cam.far = 70;
    cam.left = -18;
    cam.right = 18;
    cam.top = 18;
    cam.bottom = -18;

    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    this.fog = new THREE.FogExp2(0xaee0f7, 0.0095);
    scene.fog = this.fog;
    this.rim.position.set(-6, 5, -8);
    scene.add(this.rim, this.sky);

    this.applyLighting();
  }

  public getTimeOfDay(): TimeOfDay {
    if (this.dayProgress < 0.28) return 'morning';
    if (this.dayProgress < 0.60) return 'afternoon';
    if (this.dayProgress < 0.85) return 'golden';
    return 'twilight';
  }

  // Night retains twilight schedules for fishing, wildlife and villagers.
  public displayTime(): TimeOfDay | 'night' {
    return this.dayProgress >= .94 ? 'night' : this.getTimeOfDay();
  }

  public get progress(): number {
    return this.dayProgress;
  }

  public setProgress(progress: number): void {
    this.dayProgress = THREE.MathUtils.clamp(progress, 0, 1);
    this.applyLighting();
  }

  public advanceTimePhase(): TimeOfDay | 'night' {
    const cur = this.getTimeOfDay();
    if (cur === 'morning') this.dayProgress = 0.38;
    else if (cur === 'afternoon') this.dayProgress = 0.72;
    else if (cur === 'golden') this.dayProgress = 0.87;
    else if (this.dayProgress < .94) this.dayProgress = 1;
    else this.dayProgress = 0.0;
    this.applyLighting();
    return this.displayTime();
  }

  public update(dt: number, paused = false): void {
    this.sky.material.uniforms.clock.value += dt;
    if (!paused) {
      this.dayProgress = Math.min(1.0, this.dayProgress + dt / this.dayDurationSec);
    }
    this.applyLighting();
  }

  private applyLighting(): void {
    let a = KEYFRAMES[0];
    let b = KEYFRAMES[KEYFRAMES.length - 1];
    for (let i = 0; i < KEYFRAMES.length - 1; i++) {
      if (this.dayProgress >= KEYFRAMES[i].t && this.dayProgress <= KEYFRAMES[i + 1].t) {
        a = KEYFRAMES[i];
        b = KEYFRAMES[i + 1];
        break;
      }
    }
    const span = Math.max(0.0001, b.t - a.t);
    const f = THREE.MathUtils.clamp((this.dayProgress - a.t) / span, 0, 1);

    this.sunLight.color.copy(a.sunColor).lerp(b.sunColor, f);
    this.sunLight.intensity = THREE.MathUtils.lerp(a.sunIntensity, b.sunIntensity, f) * this.weatherSunMult;
    this.sunOffset.copy(a.sunPos).lerp(b.sunPos, f).setLength(34);
    this.sunLight.target.position.copy(this.focusPos);
    this.sunLight.position.copy(this.focusPos).add(this.sunOffset);

    this.hemiLight.color.copy(a.hemiSky).lerp(b.hemiSky, f);
    this.hemiLight.groundColor.copy(a.hemiGround).lerp(b.hemiGround, f);
    this.hemiLight.intensity = THREE.MathUtils.lerp(a.hemiIntensity, b.hemiIntensity, f) * this.weatherHemiMult;

    this.tmpColor.copy(a.bgColor).lerp(b.bgColor, f);
    if (this.skyTintStrength > 0) {
      this.tmpColor.lerp(this.skyTintColor, this.skyTintStrength);
    }
    if (this.weatherFogMult > 1.01) {
      this.tmpColor.lerp(this.weatherFogTint, (this.weatherFogMult > 1.4 ? 0.55 : 0.32) * (1-.8*this.dayProgress));
    }
    const sky = this.sky.material.uniforms;
    sky.horizon.value.copy(this.tmpColor);
    sky.zenith.value.copy(a.zenith).lerp(b.zenith, f).lerp(this.tmpColor, 1-this.weatherSunMult);
    sky.sunDir.value.copy(this.sunOffset).normalize();
    sky.night.value = THREE.MathUtils.smoothstep(this.dayProgress,.78,.99);
    sky.clarity.value = this.weatherSunMult ** 3;
    this.rim.color.setHex(0xffc176).lerp(this.hemiLight.color,sky.night.value);
    this.rim.intensity = .32 + .75 * Math.max(0,1-Math.abs(this.dayProgress-.72)*6);
    this.currentWindowColor.copy(this.tmpColor);

    if (this.outdoorLightsVisible) {
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.copy(this.tmpColor);
      }
      this.fog.color.copy(this.tmpColor);
      this.fog.density = THREE.MathUtils.lerp(a.fogDensity, b.fogDensity, f) * this.weatherFogMult * this.qualityFogBoost;
    }

    const lanternFactor = Math.max(
      THREE.MathUtils.lerp(a.lanternFactor, b.lanternFactor, f),
      this.weatherFogMult > 1.4 ? 0.45 : 0,
    );
    this.onLanternGlow?.(lanternFactor);
  }
}
