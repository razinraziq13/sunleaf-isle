import * as THREE from 'three';
import { createDefaultAppearance, type PlayerAppearance } from '../types';
import { PlayerModel } from './PlayerModel';

export class CharacterPreview {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(32, 260 / 300, 0.1, 20);
  private readonly model = new PlayerModel();
  private readonly turntable = new THREE.Group();
  private targetCanvas: HTMLCanvasElement | null = null;
  private spinYaw = 0.25;
  private dragging = false;
  private lastX = 0;
  private idleCooldown = 0;
  private appearance: PlayerAppearance = createDefaultAppearance();

  private readonly savedViewport = new THREE.Vector4();
  private readonly savedScissor = new THREE.Vector4();

  constructor() {
    this.scene.background = new THREE.Color(0xf6ebd2);

    const hemi = new THREE.HemisphereLight(0xfff9ea, 0xc7a87e, 1.35);
    const key = new THREE.DirectionalLight(0xfff2d6, 1.45);
    key.position.set(2.8, 4.2, 3.6);
    const rim = new THREE.DirectionalLight(0xcbe8ff, 0.55);
    rim.position.set(-2.5, 2.0, -2.2);
    this.scene.add(hemi, key, rim);

    // Cute miniature grassy/wooden diorama pedestal
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xa66e43, roughness: 0.85, flatShading: true });
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x7ac766, roughness: 0.82, flatShading: true });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.94, 0.26, 20), woodMat);
    base.position.y = -0.15;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.1, 20), grassMat);
    cap.position.y = -0.02;

    // Tiny decorative daisy tufts around the pedestal rim
    const petalMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
    const dotMat = new THREE.MeshStandardMaterial({ color: 0xffcf4f, roughness: 0.6 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.45;
      const rx = Math.cos(a) * 0.64;
      const rz = Math.sin(a) * 0.64;
      const blossom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.06, 0), petalMat);
      blossom.position.set(rx, 0.06, rz);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 5), dotMat);
      dot.position.set(rx, 0.1, rz);
      this.turntable.add(blossom, dot);
    }

    this.model.setTool('hand');
    this.model.applyAppearance(this.appearance);
    this.turntable.add(base, cap, this.model.group);
    this.scene.add(this.turntable);

    this.camera.position.set(0, 1.05, 3.35);
    this.camera.lookAt(0, 0.66, 0);
  }

  public attach(canvas: HTMLCanvasElement, initial?: PlayerAppearance): void {
    this.detach();
    this.targetCanvas = canvas;
    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'grab';
    if (initial) this.setAppearance(initial, false);

    canvas.onpointerdown = (e) => {
      this.dragging = true;
      this.lastX = e.clientX;
      this.idleCooldown = 1.6;
      canvas.style.cursor = 'grabbing';
      try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    };
    canvas.onpointermove = (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastX;
      this.lastX = e.clientX;
      this.spinYaw += dx * 0.014;
      this.idleCooldown = 1.6;
    };
    const endDrag = () => {
      this.dragging = false;
      canvas.style.cursor = 'grab';
    };
    canvas.onpointerup = endDrag;
    canvas.onpointercancel = endDrag;
  }

  public detach(): void {
    if (!this.targetCanvas) return;
    this.targetCanvas.onpointerdown = null;
    this.targetCanvas.onpointermove = null;
    this.targetCanvas.onpointerup = null;
    this.targetCanvas.onpointercancel = null;
    this.targetCanvas = null;
    this.dragging = false;
  }

  public isAttached(): boolean {
    return this.targetCanvas !== null && this.targetCanvas.isConnected;
  }

  public setAppearance(app: PlayerAppearance, celebrate = true): void {
    this.appearance = { ...app };
    this.model.applyAppearance(this.appearance);
    if (celebrate) this.model.triggerCelebrate();
  }

  public renderIfActive(renderer: THREE.WebGLRenderer, dt: number): boolean {
    const target = this.targetCanvas;
    if (!target || !target.isConnected) {
      if (target) this.detach();
      return false;
    }
    const ctx = target.getContext('2d');
    if (!ctx) return false;

    if (!this.dragging) {
      if (this.idleCooldown > 0) this.idleCooldown = Math.max(0, this.idleCooldown - dt);
      else this.spinYaw += dt * 0.42;
    }
    this.turntable.rotation.y = this.spinYaw;
    this.model.update(dt, false, false);

    // Match aspect ratio dynamically
    const dstW = target.width;
    const dstH = target.height;
    if (dstW <= 0 || dstH <= 0) return false;
    this.camera.aspect = dstW / dstH;
    this.camera.updateProjectionMatrix();

    const buf = renderer.domElement;
    const sw = Math.min(buf.width, Math.max(120, dstW));
    const sh = Math.min(buf.height, Math.max(120, dstH));
    if (sw <= 0 || sh <= 0) return false;

    const prevTarget = renderer.getRenderTarget();
    const prevScissorTest = renderer.getScissorTest();
    renderer.getViewport(this.savedViewport);
    renderer.getScissor(this.savedScissor);

    try {
      renderer.setRenderTarget(null);
      const dpr = renderer.getPixelRatio() || 1;
      const vw = sw / dpr;
      const vh = sh / dpr;
      renderer.setViewport(0, 0, vw, vh);
      renderer.setScissor(0, 0, vw, vh);
      renderer.setScissorTest(true);
      renderer.render(this.scene, this.camera);

      // Copy the scissored bottom-left corner to the modal's 2D canvas
      ctx.clearRect(0, 0, dstW, dstH);
      ctx.drawImage(buf, 0, buf.height - sh, sw, sh, 0, 0, dstW, dstH);
    } finally {
      renderer.setRenderTarget(prevTarget);
      renderer.setViewport(this.savedViewport);
      renderer.setScissor(this.savedScissor);
      renderer.setScissorTest(prevScissorTest);
    }
    return true;
  }
}
