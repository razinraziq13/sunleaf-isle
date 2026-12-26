import * as THREE from 'three';
import type { GridCoord, NpcId, TimeOfDay } from '../types';
import type { TerrainGrid } from '../world/TerrainGrid';
import type { PropsManager } from '../world/Props';
import type { FarmingSystem } from '../systems/FarmingSystem';
import { NpcModel } from './NpcModel';

type NpcAiState = 'idle' | 'walk' | 'talk';

interface NpcEntity {
  id: NpcId;
  model: NpcModel;
  homeTile: GridCoord;
  pos: THREE.Vector3;
  facing: number;
  state: NpcAiState;
  stateTimer: number;
  walkTarget: THREE.Vector3 | null;
  stationary: boolean;
  allowedTypes: string[];
  wanderRadius: number;
  bubbleEl: HTMLElement;
  emoteTimer: number;
  activeEmote: string | null;
  activeEmoteTimer: number;
}

export class NpcManager {
  public readonly group = new THREE.Group();
  private readonly npcs: NpcEntity[] = [];
  private readonly terrain: TerrainGrid;
  private readonly props: PropsManager;
  private readonly farming: FarmingSystem;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly projVec = new THREE.Vector3();
  private talkingId: NpcId | null = null;

  constructor(
    terrain: TerrainGrid,
    props: PropsManager,
    farming: FarmingSystem,
    camera: THREE.PerspectiveCamera,
    floatingLayer: HTMLElement,
    npcHomes: Record<NpcId, GridCoord>,
  ) {
    this.terrain = terrain;
    this.props = props;
    this.farming = farming;
    this.camera = camera;
    this.group.name = 'NPCs';

    // Milo — wanders near the farm/plaza (including bridges)
    this.spawnNpc('milo', npcHomes.milo, false, ['grass', 'dirt', 'bridge'], 5, floatingLayer);

    // Pip — stands behind the Village Shop Stall counter facing south (+Z)
    const pip = this.spawnNpc('pip', npcHomes.pip, true, ['dirt'], 0, floatingLayer);
    pip.pos.set(props.shopCenterWorld.x, props.shopCenterWorld.y, props.shopCenterWorld.z - 0.14);
    pip.facing = 0;
    pip.model.group.position.copy(pip.pos);
    pip.model.group.rotation.y = 0;

    // Luna — wanders near the sandy shoreline
    this.spawnNpc('luna', npcHomes.luna, false, ['sand'], 3, floatingLayer);
  }

  private spawnNpc(
    id: NpcId,
    homeTile: GridCoord,
    stationary: boolean,
    allowedTypes: string[],
    wanderRadius: number,
    floatingLayer: HTMLElement,
  ): NpcEntity {
    const model = new NpcModel(id);
    const { wx, wz } = this.terrain.gridToWorld(homeTile.gx, homeTile.gz);
    const wy = this.terrain.getHeightAtWorld(wx, wz);
    const pos = new THREE.Vector3(wx, wy, wz);
    model.group.position.copy(pos);
    this.group.add(model.group);

    const bubbleEl = document.createElement('div');
    bubbleEl.className = 'npc-bubble';
    bubbleEl.dataset.npc = id;
    bubbleEl.textContent = id === 'pip' ? '🛒' : '💬';
    floatingLayer.appendChild(bubbleEl);

    const entity: NpcEntity = {
      id,
      model,
      homeTile,
      pos,
      facing: 0,
      state: 'idle',
      stateTimer: 2.0 + Math.random() * 2.0,
      walkTarget: null,
      stationary,
      allowedTypes,
      wanderRadius,
      bubbleEl,
      emoteTimer: 4 + Math.random() * 6,
      activeEmote: null,
      activeEmoteTimer: 0,
    };
    this.npcs.push(entity);
    return entity;
  }

  public getNpcWorldPos(id: NpcId): THREE.Vector3 | null {
    const npc = this.npcs.find((n) => n.id === id);
    return npc ? npc.pos.clone() : null;
  }

  public getAllNpcStates(): { id: NpcId; pos: { x: number; z: number }; state: NpcAiState }[] {
    return this.npcs.map((n) => ({
      id: n.id,
      pos: { x: Number(n.pos.x.toFixed(2)), z: Number(n.pos.z.toFixed(2)) },
      state: n.state,
    }));
  }

  public hideAllBubbles(): void {
    for (const n of this.npcs) {
      n.bubbleEl.classList.remove('visible');
    }
  }

  public getNearestInteractableNpc(playerPos: THREE.Vector3): NpcId | null {
    let bestId: NpcId | null = null;
    let bestDist = Infinity;
    for (const n of this.npcs) {
      const range = n.id === 'pip' ? 3.2 : 2.7;
      const d = Math.hypot(playerPos.x - n.pos.x, playerPos.z - n.pos.z);
      if (d <= range && d < bestDist) {
        bestDist = d;
        bestId = n.id;
      }
    }
    return bestId;
  }

  public startTalking(id: NpcId, playerPos: THREE.Vector3): void {
    this.talkingId = id;
    for (const n of this.npcs) {
      if (n.id === id) {
        n.state = 'talk';
        n.walkTarget = null;
        n.facing = Math.atan2(playerPos.x - n.pos.x, playerPos.z - n.pos.z);
      }
    }
  }

  public stopTalking(): void {
    if (!this.talkingId) return;
    const npc = this.npcs.find((n) => n.id === this.talkingId);
    if (npc) {
      npc.state = 'idle';
      npc.stateTimer = 2.0 + Math.random() * 2.0;
      if (npc.id === 'pip') npc.facing = 0;
    }
    this.talkingId = null;
  }

  public raycastNpc(raycaster: THREE.Raycaster): NpcId | null {
    const hits = raycaster.intersectObjects(this.group.children, true);
    for (const hit of hits) {
      const id = hit.object.userData.npcId as NpcId | undefined;
      if (id) return id;
    }
    return null;
  }

  private pickWalkTarget(npc: NpcEntity): THREE.Vector3 | null {
    const curGrid = this.terrain.worldToGrid(npc.pos.x, npc.pos.z);
    for (let attempt = 0; attempt < 16; attempt++) {
      const dx = Math.floor(Math.random() * (npc.wanderRadius * 2 + 1)) - npc.wanderRadius;
      const dz = Math.floor(Math.random() * (npc.wanderRadius * 2 + 1)) - npc.wanderRadius;
      const gx = npc.homeTile.gx + dx;
      const gz = npc.homeTile.gz + dz;
      const cell = this.terrain.getCell(gx, gz);
      if (!cell || cell.blocked || !npc.allowedTypes.includes(cell.type)) continue;
      if (cell.elevation !== this.terrain.getCell(curGrid.gx, curGrid.gz)?.elevation) continue;
      if (this.farming.hasCrop(gx, gz)) continue;
      if (this.props.isTentTile(gx, gz) || this.props.isShopTile(gx, gz) || this.props.isBinTile(gx, gz)) continue;
      const { wx, wz } = this.terrain.gridToWorld(gx, gz);
      if (Math.hypot(wx - npc.pos.x, wz - npc.pos.z) < 0.8) continue;
      return new THREE.Vector3(wx, this.terrain.getHeightAtWorld(wx, wz), wz);
    }
    return null;
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    questReady: Record<NpcId, boolean>,
    hideBubbles: boolean,
    timeOfDay: TimeOfDay = 'morning',
    campfirePos?: THREE.Vector3,
  ): void {
    for (const n of this.npcs) {
      // Unstuck safety check if terrain changed beneath a wandering NPC
      if (!n.stationary) {
        const ng = this.terrain.worldToGrid(n.pos.x, n.pos.z);
        const nc = this.terrain.getCell(ng.gx, ng.gz);
        if (!nc || nc.type === 'water' || nc.blocked) {
          const safe = this.terrain.findNearestWalkableTile(n.homeTile.gx, n.homeTile.gz);
          const sw = this.terrain.gridToWorld(safe.gx, safe.gz);
          n.pos.set(sw.wx, this.terrain.getHeightAtWorld(sw.wx, sw.wz), sw.wz);
          n.state = 'idle';
          n.walkTarget = null;
        }
      }
      let isMoving = false;

      if (n.state === 'talk') {
        const targetAngle = Math.atan2(playerPos.x - n.pos.x, playerPos.z - n.pos.z);
        n.facing = this.lerpAngle(n.facing, targetAngle, Math.min(1, dt * 10));
      } else if (!n.stationary && timeOfDay === 'twilight' && campfirePos) {
        // NPC twilight schedule: Milo & Luna gather around the warm Plaza Campfire!
        const offsetX = n.id === 'milo' ? -1.4 : 1.4;
        const offsetZ = 1.65;
        const tx = campfirePos.x + offsetX;
        const tz = campfirePos.z + offsetZ;
        const dist = Math.hypot(tx - n.pos.x, tz - n.pos.z);
        if (dist > 0.3) {
          const spd = 2.2 * dt;
          const nx = n.pos.x + ((tx - n.pos.x) / dist) * Math.min(spd, dist);
          const nz = n.pos.z + ((tz - n.pos.z) / dist) * Math.min(spd, dist);
          const fg = this.terrain.worldToGrid(n.pos.x, n.pos.z);
          const tg = this.terrain.worldToGrid(nx, nz);
          if (this.terrain.canStep(fg.gx, fg.gz, tg.gx, tg.gz)) {
            n.pos.x = nx;
            n.pos.z = nz;
            n.pos.y = this.terrain.getHeightAtWorld(nx, nz);
            n.facing = this.lerpAngle(n.facing, Math.atan2(tx - n.pos.x, tz - n.pos.z), Math.min(1, dt * 8));
            isMoving = true;
          }
        } else {
          n.facing = this.lerpAngle(n.facing, Math.atan2(campfirePos.x - n.pos.x, campfirePos.z - n.pos.z), Math.min(1, dt * 6));
        }
      } else if (!n.stationary) {
        if (n.state === 'idle') {
          n.stateTimer -= dt;
          if (n.stateTimer <= 0) {
            const next = this.pickWalkTarget(n);
            if (next) {
              n.walkTarget = next;
              n.state = 'walk';
            } else {
              n.stateTimer = 2.0 + Math.random() * 1.5;
            }
          }
        } else if (n.state === 'walk' && n.walkTarget) {
          const dx = n.walkTarget.x - n.pos.x;
          const dz = n.walkTarget.z - n.pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.14) {
            n.state = 'idle';
            n.walkTarget = null;
            n.stateTimer = 2.2 + Math.random() * 2.0;
          } else {
            const step = 1.65 * dt;
            const nx = n.pos.x + (dx / dist) * Math.min(step, dist);
            const nz = n.pos.z + (dz / dist) * Math.min(step, dist);
            const fromG = this.terrain.worldToGrid(n.pos.x, n.pos.z);
            const toG = this.terrain.worldToGrid(nx, nz);
            if (this.terrain.canStep(fromG.gx, fromG.gz, toG.gx, toG.gz)) {
              n.pos.x = nx;
              n.pos.z = nz;
              n.pos.y = this.terrain.getHeightAtWorld(nx, nz);
              const desired = Math.atan2(dx, dz);
              n.facing = this.lerpAngle(n.facing, desired, Math.min(1, dt * 8));
              isMoving = true;
            } else {
              // Cancel walk if tile became blocked (e.g. player placed a fence)
              n.state = 'idle';
              n.walkTarget = null;
              n.stateTimer = 2.0;
            }
          }
        }
      } else {
        // Stationary Pip gently faces player when nearby
        const dist = Math.hypot(playerPos.x - n.pos.x, playerPos.z - n.pos.z);
        const targetAngle = dist < 3.4 ? Math.atan2(playerPos.x - n.pos.x, playerPos.z - n.pos.z) : 0;
        n.facing = this.lerpAngle(n.facing, targetAngle, Math.min(1, dt * 6));
      }

      n.model.group.position.copy(n.pos);
      n.model.group.rotation.y = n.facing;

      // Expressive waving when player walks nearby & occasional sitting near placed Park Bench
      const range = n.id === 'pip' ? 3.2 : 2.7;
      const distToPlayer = Math.hypot(playerPos.x - n.pos.x, playerPos.z - n.pos.z);
      n.model.setWaving(!isMoving && n.state !== 'talk' && distToPlayer > 1.2 && distToPlayer < 4.4);

      let nearBench = false;
      if (!isMoving && !n.stationary && n.state === 'idle') {
        const benches = this.props.getPlacedBenchTiles();
        const ng = this.terrain.worldToGrid(n.pos.x, n.pos.z);
        for (const b of benches) {
          if (Math.abs(b.gx - ng.gx) <= 1 && Math.abs(b.gz - ng.gz) <= 1) {
            nearBench = true;
            break;
          }
        }
      }
      n.model.setSitting(nearBench);
      n.model.update(dt, isMoving);

      // Periodic ambient emote bubbles (♪, ☀️, ♥, ...)
      if (n.activeEmoteTimer > 0) {
        n.activeEmoteTimer -= dt;
        if (n.activeEmoteTimer <= 0) n.activeEmote = null;
      } else if (!hideBubbles && distToPlayer > range) {
        n.emoteTimer -= dt;
        if (n.emoteTimer <= 0) {
          const emotes = ['♪', '☀️', '♥', '...'];
          n.activeEmote = emotes[Math.floor(Math.random() * emotes.length)];
          n.activeEmoteTimer = 2.6;
          n.emoteTimer = 4.5 + Math.random() * 4.0;
        }
      }

      // Floating speech bubble (interaction prompt takes priority over ambient emote)
      const showInteract = !hideBubbles && distToPlayer <= range;
      const showEmote = !hideBubbles && !showInteract && !!n.activeEmote;
      if (showInteract || showEmote) {
        this.projVec.set(n.pos.x, n.pos.y + 1.72, n.pos.z);
        this.projVec.project(this.camera);
        const sx = (this.projVec.x * 0.5 + 0.5) * window.innerWidth;
        const sy = (-this.projVec.y * 0.5 + 0.5) * window.innerHeight;
        n.bubbleEl.style.left = `${Math.round(sx)}px`;
        n.bubbleEl.style.top = `${Math.round(sy)}px`;
        if (showInteract) {
          if (questReady[n.id]) {
            n.bubbleEl.textContent = '❗';
            n.bubbleEl.classList.add('quest-ready');
          } else {
            n.bubbleEl.textContent = n.id === 'pip' ? '🛒' : '💬';
            n.bubbleEl.classList.remove('quest-ready');
          }
        } else {
          n.bubbleEl.textContent = n.activeEmote!;
          n.bubbleEl.classList.remove('quest-ready');
        }
        n.bubbleEl.classList.add('visible');
      } else {
        n.bubbleEl.classList.remove('visible');
      }
    }
  }

  private lerpAngle(a: number, b: number, t: number): number {
    let diff = b - a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }
}
