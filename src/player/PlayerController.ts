import * as THREE from 'three';
import type { GridCoord } from '../types';
import type { TerrainGrid } from '../world/TerrainGrid';
import type { PlayerModel } from './PlayerModel';

const COLLISION_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [1, 0], [-1, 0], [0, 1], [0, -1],
  [0.7071, 0.7071], [-0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, -0.7071],
];

export class PlayerController {
  public readonly position = new THREE.Vector3();
  public facingAngle = 0; // 0 = facing +Z (south toward camera)
  public isMoving = false;
  public isSprinting = false;
  public inputBlocked = false;
  public isSitting = false;
  private preSitPos = new THREE.Vector3();
  private preSitDistance = 13.5;
  /** Optional handler invoked on KeyE; return true if it handled an NPC/shop interaction (skips camera rotate). */
  public onInteractKey?: () => boolean;
  /** Optional override for indoor collision & ground height. When null, uses outdoor TerrainGrid. */
  public customWalkableCheck?: ((wx: number, wz: number) => boolean) | null;
  public customWorldToGrid?: ((wx: number, wz: number) => GridCoord) | null;

  private readonly terrain: TerrainGrid;
  private readonly model: PlayerModel;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private touchSprinting = false;
  private pinchDist = 0;

  private readonly moveSpeed = 5.0;
  public sprintMultiplier = 1.6;
  private readonly playerRadius = 0.32;
  private readonly cameraPitch = THREE.MathUtils.degToRad(45);

  private currentYaw = 0;
  private targetYaw = 0;
  private currentDistance = 13.5;
  private targetDistance = 13.5;
  private readonly minDistance = 8.0;
  private readonly maxDistance = 22.0;

  private readonly smoothCamTarget = new THREE.Vector3();
  private readonly tempVec = new THREE.Vector3();

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (this.inputBlocked) return;
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    this.keys.add(code);

    if (e.repeat) return;
    if (code === 'KeyQ') {
      this.targetYaw -= Math.PI / 2;
    } else if (code === 'KeyE') {
      if (this.onInteractKey?.()) return;
      this.targetYaw += Math.PI / 2;
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  public sceneGroundY?: (x:number,z:number) => number;
  public zoomSensitivity = 1;
  private readonly onWheel = (e: WheelEvent): void => {
    if (this.inputBlocked) return;
    this.targetDistance = THREE.MathUtils.clamp(
      this.targetDistance + Math.sign(e.deltaY) * 1.1 * this.zoomSensitivity,
      this.minDistance,
      this.maxDistance,
    );
  };

  private readonly onBlur = (): void => {
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchSprinting = false;
    this.pinchDist = 0;
  };

  private readonly onTouchStart = (e: TouchEvent): void => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      this.pinchDist = Math.hypot(dx, dy);
    }
  };

  private readonly onTouchMove = (e: TouchEvent): void => {
    if (this.inputBlocked || e.touches.length !== 2) return;
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    const dist = Math.hypot(dx, dy);
    if (this.pinchDist > 10) {
      const delta = (this.pinchDist - dist) * 0.04 * this.zoomSensitivity;
      this.adjustZoom(delta);
    }
    this.pinchDist = dist;
  };

  private readonly onTouchEnd = (e: TouchEvent): void => {
    if (e.touches.length < 2) this.pinchDist = 0;
  };

  public setTouchInput(x: number, z: number, sprint: boolean): void {
    this.touchMoveX = x;
    this.touchMoveZ = z;
    this.touchSprinting = sprint;
  }

  public adjustZoom(delta: number): void {
    this.targetDistance = THREE.MathUtils.clamp(
      this.targetDistance + delta,
      this.minDistance,
      this.maxDistance,
    );
  }

  constructor(
    terrain: TerrainGrid,
    model: PlayerModel,
    camera: THREE.PerspectiveCamera,
    domElement: HTMLElement,
    spawnTile: GridCoord,
    signal: AbortSignal,
  ) {
    this.terrain = terrain;
    this.model = model;
    this.camera = camera;

    const { wx, wz } = terrain.gridToWorld(spawnTile.gx, spawnTile.gz);
    this.setPosition(wx, wz, true);

    window.addEventListener('keydown', this.onKeyDown, { signal });
    window.addEventListener('keyup', this.onKeyUp, { signal });
    window.addEventListener('blur', this.onBlur, { signal });
    domElement.addEventListener('wheel', this.onWheel, { passive: true, signal });
    domElement.addEventListener('touchstart', this.onTouchStart, { passive: true, signal });
    domElement.addEventListener('touchmove', this.onTouchMove, { passive: true, signal });
    domElement.addEventListener('touchend', this.onTouchEnd, { passive: true, signal });
    domElement.addEventListener('touchcancel', this.onTouchEnd, { passive: true, signal });
  }

  public setPosition(wx: number, wz: number, snapCamera = false): void {
    const wy = this.customWalkableCheck ? this.sceneGroundY?.(wx,wz) ?? 0 : this.terrain.getHeightAtWorld(wx, wz);
    this.position.set(wx, wy, wz);
    this.model.group.position.copy(this.position);
    if (snapCamera) {
      this.smoothCamTarget.copy(this.position);
      this.applyCameraImmediate();
    }
  }

  public clearKeys(): void {
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchSprinting = false;
    this.isMoving = false;
  }

  public sitAt(seatPos: THREE.Vector3, facing: number): void {
    if (this.isSitting) return;
    this.preSitPos.copy(this.position);
    this.preSitDistance = this.targetDistance;
    this.isSitting = true;
    this.model.setSitting(true);
    this.position.copy(seatPos);
    this.facingAngle = facing;
    this.targetDistance = 9.5;
    this.model.group.position.copy(this.position);
    this.model.group.rotation.y = this.facingAngle;
  }

  public standUp(): void {
    if (!this.isSitting) return;
    this.isSitting = false;
    this.model.setSitting(false);
    this.position.copy(this.preSitPos);
    this.targetDistance = this.preSitDistance;
    this.model.group.position.copy(this.position);
  }

  public rotateCamera(dir: -1 | 1): void {
    this.targetYaw += dir * (Math.PI / 2);
  }

  public getCameraYaw(): number {
    return this.targetYaw;
  }

  public setCameraYaw(yaw: number): void {
    this.currentYaw = yaw;
    this.targetYaw = yaw;
    this.applyCameraImmediate();
  }

  public getTargetTile(): GridCoord {
    const fx = Math.sin(this.facingAngle);
    const fz = Math.cos(this.facingAngle);
    const aheadX = this.position.x + fx * 0.92;
    const aheadZ = this.position.z + fz * 0.92;
    const toGrid = this.customWorldToGrid ?? ((x, z) => this.terrain.worldToGrid(x, z));
    const { gx, gz } = toGrid(aheadX, aheadZ);
    const pGrid = toGrid(this.position.x, this.position.z);

    if (gx === pGrid.gx && gz === pGrid.gz) {
      if (Math.abs(fx) >= Math.abs(fz)) {
        return { gx: pGrid.gx + Math.sign(fx || 1), gz: pGrid.gz };
      }
      return { gx: pGrid.gx, gz: pGrid.gz + Math.sign(fz || 1) };
    }
    return { gx, gz };
  }

  private canOccupy(wx: number, wz: number, fromGx: number, fromGz: number): boolean {
    const r = this.playerRadius;
    if (this.customWalkableCheck) {
      for (let i = 0; i < COLLISION_OFFSETS.length; i++) {
        const off = COLLISION_OFFSETS[i];
        if (!this.customWalkableCheck(wx + off[0] * r, wz + off[1] * r)) return false;
      }
      return true;
    }
    for (let i = 0; i < COLLISION_OFFSETS.length; i++) {
      const off = COLLISION_OFFSETS[i];
      const { gx, gz } = this.terrain.worldToGrid(wx + off[0] * r, wz + off[1] * r);
      if (!this.terrain.canStep(fromGx, fromGz, gx, gz)) return false;
    }
    return true;
  }

  private applyCameraImmediate(): void {
    // Pull back to the horizon at maximum zoom while keeping close-up farming top-down.
    const pitch = this.customWalkableCheck ? this.cameraPitch :
      THREE.MathUtils.lerp(this.cameraPitch, .193, THREE.MathUtils.smoothstep(this.currentDistance, 14, this.maxDistance));
    const horiz = Math.cos(pitch) * this.currentDistance;
    const vert = Math.sin(pitch) * this.currentDistance;
    this.camera.position.set(
      this.smoothCamTarget.x + Math.sin(this.currentYaw) * horiz,
      this.smoothCamTarget.y + vert + 0.65,
      this.smoothCamTarget.z + Math.cos(this.currentYaw) * horiz,
    );
    this.tempVec.set(this.smoothCamTarget.x, this.smoothCamTarget.y + 0.45, this.smoothCamTarget.z);
    this.camera.lookAt(this.tempVec);
  }

  public update(dt: number): void {
    let inputX = 0;
    let inputZ = 0;
    if (!this.inputBlocked) {
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputX -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputX += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputZ -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputZ += 1;
      if (inputX === 0 && inputZ === 0 && (this.touchMoveX !== 0 || this.touchMoveZ !== 0)) {
        inputX = this.touchMoveX;
        inputZ = this.touchMoveZ;
      }
    }

    this.isMoving = inputX !== 0 || inputZ !== 0;
    this.isSprinting = this.isMoving && !this.inputBlocked && (
      this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprinting
    );

    if (this.isSitting) {
      if (this.isMoving) {
        this.standUp();
      } else {
        this.model.group.position.copy(this.position);
        this.model.group.rotation.y = this.facingAngle;
        this.model.update(dt, false, false);
        const damp = 1 - Math.exp(-9 * dt);
        this.currentYaw = THREE.MathUtils.lerp(this.currentYaw, this.targetYaw, damp);
        this.currentDistance = THREE.MathUtils.lerp(this.currentDistance, this.targetDistance, damp);
        this.smoothCamTarget.lerp(this.position, 1 - Math.exp(-8 * dt));
        this.applyCameraImmediate();
        return;
      }
    }

    if (this.isMoving) {
      const len = Math.hypot(inputX, inputZ);
      inputX /= len;
      inputZ /= len;

      // Rotate input vector by camera yaw so W always moves into the screen
      const cos = Math.cos(this.currentYaw);
      const sin = Math.sin(this.currentYaw);
      const moveX = inputX * cos + inputZ * sin;
      const moveZ = -inputX * sin + inputZ * cos;

      const curGrid = this.terrain.worldToGrid(this.position.x, this.position.z);
      const activeSpeed = this.moveSpeed * (this.isSprinting ? this.sprintMultiplier : 1.0);
      const nextX = this.position.x + moveX * activeSpeed * dt;
      const nextZ = this.position.z + moveZ * activeSpeed * dt;

      if (this.canOccupy(nextX, this.position.z, curGrid.gx, curGrid.gz)) {
        this.position.x = nextX;
      }
      const afterXGrid = this.terrain.worldToGrid(this.position.x, this.position.z);
      if (this.canOccupy(this.position.x, nextZ, afterXGrid.gx, afterXGrid.gz)) {
        this.position.z = nextZ;
      }

      // Smooth shortest-angle rotation toward movement direction
      const desiredAngle = Math.atan2(moveX, moveZ);
      let diff = desiredAngle - this.facingAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facingAngle += diff * Math.min(1, dt * 14);
    }

    const groundY = this.customWalkableCheck ? this.sceneGroundY?.(this.position.x,this.position.z) ?? 0 : this.terrain.getHeightAtWorld(this.position.x, this.position.z);
    this.position.y = THREE.MathUtils.lerp(this.position.y, groundY, Math.min(1, dt * 18));

    this.model.group.position.copy(this.position);
    this.model.group.rotation.y = this.facingAngle;
    this.model.update(dt, this.isMoving, this.isSprinting);

    // Smooth camera orbit, zoom & follow
    const damp = 1 - Math.exp(-9 * dt);
    this.currentYaw = THREE.MathUtils.lerp(this.currentYaw, this.targetYaw, damp);
    this.currentDistance = THREE.MathUtils.lerp(this.currentDistance, this.targetDistance, damp);
    this.smoothCamTarget.lerp(this.position, 1 - Math.exp(-8 * dt));
    this.applyCameraImmediate();
  }
}
