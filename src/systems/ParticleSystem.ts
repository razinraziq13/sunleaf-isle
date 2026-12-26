import * as THREE from 'three';

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  age: number;
  life: number;
  gravity: number;
}

export class ParticleSystem {
  public readonly group = new THREE.Group();
  private readonly particles: Particle[] = [];
  private readonly floatingLayer: HTMLElement;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly projVec = new THREE.Vector3();

  private readonly sphereGeo = new THREE.SphereGeometry(0.06, 6, 5);
  private readonly boxGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
  private readonly diamondGeo = new THREE.OctahedronGeometry(0.075, 0);
  private particleScale = 1.0;
  private dustToggle = false;

  public setParticleScale(scale: number): void {
    this.particleScale = Math.max(0.25, Math.min(1, scale));
  }

  constructor(camera: THREE.PerspectiveCamera, floatingLayer: HTMLElement) {
    this.camera = camera;
    this.floatingLayer = floatingLayer;
    this.group.name = 'Particles';
  }

  public spawnDirtPuff(pos: THREE.Vector3): void {
    this.spawnBurst(pos, this.boxGeo, 0x9d6b43, 8, 2.2, 5.5, 0.48);
  }

  public spawnWaterDroplets(pos: THREE.Vector3): void {
    this.spawnBurst(pos, this.sphereGeo, 0x67c8f0, 10, 2.4, 7.0, 0.52);
  }

  public spawnSparkles(pos: THREE.Vector3, color = 0xffe46b): void {
    this.spawnBurst(pos, this.diamondGeo, color, 10, 2.6, 2.4, 0.62);
  }

  public spawnWoodPuff(pos: THREE.Vector3): void {
    this.spawnBurst(pos, this.boxGeo, 0xc99c6b, 9, 2.3, 4.8, 0.46);
  }

  public spawnSplash(pos: THREE.Vector3): void {
    this.spawnBurst(pos, this.sphereGeo, 0xbef0ff, 12, 2.9, 6.2, 0.56);
  }

  public spawnFootDust(pos: THREE.Vector3): void {
    if (this.particleScale < 0.7) {
      this.dustToggle = !this.dustToggle;
      if (this.dustToggle) return;
    }
    const mat = new THREE.MeshBasicMaterial({ color: 0xf7eee0, transparent: true, opacity: 0.72 });
    for (let i = 0; i < 2; i++) {
      const m = new THREE.Mesh(this.sphereGeo, mat.clone());
      m.position.set(
        pos.x + (Math.random() - 0.5) * 0.24,
        pos.y + 0.08,
        pos.z + (Math.random() - 0.5) * 0.24,
      );
      const s = 0.7 + Math.random() * 0.55;
      m.scale.set(s, s, s);
      this.group.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.65 + Math.random() * 0.35, (Math.random() - 0.5) * 0.5),
        age: 0,
        life: 0.34,
        gravity: 0.9,
      });
    }
  }

  public spawnHearts(pos: THREE.Vector3): void {
    this.spawnBurst(pos, this.diamondGeo, 0xff7da0, 10, 2.0, -1.2, 0.95);
    for (let i = 0; i < 3; i++) {
      window.setTimeout(() => {
        const offset = new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.15 + i * 0.1, (Math.random() - 0.5) * 0.4);
        this.spawnFloatingText(pos.clone().add(offset), '♥', '#e65b7d');
      }, i * 110);
    }
  }

  private spawnBurst(
    origin: THREE.Vector3,
    geo: THREE.BufferGeometry,
    color: number,
    count: number,
    speed: number,
    gravity: number,
    life: number,
  ): void {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
    const actualCount = Math.max(2, Math.round(count * this.particleScale));
    for (let i = 0; i < actualCount; i++) {
      const m = new THREE.Mesh(geo, mat.clone());
      const angle = (i / actualCount) * Math.PI * 2 + Math.random() * 0.45;
      const spd = speed * (0.45 + Math.random() * 0.65);
      m.position.set(
        origin.x + (Math.random() - 0.5) * 0.25,
        origin.y + 0.16,
        origin.z + (Math.random() - 0.5) * 0.25,
      );
      const scale = 0.65 + Math.random() * 0.65;
      m.scale.set(scale, scale, scale);
      this.group.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(angle) * spd * 0.55, speed * (0.65 + Math.random() * 0.65), Math.sin(angle) * spd * 0.55),
        age: 0,
        life: life * (0.8 + Math.random() * 0.35),
        gravity,
      });
    }
  }

  public spawnFloatingText(worldPos: THREE.Vector3, text: string, color = '#5e8f48'): void {
    this.projVec.copy(worldPos);
    this.projVec.project(this.camera);
    const x = (this.projVec.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-this.projVec.y * 0.5 + 0.5) * window.innerHeight;

    const el = document.createElement('div');
    el.className = 'floating-text';
    el.textContent = text;
    el.style.left = `${Math.round(x)}px`;
    el.style.top = `${Math.round(y)}px`;
    el.style.color = color;
    this.floatingLayer.appendChild(el);

    window.setTimeout(() => {
      el.remove();
    }, 1180);
  }

  public update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.group.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 4;
      p.mesh.rotation.y += dt * 3;
      const t = 1 - p.age / p.life;
      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = t;
      p.mesh.scale.multiplyScalar(0.985);
    }
  }
}
