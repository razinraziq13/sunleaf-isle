import { groundShadow } from '../world/ProceduralTextures';
import * as THREE from 'three';
import type { GridCoord, TimeOfDay } from '../types';
import type { TerrainGrid } from '../world/TerrainGrid';

export class PetCompanion {
  public readonly group = new THREE.Group();
  public readonly pos = new THREE.Vector3();
  public petsCount = 0;

  private readonly bodyPivot = new THREE.Group();
  private readonly tailPivot = new THREE.Group();
  private readonly headGroup = new THREE.Group();
  private readonly legs: THREE.Mesh[] = [];
  private readonly terrain: TerrainGrid;
  private readonly bubbleEl: HTMLElement;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly projVec = new THREE.Vector3();

  private facing = 0;
  private walkPhase = 0;
  private hopTimer = 0;
  private chaseTimer = 0;
  private chaseCooldown = 8;
  private readonly catMeshGroup = new THREE.Group();
  private catEnabled = false;
  private sniffTarget: { wx: number; wz: number } | null = null;

  public setCatAdopted(adopted: boolean): void {
    this.catEnabled = adopted;
    this.catMeshGroup.visible = adopted;
  }

  public setDigSpotHint(target: { wx: number; wz: number } | null): void {
    this.sniffTarget = target;
  }

  constructor(
    terrain: TerrainGrid,
    camera: THREE.PerspectiveCamera,
    floatingLayer: HTMLElement,
    spawnTile: GridCoord,
  ) {
    this.terrain = terrain;
    this.camera = camera;
    this.group.name = 'PetShiba';
    groundShadow(this.group,.84,.92);
    this.group.add(this.bodyPivot);

    const tanMat = new THREE.MeshStandardMaterial({ color: 0xe3a85f, roughness: 0.8, flatShading: true });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.84, flatShading: true });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0xe05858, roughness: 0.65 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x2b211a, roughness: 0.35 });

    // Rounded Shiba body
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.24, 5, 10), tanMat);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 0.26, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    this.bodyPivot.add(body);

    // Cream chest puff
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 7), creamMat);
    chest.position.set(0, 0.24, 0.16);
    this.bodyPivot.add(chest);

    // Red collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 6, 12), collarMat);
    collar.rotation.x = Math.PI / 2 - 0.35;
    collar.position.set(0, 0.35, 0.17);
    this.bodyPivot.add(collar);

    // 4 short stubby legs
    const legGeo = new THREE.CylinderGeometry(0.045, 0.04, 0.16, 6);
    for (const [lx, lz] of [[-0.09, 0.12], [0.09, 0.12], [-0.09, -0.12], [0.09, -0.12]]) {
      const leg = new THREE.Mesh(legGeo, creamMat);
      leg.position.set(lx, 0.08, lz);
      leg.castShadow = true;
      this.bodyPivot.add(leg);
      this.legs.push(leg);
    }

    // Curled wagging Shiba tail
    this.tailPivot.position.set(0, 0.34, -0.22);
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.038, 6, 10, Math.PI * 1.4), tanMat);
    tail.rotation.y = Math.PI / 2;
    tail.position.set(0, 0.06, -0.05);
    tail.castShadow = true;
    this.tailPivot.add(tail);
    this.bodyPivot.add(this.tailPivot);

    // Cute rounded Shiba head + snout + floppy ears
    this.headGroup.position.set(0, 0.44, 0.22);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 9), tanMat);
    head.scale.set(1.08, 0.96, 1.0);
    head.castShadow = true;
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 7), creamMat);
    muzzle.scale.set(1.15, 0.78, 1.0);
    muzzle.position.set(0, -0.04, 0.14);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 5), darkMat);
    nose.position.set(0, -0.01, 0.23);

    for (const sx of [-0.075, 0.075]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), darkMat);
      eye.position.set(sx, 0.035, 0.165);
      // Floppy triangular ear
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.15, 5), tanMat);
      ear.position.set(sx * 1.85, 0.13, 0.01);
      ear.rotation.z = sx < 0 ? 0.55 : -0.55;
      ear.rotation.x = 0.25;
      ear.castShadow = true;
      this.headGroup.add(eye, ear);
    }

    this.headGroup.add(head, muzzle, nose);
    this.bodyPivot.add(this.headGroup);

    const safe = terrain.findNearestWalkableTile(spawnTile.gx, spawnTile.gz);
    const { wx, wz } = terrain.gridToWorld(safe.gx, safe.gz);
    this.pos.set(wx, terrain.getHeightAtWorld(wx, wz), wz);
    this.group.position.copy(this.pos);

    this.bubbleEl = document.createElement('div');
    this.bubbleEl.className = 'npc-bubble';
    this.bubbleEl.textContent = '🐾';
    floatingLayer.appendChild(this.bubbleEl);

    this.group.traverse((obj) => {
      obj.userData.isPet = true;
    });

    // Cozy secondary companion: Calico Cat (visible once adopted!)
    const catBody = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.13, 0.18, 4, 8),
      new THREE.MeshStandardMaterial({ color: 0xfff3de, roughness: 0.82, flatShading: true }),
    );
    catBody.rotation.x = Math.PI / 2;
    catBody.position.set(-0.78, 0.22, -0.35);
    const catHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xe39454, roughness: 0.8, flatShading: true }),
    );
    catHead.position.set(-0.78, 0.36, -0.15);
    for (const sx of [-0.07, 0.07]) {
      const ear = new THREE.Mesh(
        new THREE.ConeGeometry(0.05, 0.11, 4),
        new THREE.MeshStandardMaterial({ color: 0x4a3525 }),
      );
      ear.position.set(-0.78 + sx, 0.5, -0.15);
      this.catMeshGroup.add(ear);
    }
    this.catMeshGroup.add(catBody, catHead);
    this.catMeshGroup.visible = false;
    this.group.add(this.catMeshGroup);
  }

  private chaseTarget: THREE.Vector3 | null = null;

  public setPosition(wx: number, wz: number): void {
    const g = this.terrain.worldToGrid(wx, wz);
    const safe = this.terrain.findNearestWalkableTile(g.gx, g.gz);
    const w = this.terrain.gridToWorld(safe.gx, safe.gz);
    this.pos.set(w.wx, this.terrain.getHeightAtWorld(w.wx, w.wz), w.wz);
    this.group.position.copy(this.pos);
  }

  public isNearPlayer(playerPos: THREE.Vector3): boolean {
    return Math.hypot(playerPos.x - this.pos.x, playerPos.z - this.pos.z) <= 2.6;
  }

  public pet(): THREE.Vector3 {
    this.hopTimer = 0.55;
    this.petsCount += 1;
    return this.pos.clone().add(new THREE.Vector3(0, 0.85, 0));
  }

  public hideBubble(): void {
    this.bubbleEl.classList.remove('visible');
  }

  public update(
    dt: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    timeOfDay: TimeOfDay,
    campfirePos: THREE.Vector3,
    hideBubble: boolean,
  ): void {
    const isTwilight = timeOfDay === 'twilight';
    let targetX = playerPos.x;
    let targetZ = playerPos.z;
    let stopDist = 2.05;
    let maxSpeed = 4.2;

    if (isTwilight) {
      // Curl up near the warm Plaza Campfire at night
      targetX = campfirePos.x - 1.5;
      targetZ = campfirePos.z + 1.1;
      stopDist = 0.45;
      maxSpeed = 2.6;
    } else if (this.sniffTarget && Math.hypot(this.sniffTarget.wx - playerPos.x, this.sniffTarget.wz - playerPos.z) < 9.5) {
      // Friendly pets sniff out nearby hidden buried Dig Spots!
      targetX = this.sniffTarget.wx;
      targetZ = this.sniffTarget.wz;
      stopDist = 0.55;
      maxSpeed = 3.4;
    } else {
      // Occasional playful butterfly chase when near player
      this.chaseCooldown -= dt;
      if (this.chaseTimer > 0) {
        this.chaseTimer -= dt;
        if (this.chaseTarget) {
          targetX = this.chaseTarget.x;
          targetZ = this.chaseTarget.z;
          stopDist = 0.4;
          maxSpeed = 3.3;
        }
      } else if (this.chaseCooldown <= 0 && Math.hypot(playerPos.x - this.pos.x, playerPos.z - this.pos.z) < 3.6) {
        this.chaseTimer = 2.2;
        this.chaseCooldown = 14 + Math.random() * 8;
        this.chaseTarget = new THREE.Vector3(
          playerPos.x + (Math.random() - 0.5) * 4.5,
          this.pos.y,
          playerPos.z + (Math.random() - 0.5) * 4.5,
        );
      }
    }

    const dx = targetX - this.pos.x;
    const dz = targetZ - this.pos.z;
    const dist = Math.hypot(dx, dz);
    let isMoving = false;

    if (dist > stopDist) {
      const moveAmt = Math.min(maxSpeed * dt, dist - stopDist + 0.08);
      const nx = this.pos.x + (dx / dist) * moveAmt;
      const nz = this.pos.z + (dz / dist) * moveAmt;
      const fg = this.terrain.worldToGrid(this.pos.x, this.pos.z);
      const tg = this.terrain.worldToGrid(nx, nz);
      if (this.terrain.canStep(fg.gx, fg.gz, tg.gx, tg.gz)) {
        this.pos.x = nx;
        this.pos.z = nz;
        this.pos.y = THREE.MathUtils.lerp(this.pos.y, this.terrain.getHeightAtWorld(nx, nz), Math.min(1, dt * 14));
        const desired = Math.atan2(dx, dz);
        let diff = desired - this.facing;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.facing += diff * Math.min(1, dt * 10);
        isMoving = true;
      } else if (dist > 9.0) {
        // Gentle catch-up if player crossed a wide detour or ramp far away
        const pg = this.terrain.worldToGrid(playerPos.x, playerPos.z);
        const safe = this.terrain.findNearestWalkableTile(pg.gx - 1, pg.gz + 1);
        const w = this.terrain.gridToWorld(safe.gx, safe.gz);
        this.pos.set(w.wx, this.terrain.getHeightAtWorld(w.wx, w.wz), w.wz);
      }
    }

    // Happy hop when petted
    let hopY = 0;
    if (this.hopTimer > 0) {
      this.hopTimer = Math.max(0, this.hopTimer - dt);
      hopY = Math.sin((1 - this.hopTimer / 0.55) * Math.PI) * 0.42;
      this.tailPivot.rotation.y = Math.sin(elapsed * 28) * 0.7;
    } else {
      this.tailPivot.rotation.y = Math.sin(elapsed * (isMoving ? 14 : 6)) * (isMoving ? 0.55 : 0.35);
    }

    if (isMoving) {
      this.walkPhase += dt * 13;
      this.bodyPivot.position.y = Math.abs(Math.cos(this.walkPhase)) * 0.055 + hopY;
      this.bodyPivot.scale.set(1, 1, 1);
      const s = Math.sin(this.walkPhase);
      this.legs[0].rotation.x = s * 0.55;
      this.legs[1].rotation.x = -s * 0.55;
      this.legs[2].rotation.x = -s * 0.55;
      this.legs[3].rotation.x = s * 0.55;
    } else if (isTwilight && dist <= stopDist + 0.3) {
      // Curled-up sleeping pose
      this.bodyPivot.position.y = -0.09 + hopY;
      this.bodyPivot.scale.set(1.06, 0.78, 1.06);
      this.legs.forEach((l) => (l.rotation.x = 0.8));
    } else {
      // Gentle sitting / breathing idle pose
      this.bodyPivot.position.y = Math.sin(elapsed * 2.8) * 0.014 + hopY - 0.03;
      this.bodyPivot.scale.set(1, 0.94, 1);
      this.legs[0].rotation.x = 0;
      this.legs[1].rotation.x = 0;
      this.legs[2].rotation.x = -0.65;
      this.legs[3].rotation.x = -0.65;
    }

    this.group.position.copy(this.pos);
    this.group.rotation.y = this.facing;

    // Floating heart/paw/sniff bubble when near player
    const nearDig = !!this.sniffTarget && Math.hypot(this.sniffTarget.wx - this.pos.x, this.sniffTarget.wz - this.pos.z) < 1.5;
    if (!hideBubble && (this.isNearPlayer(playerPos) || nearDig)) {
      this.projVec.set(this.pos.x, this.pos.y + 0.95, this.pos.z);
      this.projVec.project(this.camera);
      this.bubbleEl.style.left = `${Math.round((this.projVec.x * 0.5 + 0.5) * window.innerWidth)}px`;
      this.bubbleEl.style.top = `${Math.round((-this.projVec.y * 0.5 + 0.5) * window.innerHeight)}px`;
      this.bubbleEl.textContent = this.hopTimer > 0 ? '♥' : nearDig ? '✨' : '🐾';
      this.bubbleEl.classList.add('visible');
    } else {
      this.bubbleEl.classList.remove('visible');
    }
    if (this.catEnabled) {
      this.catMeshGroup.position.y = Math.abs(Math.sin(elapsed * 2.2)) * 0.03;
    }
  }
}
