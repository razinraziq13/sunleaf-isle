import * as THREE from 'three';

export class IntroSystem {
  public readonly group = new THREE.Group();
  public isActive = false;

  private readonly ferry = new THREE.Group();
  private readonly wake: THREE.Mesh[] = [];
  private readonly overlay: HTMLElement;
  private readonly captionEl: HTMLElement;
  private readonly questPill: HTMLElement;
  private elapsed = 0;
  private readonly duration = 9.5;
  private pierWorld = new THREE.Vector3();
  private cottageWorld = new THREE.Vector3();
  private onFinish?: () => void;

  constructor(uiRoot: HTMLElement) {
    this.group.name = 'IntroFerry';
    this.group.visible = false;

    // Cozy low-poly wooden ferry with warm cabin lights
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x8f5934, roughness: 0.85, flatShading: true });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xfff3dc, roughness: 0.8, flatShading: true });
    const cabinMat = new THREE.MeshStandardMaterial({ color: 0xd96b52, roughness: 0.78, flatShading: true });
    const glowMat = new THREE.MeshStandardMaterial({ color: 0xffe49c, emissive: 0xffb347, emissiveIntensity: 0.9 });

    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.75, 5.2), hullMat);
    hull.position.y = 0.22;
    hull.castShadow = true;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 4.9), trimMat);
    deck.position.y = 0.65;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.35, 2.2), trimMat);
    cabin.position.set(0, 1.38, -0.45);
    cabin.castShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.18, 2.5), cabinMat);
    roof.position.set(0, 2.12, -0.45);
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.8, 8), cabinMat);
    chimney.position.set(0, 2.55, -0.95);
    const winL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 1.25), glowMat);
    winL.position.set(-0.9, 1.48, -0.45);
    const winR = winL.clone();
    winR.position.x = 0.9;
    this.ferry.add(hull, deck, cabin, roof, chimney, winL, winR);
    this.group.add(this.ferry);

    // Simple wake ripple rings
    const wakeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 });
    for (let i = 0; i < 4; i++) {
      const r = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.6, 16), wakeMat.clone());
      r.rotation.x = -Math.PI / 2;
      r.position.y = 0.02;
      r.visible = false;
      this.group.add(r);
      this.wake.push(r);
    }

    // Minimalist cutscene caption & Skip button
    this.overlay = document.createElement('div');
    this.overlay.className = 'intro-overlay';
    this.overlay.hidden = true;
    this.overlay.innerHTML = `
      <div class="intro-caption" id="intro-caption">⛴️ Arriving at Sunleaf Isle...</div>
      <button type="button" class="intro-skip-btn" id="intro-skip-btn">Skip &gt;&gt;</button>
    `;
    uiRoot.appendChild(this.overlay);
    this.captionEl = this.overlay.querySelector('#intro-caption')!;
    this.questPill = document.createElement('div');
    this.questPill.className = 'checklist-card';
    this.questPill.style.top = 'max(68px, calc(env(safe-area-inset-top) + 56px))';
    this.questPill.hidden = true;
    uiRoot.appendChild(this.questPill);
    this.overlay.querySelector('#intro-skip-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.finish();
    });
  }

  public setQuestHint(text: string | null): void {
    this.questPill.hidden = !text;
    if (text) this.questPill.textContent = text;
  }

  public start(pierWorld: THREE.Vector3, cottageWorld: THREE.Vector3, onFinish: () => void): void {
    this.pierWorld.copy(pierWorld);
    this.cottageWorld.copy(cottageWorld);
    this.elapsed = 0;
    this.isActive = true;
    this.onFinish = onFinish;
    this.group.visible = true;
    this.overlay.hidden = false;
    this.ferry.position.set(pierWorld.x + 2, -0.05, pierWorld.z + 18);
  }

  public finish(): void {
    if (!this.isActive) return;
    this.isActive = false;
    this.group.visible = false;
    this.overlay.hidden = true;
    const cb = this.onFinish;
    this.onFinish = undefined;
    cb?.();
  }

  public update(dt: number, camera: THREE.PerspectiveCamera, playerPos: THREE.Vector3): void {
    if (!this.isActive) return;
    this.elapsed += dt;
    const t = Math.min(1, this.elapsed / this.duration);

    if (t < 0.45) {
      // Ferry glides smoothly up to the Golden Coast pier
      const u = t / 0.45;
      const ease = 1 - (1 - u) * (1 - u);
      this.ferry.position.set(
        this.pierWorld.x + 2.2,
        -0.05 + Math.sin(this.elapsed * 3) * 0.08,
        this.pierWorld.z + THREE.MathUtils.lerp(18, 2.2, ease),
      );
      this.ferry.rotation.z = Math.sin(this.elapsed * 2.2) * 0.03;
      this.captionEl.textContent = '⛴️ Arriving at Golden Coast...';
      camera.position.set(
        this.ferry.position.x + 9,
        6.5,
        this.ferry.position.z + 10,
      );
      camera.lookAt(this.ferry.position.x, 1.0, this.ferry.position.z);
      for (let i = 0; i < this.wake.length; i++) {
        const w = this.wake[i];
        w.visible = true;
        const p = ((this.elapsed * 1.4 + i * 0.25) % 1);
        w.position.set(this.ferry.position.x, 0.03, this.ferry.position.z + 2.6 + p * 4.5);
        w.scale.setScalar(0.7 + p * 1.6);
        (w.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.55;
      }
    } else if (t < 0.72) {
      // Hop onto the pier — warm welcome caption!
      for (const w of this.wake) w.visible = false;
      const u = (t - 0.45) / 0.27;
      this.captionEl.textContent = '👋 Pip: "Welcome home to Sunleaf Isle!"';
      camera.position.lerp(
        new THREE.Vector3(this.pierWorld.x + 6, 5.2, this.pierWorld.z + 8),
        Math.min(1, dt * 3),
      );
      camera.lookAt(
        THREE.MathUtils.lerp(this.ferry.position.x, playerPos.x, u),
        1.1,
        THREE.MathUtils.lerp(this.ferry.position.z, playerPos.z, u),
      );
    } else {
      // Smooth aerial pan up to Homestead Farm Cottage
      const u = (t - 0.72) / 0.28;
      const ease = u * u * (3 - 2 * u);
      this.captionEl.textContent = '🌾 Your new life at Homestead Farm awaits!';
      const targetCam = new THREE.Vector3(
        this.cottageWorld.x + 11,
        10.5,
        this.cottageWorld.z + 12,
      );
      camera.position.lerp(targetCam, Math.min(1, dt * (2.5 + ease * 2)));
      camera.lookAt(this.cottageWorld.x, 1.2, this.cottageWorld.z);
    }

    if (this.elapsed >= this.duration) {
      this.finish();
    }
  }
}
