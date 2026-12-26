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

interface ExtraTownsfolk {
  id: string;
  label: string;
  model: NpcModel;
  homeTile: GridCoord;
  pos: THREE.Vector3;
  facing: number;
  state: 'idle' | 'walk';
  stateTimer: number;
  walkTarget: THREE.Vector3 | null;
  wanderRadius: number;
  stationary: boolean;
  bubbleEl: HTMLElement;
  emotes: string[];
  emoteTimer: number;
  activeEmote: string | null;
  activeEmoteTimer: number;
  waveTimer: number;
}

export class NpcManager {
  public readonly group = new THREE.Group();
  private readonly npcs: NpcEntity[] = [];
  private readonly townsfolk: ExtraTownsfolk[] = [];
  private readonly terrain: TerrainGrid;
  private readonly props: PropsManager;
  private readonly farming: FarmingSystem;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly projVec = new THREE.Vector3();
  private talkingId: NpcId | null = null;
  private waveTimers: Record<NpcId, number> = { milo: 0, pip: 0, luna: 0, hana: 0, idris: 0, flora: 0 };

  public triggerWaveBack(playerPos: THREE.Vector3): void {
    for (const n of this.npcs) {
      if (Math.hypot(playerPos.x - n.pos.x, playerPos.z - n.pos.z) <= 8.5) {
        this.waveTimers[n.id] = 1.6;
        n.activeEmote = '♥';
        n.activeEmoteTimer = 1.8;
      }
    }
    for (const tf of this.townsfolk) {
      if (Math.hypot(playerPos.x - tf.pos.x, playerPos.z - tf.pos.z) <= 8.5) {
        tf.waveTimer = 1.6;
        tf.activeEmote = tf.emotes[0];
        tf.activeEmoteTimer = 1.8;
      }
    }
  }

  public spawnExtraTownsfolk(
    floatingLayer: HTMLElement,
    defs: Array<{
      id: string;
      label: string;
      homeTile: GridCoord;
      wanderRadius: number;
      stationary?: boolean;
      emotes: string[];
      palette: {
        skin: number; hair: number; shirt: number; outfit: number; shoe: number; hatMain: number; hatAccent: number;
      };
    }>,
  ): void {
    for (const d of defs) {
      const model = new NpcModel(d.id, d.palette);
      const safe = this.terrain.findNearestWalkableTile(d.homeTile.gx, d.homeTile.gz);
      const w = this.terrain.gridToWorld(safe.gx, safe.gz);
      const pos = new THREE.Vector3(w.wx, this.terrain.getHeightAtWorld(w.wx, w.wz), w.wz);
      model.group.position.copy(pos);
      this.group.add(model.group);
      const bubbleEl = document.createElement('div');
      bubbleEl.className = 'npc-bubble';
      floatingLayer.appendChild(bubbleEl);
      this.townsfolk.push({
        id: d.id,
        label: d.label,
        model,
        homeTile: safe,
        pos,
        facing: 0,
        state: 'idle',
        stateTimer: 1.5 + Math.random() * 2.5,
        walkTarget: null,
        wanderRadius: d.wanderRadius,
        stationary: d.stationary ?? false,
        bubbleEl,
        emotes: d.emotes,
        emoteTimer: 3 + Math.random() * 5,
        activeEmote: null,
        activeEmoteTimer: 0,
        waveTimer: 0,
      });
    }
  }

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

    // Promote Ms. Hana (School), Mr. Idris (Library), and Flora (Flower Stall) to full villagers!
    const hana = this.spawnNpc('hana', npcHomes.hana, false, ['dirt'], 3, floatingLayer);
    hana.model.group.position.copy(hana.pos);
    const idris = this.spawnNpc('idris', npcHomes.idris, false, ['dirt'], 2, floatingLayer);
    idris.model.group.position.copy(idris.pos);
    const flora = this.spawnNpc('flora', npcHomes.flora, true, ['dirt'], 0, floatingLayer);
    flora.model.group.position.copy(flora.pos);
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
    for (const tf of this.townsfolk) {
      tf.bubbleEl.classList.remove('visible');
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
      } else if (!n.stationary && (timeOfDay === 'twilight' || timeOfDay === 'afternoon') && campfirePos) {
        // Time-of-day routines: afternoon gathering near plaza center, twilight around campfire!
        const routineIdx = ['milo', 'luna', 'hana', 'idris'].indexOf(n.id);
        const targetOffsetX = timeOfDay === 'twilight' ? (routineIdx - 1.5) * 1.15 : (routineIdx - 1.5) * 2.1;
        const targetOffsetZ = timeOfDay === 'twilight' ? 1.65 : -4.8;
        const tx = campfirePos.x + targetOffsetX;
        const tz = campfirePos.z + targetOffsetZ;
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

      // Expressive waving when player walks nearby (or waves back!) & occasional sitting near placed Park Bench
      const range = n.id === 'pip' ? 3.2 : 2.7;
      const distToPlayer = Math.hypot(playerPos.x - n.pos.x, playerPos.z - n.pos.z);
      if (this.waveTimers[n.id] > 0) this.waveTimers[n.id] -= dt;
      n.model.setWaving(
        this.waveTimers[n.id] > 0 || (!isMoving && n.state !== 'talk' && distToPlayer > 1.2 && distToPlayer < 4.4),
      );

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

    // Update bustling Sunlit Town residents (Ms. Hana, Mr. Idris, Flora, Tobi, Mei)
    const benches = this.props.getTownBenchTiles();
    for (const tf of this.townsfolk) {
      let moving = false;
      if (tf.waveTimer > 0) tf.waveTimer -= dt;
      const distP = Math.hypot(playerPos.x - tf.pos.x, playerPos.z - tf.pos.z);

      if (!tf.stationary) {
        if (tf.state === 'idle') {
          tf.stateTimer -= dt;
          if (tf.stateTimer <= 0) {
            let found: THREE.Vector3 | null = null;
            for (let attempt = 0; attempt < 10; attempt++) {
              const gx = tf.homeTile.gx + Math.floor(Math.random() * (tf.wanderRadius * 2 + 1)) - tf.wanderRadius;
              const gz = tf.homeTile.gz + Math.floor(Math.random() * (tf.wanderRadius * 2 + 1)) - tf.wanderRadius;
              const cell = this.terrain.getCell(gx, gz);
              if (!cell || cell.blocked || cell.type !== 'dirt') continue;
              const w = this.terrain.gridToWorld(gx, gz);
              if (Math.hypot(w.wx - tf.pos.x, w.wz - tf.pos.z) < 0.8) continue;
              found = new THREE.Vector3(w.wx, this.terrain.getHeightAtWorld(w.wx, w.wz), w.wz);
              break;
            }
            if (found) {
              tf.walkTarget = found;
              tf.state = 'walk';
            } else {
              tf.stateTimer = 2.0 + Math.random() * 1.5;
            }
          }
        } else if (tf.state === 'walk' && tf.walkTarget) {
          const dx = tf.walkTarget.x - tf.pos.x;
          const dz = tf.walkTarget.z - tf.pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.16) {
            tf.state = 'idle';
            tf.walkTarget = null;
            tf.stateTimer = 2.4 + Math.random() * 2.5;
          } else {
            const step = 1.45 * dt;
            const nx = tf.pos.x + (dx / dist) * Math.min(step, dist);
            const nz = tf.pos.z + (dz / dist) * Math.min(step, dist);
            const fg = this.terrain.worldToGrid(tf.pos.x, tf.pos.z);
            const tg = this.terrain.worldToGrid(nx, nz);
            if (this.terrain.canStep(fg.gx, fg.gz, tg.gx, tg.gz)) {
              tf.pos.x = nx;
              tf.pos.z = nz;
              tf.pos.y = this.terrain.getHeightAtWorld(nx, nz);
              tf.facing = this.lerpAngle(tf.facing, Math.atan2(dx, dz), Math.min(1, dt * 8));
              moving = true;
            } else {
              tf.state = 'idle';
              tf.walkTarget = null;
              tf.stateTimer = 1.8;
            }
          }
        }
      } else if (distP < 3.6) {
        tf.facing = this.lerpAngle(tf.facing, Math.atan2(playerPos.x - tf.pos.x, playerPos.z - tf.pos.z), Math.min(1, dt * 6));
      }

      const ng = this.terrain.worldToGrid(tf.pos.x, tf.pos.z);
      const nearBench = !moving && !tf.stationary && benches.some((b) => Math.abs(b.gx - ng.gx) <= 1 && Math.abs(b.gz - ng.gz) <= 1);
      tf.model.group.position.copy(tf.pos);
      tf.model.group.rotation.y = tf.facing;
      tf.model.setWaving(tf.waveTimer > 0 || (!moving && distP > 1.2 && distP < 3.6));
      tf.model.setSitting(nearBench);
      tf.model.update(dt, moving);

      if (tf.activeEmoteTimer > 0) {
        tf.activeEmoteTimer -= dt;
        if (tf.activeEmoteTimer <= 0) tf.activeEmote = null;
      } else if (!hideBubbles) {
        tf.emoteTimer -= dt;
        if (tf.emoteTimer <= 0) {
          tf.activeEmote = tf.emotes[Math.floor(Math.random() * tf.emotes.length)];
          tf.activeEmoteTimer = 2.4;
          tf.emoteTimer = 5.0 + Math.random() * 5.0;
        }
      }

      if (!hideBubbles && tf.activeEmote && distP < 18) {
        this.projVec.set(tf.pos.x, tf.pos.y + 1.72, tf.pos.z);
        this.projVec.project(this.camera);
        tf.bubbleEl.style.left = `${Math.round((this.projVec.x * 0.5 + 0.5) * window.innerWidth)}px`;
        tf.bubbleEl.style.top = `${Math.round((-this.projVec.y * 0.5 + 0.5) * window.innerHeight)}px`;
        tf.bubbleEl.textContent = tf.activeEmote;
        tf.bubbleEl.classList.add('visible');
      } else {
        tf.bubbleEl.classList.remove('visible');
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
