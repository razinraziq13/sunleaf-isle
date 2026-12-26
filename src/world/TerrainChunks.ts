import * as THREE from 'three';
import {
  CHUNK_SIZE,
  ELEVATION_STEP,
  TILE_SIZE,
  type GridCoord,
  type RampDir,
  type TileCell,
  type TileType,
} from '../types';
import type { SeasonPalette } from '../systems/SeasonSystem';

import { texture } from './ProceduralTextures';
import { lagoon } from './Lagoon';
import type { ZoneRect } from './IslandGenerator';

interface TuftEntry {
  wx: number;
  wy: number;
  wz: number;
  scale: number;
  phase: number;
}

interface ChunkData {
  cx: number;
  cz: number;
  centerX: number;
  centerZ: number;
  group: THREE.Group;
  grassMesh: THREE.InstancedMesh;
  sandMesh: THREE.InstancedMesh;
  dirtMesh: THREE.InstancedMesh;
  plazaMesh: THREE.InstancedMesh;
  bridgeMesh: THREE.InstancedMesh;
  bridgeRailMesh: THREE.InstancedMesh;
  tilledMesh: THREE.InstancedMesh;
  wateredMesh: THREE.InstancedMesh;
  furrowTilledMesh: THREE.InstancedMesh;
  furrowWateredMesh: THREE.InstancedMesh;
  cliffMesh: THREE.InstancedMesh;
  rampMesh: THREE.InstancedMesh;
  tuftMesh: THREE.InstancedMesh;
  miniFlowerMesh: THREE.InstancedMesh;
  pebbleMesh: THREE.InstancedMesh;
  shellMesh: THREE.InstancedMesh;
  tuftEntries: TuftEntry[];
}

function hash2(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export class TerrainChunks {
  public readonly group = new THREE.Group();
  public readonly cells: TileCell[][];
  public readonly size: number;

  // Compact flat typed-array tile backing store (~1.08 MB RAM even on 600x600!)
  private readonly typeBuf: Uint8Array;
  private readonly elevBuf: Uint8Array;
  private readonly zoneBuf: Uint8Array;
  private static readonly TYPE_IDS: TileType[] = ['water', 'sand', 'grass', 'dirt', 'tilled', 'watered', 'ramp', 'bridge'];

  private readonly chunksPerSide: number;
  private readonly activeChunks = new Map<string, ChunkData>();
  private lastStreamCx = -999;
  private lastStreamCz = -999;
  private chunkRadius = 3;
  private seasonWinter = false;

  // Shared geometries & materials across all 64 chunks for low memory & fast rendering
  private readonly water: ReturnType<typeof lagoon>;
  private readonly capGeo: THREE.BufferGeometry;
  private readonly bridgeGeo: THREE.BufferGeometry;
  private readonly railGeo: THREE.BufferGeometry;
  private readonly soilGeo: THREE.BufferGeometry;
  private readonly furrowGeo: THREE.BufferGeometry;
  private readonly cliffGeo: THREE.BufferGeometry;
  private readonly rampGeo: THREE.BufferGeometry;
  private readonly tuftGeo: THREE.BufferGeometry;
  private readonly miniFlowerGeo: THREE.BufferGeometry;
  private readonly pebbleGeo: THREE.BufferGeometry;
  private readonly shellGeo: THREE.BufferGeometry;

  private readonly grassMat: THREE.MeshStandardMaterial;
  private readonly sandMat: THREE.MeshStandardMaterial;
  private readonly plazaMat = new THREE.MeshStandardMaterial({ map: texture('cobbles'), color:0xd4bfaa, roughness: .93 });
  private readonly dirtMat: THREE.MeshStandardMaterial;
  private readonly bridgeMat: THREE.MeshStandardMaterial;
  private readonly railMat: THREE.MeshStandardMaterial;
  private readonly tilledMat: THREE.MeshStandardMaterial;
  private readonly wateredMat: THREE.MeshStandardMaterial;
  private readonly furrowTilledMat: THREE.MeshStandardMaterial;
  private readonly furrowWateredMat: THREE.MeshStandardMaterial;
  private readonly cliffMat: THREE.MeshStandardMaterial;
  private readonly rampMat: THREE.MeshStandardMaterial;
  private readonly tuftMat: THREE.MeshStandardMaterial;
  private readonly miniFlowerMat: THREE.MeshStandardMaterial;
  private readonly pebbleMat: THREE.MeshStandardMaterial;
  private readonly shellMat: THREE.MeshStandardMaterial;
  private readonly seabedMat: THREE.MeshStandardMaterial;

  private readonly grassColorA = new THREE.Color(0x7dc76d);
  private readonly grassColorB = new THREE.Color(0x7dbb6b);
  private readonly grassColorHigh = new THREE.Color(0x91cf7f);
  private readonly sandColorA = new THREE.Color(0xf2dca6);
  private readonly sandColorB = new THREE.Color(0xecd297);
  private readonly dirtColor = new THREE.Color(0xc99c6b);
  private readonly cliffColorA = new THREE.Color(0xa67c52);
  private readonly cliffColorB = new THREE.Color(0x8f6742);
  private readonly tmpColor = new THREE.Color();
  private readonly dummy = new THREE.Object3D();
  private readonly waterBaseY = -0.18;
  private maxChunkDistSq = 96 * 96;
  private tuftDistSq = 38 * 38;
  private tuftScale = 1.0;

  public setQuality(chunkViewDist: number, particleScale: number): void {
    this.maxChunkDistSq = chunkViewDist * chunkViewDist;
    this.chunkRadius = chunkViewDist <= 56 ? 2 : 3;
    const tuftDist = Math.min(38, chunkViewDist * 0.72);
    this.tuftDistSq = tuftDist * tuftDist;
    this.tuftScale = Math.max(0.25, Math.min(1, particleScale));
    this.lastStreamCx = -999;
    this.lastStreamCz = -999;
    for (const chunk of this.activeChunks.values()) {
      const targetCount = Math.floor(chunk.tuftEntries.length * this.tuftScale);
      chunk.tuftMesh.count = targetCount;
      chunk.tuftMesh.visible = targetCount > 0 && !this.seasonWinter;
    }
  }

  constructor(cells: TileCell[][], private readonly town: ZoneRect) {
    this.cells = cells;
    this.size = cells.length;
    this.chunksPerSide = Math.ceil(this.size / CHUNK_SIZE);
    this.typeBuf = new Uint8Array(this.size * this.size);
    this.elevBuf = new Uint8Array(this.size * this.size);
    this.zoneBuf = new Uint8Array(this.size * this.size);
    for (let gz = 0; gz < this.size; gz++) {
      for (let gx = 0; gx < this.size; gx++) {
        const idx = gz * this.size + gx;
        const c = cells[gz][gx];
        this.typeBuf[idx] = Math.max(0, TerrainChunks.TYPE_IDS.indexOf(c.type));
        this.elevBuf[idx] = c.elevation;
        this.zoneBuf[idx] = gx >= town.x0 && gx <= town.x1 && gz >= town.z0 && gz <= town.z1 ? 1 : 0;
      }
    }
    this.group.name = 'TerrainChunks';
    this.water = lagoon(cells);
    this.group.add(this.water.surface);

    this.capGeo = new THREE.BoxGeometry(TILE_SIZE, 0.22, TILE_SIZE);
    this.bridgeGeo = new THREE.BoxGeometry(TILE_SIZE, 0.2, TILE_SIZE);
    this.railGeo = new THREE.BoxGeometry(0.11, 0.42, TILE_SIZE);
    this.soilGeo = new THREE.BoxGeometry(TILE_SIZE, 0.22, TILE_SIZE);
    this.furrowGeo = new THREE.BoxGeometry(TILE_SIZE - 0.16, 0.05, 0.16);
    this.cliffGeo = new THREE.BoxGeometry(TILE_SIZE, 1, TILE_SIZE);
    this.rampGeo = this.createRampGeometry();
    this.tuftGeo = this.createGrassTuftGeometry();
    this.miniFlowerGeo = new THREE.DodecahedronGeometry(0.055, 0);
    this.pebbleGeo = new THREE.CylinderGeometry(0.09, 0.11, 0.04, 6);
    this.shellGeo = new THREE.SphereGeometry(0.075, 7, 5);

    this.grassMat = new THREE.MeshStandardMaterial({ map: texture('grass'), roughness: 0.78, flatShading: true });
    this.sandMat = new THREE.MeshStandardMaterial({ map: texture('sand'), roughness: 0.94, flatShading: true });
    this.dirtMat = new THREE.MeshStandardMaterial({ map: texture('earth'), roughness: 0.95, flatShading: true });
    this.bridgeMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0xb8824d, roughness: 0.84, flatShading: true });
    this.railMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0x7d5131, roughness: 0.86, flatShading: true });
    this.tilledMat = new THREE.MeshStandardMaterial({ map: texture('soil'), color: 0x8a5a36, roughness: 0.95, flatShading: true });
    this.wateredMat = new THREE.MeshStandardMaterial({ map: texture('soil'), color: 0x4b2f1c, roughness: 0.85, flatShading: true });
    this.furrowTilledMat = new THREE.MeshStandardMaterial({ color: 0x6f4628, roughness: 0.95 });
    this.furrowWateredMat = new THREE.MeshStandardMaterial({ color: 0x351f11, roughness: 0.82 });
    this.cliffMat = new THREE.MeshStandardMaterial({ map: texture('earth'), roughness: 0.94, flatShading: true });
    this.rampMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0xc69663, roughness: 0.82, flatShading: true });
    this.tuftMat = new THREE.MeshStandardMaterial({ color: 0x74c25e, roughness: 0.85, flatShading: true });
    this.miniFlowerMat = new THREE.MeshStandardMaterial({ roughness: 0.72, flatShading: true });
    this.pebbleMat = new THREE.MeshStandardMaterial({ roughness: 0.92, flatShading: true });
    this.shellMat = new THREE.MeshStandardMaterial({ roughness: 0.6, flatShading: true });

    // Shallow seabed below the translucent water
    this.seabedMat = new THREE.MeshStandardMaterial({ color: 0x3b96b8, roughness: 0.9 });
    const seabed = new THREE.Mesh(
      new THREE.PlaneGeometry(this.size + 160, this.size + 160),
      this.seabedMat,
    );
    seabed.rotation.x = -Math.PI / 2;
    seabed.position.y = -0.34;
    this.group.add(seabed);

    const pilings = new THREE.InstancedMesh(new THREE.CylinderGeometry(.105,.125,1,8), this.railMat, Math.min(2400, this.size*4));
    pilings.count = 0;
    pilings.castShadow = true;
    for (const row of cells) for (const tile of row) {
      if (tile.type !== 'bridge') continue;
      const { wx, wz } = this.gridToWorld(tile.gx, tile.gz);
      for (const side of [-1, 1]) {
        if (this.getCell(tile.gx+side,tile.gz)?.type !== 'water') continue;
        if (pilings.count >= pilings.instanceMatrix.count) break;
        pilings.setMatrixAt(pilings.count++,new THREE.Matrix4().makeTranslation(wx+side*.42,.06,wz-.125));
      }
    }
    this.group.add(pilings);

    // Seed initial active chunk window around center; rest streams dynamically as player moves!
    const centerWorld = this.gridToWorld(Math.floor(this.size / 2), Math.floor(this.size / 2));
    this.streamChunksAround(new THREE.Vector3(centerWorld.wx, 0, centerWorld.wz));
  }

  private makeChunkInstanced(
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    maxCount: number,
    castShadow: boolean,
    receiveShadow: boolean,
    center: THREE.Vector3,
  ): THREE.InstancedMesh {
    const m = new THREE.InstancedMesh(geo, mat, maxCount);
    m.count = 0;
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    m.frustumCulled = true;
    // Explicit padded bounding sphere covering the 16x16 chunk so off-screen chunks cull cleanly
    m.boundingSphere = new THREE.Sphere(center.clone(), 11.65);
    return m;
  }

  private createChunk(cx: number, cz: number): ChunkData {
    const g = new THREE.Group();
    g.name = `Chunk_${cx}_${cz}`;
    const startGx = cx * CHUNK_SIZE;
    const startGz = cz * CHUNK_SIZE;
    const w0 = this.gridToWorld(startGx, startGz);
    const w1 = this.gridToWorld(startGx + CHUNK_SIZE - 1, startGz + CHUNK_SIZE - 1);
    const centerX = (w0.wx + w1.wx) / 2;
    const centerZ = (w0.wz + w1.wz) / 2;
    const center = new THREE.Vector3(centerX, 0.8, centerZ);
    const perChunk = CHUNK_SIZE * CHUNK_SIZE; // 256

    const chunk: ChunkData = {
      cx,
      cz,
      centerX,
      centerZ,
      group: g,
      grassMesh: this.makeChunkInstanced(this.capGeo, this.grassMat, perChunk, false, true, center),
      sandMesh: this.makeChunkInstanced(this.capGeo, this.sandMat, perChunk, false, true, center),
      plazaMesh: this.makeChunkInstanced(this.capGeo, this.plazaMat, perChunk, false, true, center),
      dirtMesh: this.makeChunkInstanced(this.capGeo, this.dirtMat, perChunk, false, true, center),
      bridgeMesh: this.makeChunkInstanced(this.bridgeGeo, this.bridgeMat, perChunk, true, true, center),
      bridgeRailMesh: this.makeChunkInstanced(this.railGeo, this.railMat, perChunk * 2, true, true, center),
      tilledMesh: this.makeChunkInstanced(this.soilGeo, this.tilledMat, perChunk, false, true, center),
      wateredMesh: this.makeChunkInstanced(this.soilGeo, this.wateredMat, perChunk, false, true, center),
      furrowTilledMesh: this.makeChunkInstanced(this.furrowGeo, this.furrowTilledMat, perChunk * 3, false, true, center),
      furrowWateredMesh: this.makeChunkInstanced(this.furrowGeo, this.furrowWateredMat, perChunk * 3, false, true, center),
      cliffMesh: this.makeChunkInstanced(this.cliffGeo, this.cliffMat, perChunk, true, true, center),
      rampMesh: this.makeChunkInstanced(this.rampGeo, this.rampMat, 64, true, true, center),
      tuftMesh: this.makeChunkInstanced(this.tuftGeo, this.tuftMat, 80, false, false, center),
      miniFlowerMesh: this.makeChunkInstanced(this.miniFlowerGeo, this.miniFlowerMat, 48, false, false, center),
      pebbleMesh: this.makeChunkInstanced(this.pebbleGeo, this.pebbleMat, 36, false, true, center),
      shellMesh: this.makeChunkInstanced(this.shellGeo, this.shellMat, 32, false, true, center),
      tuftEntries: [],
    };

    g.add(
      chunk.cliffMesh,
      chunk.grassMesh,
      chunk.sandMesh,
      chunk.dirtMesh,
      chunk.plazaMesh,
      chunk.bridgeMesh,
      chunk.bridgeRailMesh,
      chunk.tilledMesh,
      chunk.wateredMesh,
      chunk.furrowTilledMesh,
      chunk.furrowWateredMesh,
      chunk.rampMesh,
      chunk.tuftMesh,
      chunk.miniFlowerMesh,
      chunk.pebbleMesh,
      chunk.shellMesh,
    );

    return chunk;
  }

  private chunkKey(cx: number, cz: number): string {
    return `${cx},${cz}`;
  }

  private disposeChunk(chunk: ChunkData): void {
    this.group.remove(chunk.group);
    for (const child of chunk.group.children) {
      if (child instanceof THREE.InstancedMesh) {
        child.dispose();
      }
    }
  }

  private streamChunksAround(focusPos: THREE.Vector3): void {
    const fg = this.worldToGrid(focusPos.x, focusPos.z);
    const pcx = Math.floor(fg.gx / CHUNK_SIZE);
    const pcz = Math.floor(fg.gz / CHUNK_SIZE);
    if (pcx === this.lastStreamCx && pcz === this.lastStreamCz) return;
    this.lastStreamCx = pcx;
    this.lastStreamCz = pcz;

    const r = this.chunkRadius;
    const minCx = Math.max(0, pcx - r);
    const maxCx = Math.min(this.chunksPerSide - 1, pcx + r);
    const minCz = Math.max(0, pcz - r);
    const maxCz = Math.min(this.chunksPerSide - 1, pcz + r);

    for (let cz = minCz; cz <= maxCz; cz++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const key = this.chunkKey(cx, cz);
        if (!this.activeChunks.has(key)) {
          const ch = this.createChunk(cx, cz);
          this.activeChunks.set(key, ch);
          this.group.add(ch.group);
          this.rebuildChunk(ch);
          ch.tuftMesh.visible = !this.seasonWinter && ch.tuftEntries.length > 0;
        }
      }
    }

    const unloadR = r + 1;
    for (const [key, ch] of this.activeChunks.entries()) {
      if (Math.abs(ch.cx - pcx) > unloadR || Math.abs(ch.cz - pcz) > unloadR) {
        this.disposeChunk(ch);
        this.activeChunks.delete(key);
      }
    }
  }

  private getChunkAt(gx: number, gz: number): ChunkData | null {
    const cx = Math.floor(gx / CHUNK_SIZE);
    const cz = Math.floor(gz / CHUNK_SIZE);
    if (cx < 0 || cx >= this.chunksPerSide || cz < 0 || cz >= this.chunksPerSide) return null;
    return this.activeChunks.get(this.chunkKey(cx, cz)) ?? null;
  }

  private createGrassTuftGeometry(): THREE.BufferGeometry {
    const blades = [
      { ox: 0, oz: 0, h: 0.28, r: 0.055, leanX: 0.02, leanZ: 0.01 },
      { ox: -0.075, oz: 0.03, h: 0.22, r: 0.048, leanX: -0.09, leanZ: 0.03 },
      { ox: 0.07, oz: -0.03, h: 0.2, r: 0.046, leanX: 0.08, leanZ: -0.04 },
    ];
    const verts: number[] = [];
    for (const b of blades) {
      const p0 = [b.ox - b.r, 0, b.oz - b.r * 0.6];
      const p1 = [b.ox + b.r, 0, b.oz - b.r * 0.6];
      const p2 = [b.ox, 0, b.oz + b.r];
      const tip = [b.ox + b.leanX, b.h, b.oz + b.leanZ];
      verts.push(...p0, ...p1, ...tip, ...p1, ...p2, ...tip, ...p2, ...p0, ...tip);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    return geo;
  }

  private createRampGeometry(): THREE.BufferGeometry {
    const h = ELEVATION_STEP;
    const hw = 0.5;
    const hd = 0.5;
    const vertices = new Float32Array([
      -hw, 0, hd,   hw, 0, hd,   hw, h, -hd,
      -hw, 0, hd,   hw, h, -hd,  -hw, h, -hd,
      hw, 0, -hd,  -hw, 0, -hd,  -hw, h, -hd,
      hw, 0, -hd,  -hw, h, -hd,   hw, h, -hd,
      -hw, 0, -hd, -hw, 0, hd,   -hw, h, -hd,
      hw, 0, hd,    hw, 0, -hd,   hw, h, -hd,
      -hw, 0, -hd,  hw, 0, -hd,   hw, 0, hd,
      -hw, 0, -hd,  hw, 0, hd,   -hw, 0, hd,
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    geo.computeVertexNormals();
    return geo;
  }

  public gridToWorld(gx: number, gz: number): { wx: number; wz: number } {
    const half = (this.size - 1) / 2;
    return { wx: (gx - half) * TILE_SIZE, wz: (gz - half) * TILE_SIZE };
  }

  public worldToGrid(wx: number, wz: number): { gx: number; gz: number } {
    const half = (this.size - 1) / 2;
    return { gx: Math.round(wx / TILE_SIZE + half), gz: Math.round(wz / TILE_SIZE + half) };
  }

  public inBounds(gx: number, gz: number): boolean {
    return gx >= 0 && gx < this.size && gz >= 0 && gz < this.size;
  }

  public getCell(gx: number, gz: number): TileCell | null {
    if (!this.inBounds(gx, gz)) return null;
    return this.cells[gz][gx];
  }

  public getSurfaceY(gx: number, gz: number): number {
    const cell = this.getCell(gx, gz);
    if (!cell || cell.type === 'water') return this.waterBaseY;
    if (cell.type === 'ramp') return (cell.elevation + 0.5) * ELEVATION_STEP;
    return cell.elevation * ELEVATION_STEP;
  }

  public getHeightAtWorld(wx: number, wz: number): number {
    const { gx, gz } = this.worldToGrid(wx, wz);
    const cell = this.getCell(gx, gz);
    if (!cell || cell.type === 'water') return this.waterBaseY;
    if (cell.type !== 'ramp' || !cell.rampDir) return cell.elevation * ELEVATION_STEP;
    const { wx: cx, wz: cz } = this.gridToWorld(gx, gz);
    const lx = THREE.MathUtils.clamp(wx - cx + 0.5, 0, 1);
    const lz = THREE.MathUtils.clamp(wz - cz + 0.5, 0, 1);
    let t = 0.5;
    switch (cell.rampDir) {
      case 'N': t = 1 - lz; break;
      case 'S': t = lz; break;
      case 'E': t = lx; break;
      case 'W': t = 1 - lx; break;
    }
    return (cell.elevation + t) * ELEVATION_STEP;
  }

  public canStep(fromGx: number, fromGz: number, toGx: number, toGz: number): boolean {
    const to = this.getCell(toGx, toGz);
    if (!to || to.type === 'water' || to.blocked) return false;
    const from = this.getCell(fromGx, fromGz);
    if (!from) return false;
    if (fromGx === toGx && fromGz === toGz) return true;
    if (from.type === 'ramp') {
      return to.elevation === from.elevation || to.elevation === from.elevation + 1;
    }
    if (to.type === 'ramp') {
      return from.elevation === to.elevation || from.elevation === to.elevation + 1;
    }
    return from.elevation === to.elevation;
  }

  public findNearestWalkableTile(gx: number, gz: number): GridCoord {
    for (let r = 0; r < 14; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          const c = this.getCell(gx + dx, gz + dz);
          if (c && c.type !== 'water' && !c.blocked) return { gx: c.gx, gz: c.gz };
        }
      }
    }
    return { gx: 29, gz: 56 };
  }

  /** Rebuilds ONLY the single affected 16x16 chunk so tilling/watering stays instantaneous at 60 FPS! */
  public setTileType(gx: number, gz: number, type: TileType): void {
    const cell = this.getCell(gx, gz);
    if (!cell || cell.type === type) return;
    cell.type = type;
    this.typeBuf[gz * this.size + gx] = Math.max(0, TerrainChunks.TYPE_IDS.indexOf(type));
    const chunk = this.getChunkAt(gx, gz);
    if (chunk) this.rebuildChunk(chunk);
  }

  public getTilesOfType(type: TileType): { gx: number; gz: number }[] {
    const out: { gx: number; gz: number }[] = [];
    for (let gz = 0; gz < this.size; gz++) {
      for (let gx = 0; gx < this.size; gx++) {
        if (this.cells[gz][gx].type === type) out.push({ gx, gz });
      }
    }
    return out;
  }

  public applySeasonPalette(palette: SeasonPalette): void {
    this.seasonWinter = palette.id === 'winter';
    this.grassColorA.setHex(palette.grassA);
    this.grassColorB.setHex(palette.grassB);
    this.grassColorHigh.setHex(palette.grassHigh);
    this.sandColorA.setHex(palette.sandA);
    this.sandColorB.setHex(palette.sandB);
    this.dirtColor.setHex(palette.dirt);
    this.cliffColorA.setHex(palette.cliff);
    this.cliffColorB.setHex(palette.cliffDark);
    this.water.surface.material.color.setHex(palette.water);
    this.seabedMat.color.setHex(palette.seabed);
    this.tuftMat.color.setHex(palette.grassB).offsetHSL(0.01, 0.08, 0.04);
    for (const c of this.activeChunks.values()) {
      c.tuftMesh.visible = !this.seasonWinter;
      this.rebuildChunk(c);
    }
  }

  public waterAllTilledTiles(): number {
    const dirty = new Set<ChunkData>();
    let count = 0;
    for (let gz = 0; gz < this.size; gz++) {
      for (let gx = 0; gx < this.size; gx++) {
        if (this.cells[gz][gx].type === 'tilled') {
          this.cells[gz][gx].type = 'watered';
          this.typeBuf[gz * this.size + gx] = 5;
          const ch = this.getChunkAt(gx, gz);
          if (ch) dirty.add(ch);
          count++;
        }
      }
    }
    for (const ch of dirty) this.rebuildChunk(ch);
    return count;
  }

  public dryAllWateredTiles(): number {
    const dirty = new Set<ChunkData>();
    let count = 0;
    for (let gz = 0; gz < this.size; gz++) {
      for (let gx = 0; gx < this.size; gx++) {
        if (this.cells[gz][gx].type === 'watered') {
          this.cells[gz][gx].type = 'tilled';
          this.typeBuf[gz * this.size + gx] = 4;
          const ch = this.getChunkAt(gx, gz);
          if (ch) dirty.add(ch);
          count++;
        }
      }
    }
    for (const ch of dirty) this.rebuildChunk(ch);
    return count;
  }

  public rebuildAll(): void {
    for (const c of this.activeChunks.values()) this.rebuildChunk(c);
  }

  private hasExposedCliffSide(gx: number, gz: number, elev: number): boolean {
    const n = this.cells[gz - 1]?.[gx];
    const s = this.cells[gz + 1]?.[gx];
    const w = this.cells[gz]?.[gx - 1];
    const e = this.cells[gz]?.[gx + 1];
    return (
      !n || n.type === 'water' || n.type === 'ramp' || n.elevation < elev ||
      !s || s.type === 'water' || s.type === 'ramp' || s.elevation < elev ||
      !w || w.type === 'water' || w.type === 'ramp' || w.elevation < elev ||
      !e || e.type === 'water' || e.type === 'ramp' || e.elevation < elev
    );
  }

  private applyTileJitter(base: THREE.Color, gx: number, gz: number): THREE.Color {
    const n = hash2(gx * 4.3, gz * 5.9);
    const lShift = (n - 0.5) * 0.036;
    const hShift = (hash2(gx + 19, gz + 7) - 0.5) * 0.024;
    return this.tmpColor.copy(base).offsetHSL(hShift, 0, lShift);
  }

  private rebuildChunk(chunk: ChunkData): void {
    const startGx = chunk.cx * CHUNK_SIZE;
    const startGz = chunk.cz * CHUNK_SIZE;
    const endGx = Math.min(this.size, startGx + CHUNK_SIZE);
    const endGz = Math.min(this.size, startGz + CHUNK_SIZE);

    let iGrass = 0, iPlaza = 0, iSand = 0, iDirt = 0, iBridge = 0, iRail = 0;
    let iTilled = 0, iWatered = 0, iFurrowT = 0, iFurrowW = 0;
    let iCliff = 0, iRamp = 0;
    let iTuft = 0, iMini = 0, iPebble = 0, iShell = 0;
    chunk.tuftEntries.length = 0;

    const flowerPalette = [0xffe066, 0xff9eb5, 0xffffff, 0xc3b1f0, 0xffb380];
    const shellPalette = [0xfff3de, 0xffcab8, 0xe8dcf7];
    const pebblePalette = [0xbab3a6, 0xa8a092, 0xc9c2b5];
    const foamDirs: [number, number, number][] = [
      [0, -1, 0], [0, 1, 0], [-1, 0, Math.PI / 2], [1, 0, Math.PI / 2],
    ];

    for (let gz = startGz; gz < endGz; gz++) {
      for (let gx = startGx; gx < endGx; gx++) {
        const cell = this.cells[gz][gx];
        const { wx, wz } = this.gridToWorld(gx, gz);
        const topY = cell.elevation * ELEVATION_STEP;

        if (cell.type === 'water') continue;

        if (cell.type === 'bridge') {
          const deckY = cell.elevation === 0 ? topY + 0.06 : topY - 0.1;
          this.dummy.position.set(wx, deckY, wz);
          this.dummy.rotation.set(0, 0, 0);
          this.dummy.scale.set(1, 1, 1);
          this.dummy.updateMatrix();
          chunk.bridgeMesh.setMatrixAt(iBridge++, this.dummy.matrix);

          // Auto handrails on any outer bridge/pier edge adjacent to water
          for (const [dx, dz, rotY] of foamDirs) {
            const nb = this.cells[gz + dz]?.[gx + dx];
            if (nb?.type === 'water' && iRail < chunk.bridgeRailMesh.instanceMatrix.count) {
              this.dummy.position.set(wx + dx * 0.44, deckY + 0.28, wz + dz * 0.44);
              this.dummy.rotation.set(0, dx !== 0 ? 0 : Math.PI / 2, 0);
              this.dummy.scale.set(1, 1, 1);
              this.dummy.updateMatrix();
              chunk.bridgeRailMesh.setMatrixAt(iRail++, this.dummy.matrix);
              void rotY;
            }
          }
          continue;
        }

        if (cell.type === 'ramp' || this.hasExposedCliffSide(gx, gz, cell.elevation)) {
          const baseY = -0.45;
          const bodyTop = cell.type === 'ramp' ? topY : topY - 0.11;
          const bodyHeight = Math.max(0.2, bodyTop - baseY);
          this.dummy.position.set(wx, baseY + bodyHeight / 2, wz);
          this.dummy.rotation.set(0, 0, 0);
          this.dummy.scale.set(1, bodyHeight, 1);
          this.dummy.updateMatrix();
          chunk.cliffMesh.setMatrixAt(iCliff, this.dummy.matrix);
          chunk.cliffMesh.setColorAt(iCliff, this.applyTileJitter((gx + gz) % 2 === 0 ? this.cliffColorA : this.cliffColorB, gx, gz));
          iCliff++;
        }

        if (cell.type === 'ramp' && cell.rampDir) {
          const rotMap: Record<RampDir, number> = { N: 0, W: Math.PI / 2, S: Math.PI, E: -Math.PI / 2 };
          this.dummy.position.set(wx, topY, wz);
          this.dummy.rotation.set(0, rotMap[cell.rampDir], 0);
          this.dummy.scale.set(1, 1, 1);
          this.dummy.updateMatrix();
          if (iRamp < chunk.rampMesh.instanceMatrix.count) {
            chunk.rampMesh.setMatrixAt(iRamp++, this.dummy.matrix);
          }
          continue;
        }

        this.dummy.position.set(wx, topY - 0.11, wz);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(1, 1, 1);
        this.dummy.updateMatrix();

        if (cell.type === 'grass') {
          // Drooping rounded grass overhang lips along exposed cliff sides
          if (this.hasExposedCliffSide(gx, gz, cell.elevation)) {
            const lip = (x: number, z: number) => {
              const n = this.getCell(x,z);
              return !n || n.type === 'water' || n.elevation < cell.elevation ? 0.125 : 0;
            };
            const l=lip(gx-1,gz), r=lip(gx+1,gz), n=lip(gx,gz-1), b=lip(gx,gz+1);
            this.dummy.scale.set(1+l+r, 1.08, 1+n+b);
            this.dummy.position.set(wx+(r-l)/2, topY-0.115, wz+(b-n)/2);
            this.dummy.updateMatrix();
          }
          chunk.grassMesh.setMatrixAt(iGrass, this.dummy.matrix);
          // Smooth organic world-space meadow patch variation (no harsh checkerboard!)
          const wave = (Math.sin(gx * 0.21 + gz * 0.17) + Math.cos(gx * 0.13 - gz * 0.25)) * 0.25 + 0.5;
          this.tmpColor.copy(this.grassColorB).lerp(cell.elevation >= 2 ? this.grassColorHigh : this.grassColorA, Math.max(0, Math.min(1, wave)));
          chunk.grassMesh.setColorAt(iGrass, this.applyTileJitter(this.tmpColor, gx, gz));
          iGrass++;
        } else if (cell.type === 'sand') {
          chunk.sandMesh.setMatrixAt(iSand, this.dummy.matrix);
          chunk.sandMesh.setColorAt(iSand, this.applyTileJitter((gx + gz) % 2 === 0 ? this.sandColorA : this.sandColorB, gx, gz));
          iSand++;
        } else if (
          cell.type === 'dirt' &&
          gx >= this.town.x0 &&
          gx <= this.town.x1 &&
          gz >= this.town.z0 &&
          gz <= this.town.z1
        ) {
          const isEdge =
            this.getCell(gx - 1, gz)?.type === 'grass' ||
            this.getCell(gx + 1, gz)?.type === 'grass' ||
            this.getCell(gx, gz - 1)?.type === 'grass' ||
            this.getCell(gx, gz + 1)?.type === 'grass';
          chunk.plazaMesh.setColorAt(iPlaza, this.tmpColor.setHex(isEdge ? 0xd79879 : 0xffffff));
          chunk.plazaMesh.setMatrixAt(iPlaza++, this.dummy.matrix);
        } else if (cell.type === 'dirt') {
          chunk.dirtMesh.setMatrixAt(iDirt, this.dummy.matrix);
          chunk.dirtMesh.setColorAt(iDirt, this.applyTileJitter(this.dirtColor, gx, gz));
          iDirt++;
        } else if (cell.type === 'tilled') {
          chunk.tilledMesh.setMatrixAt(iTilled++, this.dummy.matrix);
          for (const oz of [-0.26, 0, 0.26]) {
            this.dummy.position.set(wx, topY + 0.02, wz + oz);
            this.dummy.updateMatrix();
            chunk.furrowTilledMesh.setMatrixAt(iFurrowT++, this.dummy.matrix);
          }
        } else if (cell.type === 'watered') {
          chunk.wateredMesh.setMatrixAt(iWatered++, this.dummy.matrix);
          for (const oz of [-0.26, 0, 0.26]) {
            this.dummy.position.set(wx, topY + 0.02, wz + oz);
            this.dummy.updateMatrix();
            chunk.furrowWateredMesh.setMatrixAt(iFurrowW++, this.dummy.matrix);
          }
        }

        // Micro-props
        if (!cell.blocked) {
          const h = hash2(gx * 2.1, gz * 3.7);
          if (cell.type === 'grass') {
            if (h > 0.76 && iTuft < 76) {
              const ox = (hash2(gx + 3, gz + 9) - 0.5) * 0.65;
              const oz = (hash2(gx + 11, gz + 5) - 0.5) * 0.65;
              const sc = 0.75 + hash2(gx + 1, gz + 17) * 0.62;
              chunk.tuftEntries.push({ wx: wx + ox, wy: topY, wz: wz + oz, scale: sc, phase: gx * 0.45 + gz * 0.32 });
              this.dummy.position.set(wx + ox, topY, wz + oz);
              this.dummy.rotation.set(0, h * Math.PI, 0);
              this.dummy.scale.set(sc, sc, sc);
              this.dummy.updateMatrix();
              chunk.tuftMesh.setMatrixAt(iTuft++, this.dummy.matrix);
            } else if (h < 0.055 && iMini < 44) {
              const ox = (hash2(gx + 7, gz + 2) - 0.5) * 0.6;
              const oz = (hash2(gx + 4, gz + 13) - 0.5) * 0.6;
              this.dummy.position.set(wx + ox, topY + 0.04, wz + oz);
              this.dummy.rotation.set(0, 0, 0);
              this.dummy.scale.set(1.25, 0.7, 1.25);
              this.dummy.updateMatrix();
              chunk.miniFlowerMesh.setMatrixAt(iMini, this.dummy.matrix);
              chunk.miniFlowerMesh.setColorAt(iMini, this.tmpColor.setHex(flowerPalette[(gx + gz) % flowerPalette.length]));
              iMini++;
            }
          } else if (cell.type === 'dirt' && !cell.noProp && h > 0.88 && iPebble < 32) {
            const ox = (hash2(gx + 2, gz + 8) - 0.5) * 0.62;
            const oz = (hash2(gx + 6, gz + 14) - 0.5) * 0.62;
            const sc = 0.65 + hash2(gx + 9, gz + 1) * 0.7;
            this.dummy.position.set(wx + ox, topY + 0.02, wz + oz);
            this.dummy.rotation.set(0, h * Math.PI * 2, 0);
            this.dummy.scale.set(sc, 0.8, sc * 0.85);
            this.dummy.updateMatrix();
            chunk.pebbleMesh.setMatrixAt(iPebble, this.dummy.matrix);
            chunk.pebbleMesh.setColorAt(iPebble, this.tmpColor.setHex(pebblePalette[(gx * 3 + gz) % pebblePalette.length]));
            iPebble++;
          } else if (cell.type === 'sand' && h > 0.89 && iShell < 28) {
            const ox = (hash2(gx + 15, gz + 3) - 0.5) * 0.58;
            const oz = (hash2(gx + 8, gz + 19) - 0.5) * 0.58;
            this.dummy.position.set(wx + ox, topY + 0.025, wz + oz);
            this.dummy.rotation.set(0, h * Math.PI * 2, 0);
            this.dummy.scale.set(1.1, 0.45, 0.9);
            this.dummy.updateMatrix();
            chunk.shellMesh.setMatrixAt(iShell, this.dummy.matrix);
            chunk.shellMesh.setColorAt(iShell, this.tmpColor.setHex(shellPalette[(gx + gz * 2) % shellPalette.length]));
            iShell++;
          }
        }
      }
    }

    chunk.grassMesh.count = iGrass;
    chunk.sandMesh.count = iSand;
    chunk.plazaMesh.count = iPlaza;
    chunk.dirtMesh.count = iDirt;
    chunk.bridgeMesh.count = iBridge;
    chunk.bridgeRailMesh.count = iRail;
    chunk.tilledMesh.count = iTilled;
    chunk.wateredMesh.count = iWatered;
    chunk.furrowTilledMesh.count = iFurrowT;
    chunk.furrowWateredMesh.count = iFurrowW;
    chunk.cliffMesh.count = iCliff;
    chunk.rampMesh.count = iRamp;
    chunk.tuftMesh.count = iTuft;
    chunk.miniFlowerMesh.count = iMini;
    chunk.pebbleMesh.count = iPebble;
    chunk.shellMesh.count = iShell;

    const flag = (m: THREE.InstancedMesh, hasColor = false): void => {
      m.visible = m.count > 0;
      m.instanceMatrix.needsUpdate = true;
      if (hasColor && m.instanceColor) m.instanceColor.needsUpdate = true;
    };
    flag(chunk.grassMesh, true);
    flag(chunk.sandMesh, true);
    flag(chunk.plazaMesh,true);
    flag(chunk.dirtMesh, true);
    flag(chunk.bridgeMesh);
    flag(chunk.bridgeRailMesh);
    flag(chunk.tilledMesh);
    flag(chunk.wateredMesh);
    flag(chunk.furrowTilledMesh);
    flag(chunk.furrowWateredMesh);
    flag(chunk.cliffMesh, true);
    flag(chunk.rampMesh);
    chunk.tuftMesh.instanceMatrix.needsUpdate = true;
    flag(chunk.miniFlowerMesh, true);
    flag(chunk.pebbleMesh, true);
    flag(chunk.shellMesh, true);
  }

  // Ripples run on the GPU. Only nearby grass needs instance updates.
  public update(elapsed: number, focusPos: THREE.Vector3, sunlight = 1): void {
    this.water.sunlight.value = Math.max(.12, Math.min(1,(sunlight-.9)*.65));
    this.water.time.value = elapsed;
    this.streamChunksAround(focusPos);

    for (const chunk of this.activeChunks.values()) {
      const distSq = (chunk.centerX - focusPos.x) ** 2 + (chunk.centerZ - focusPos.z) ** 2;
      const visible = distSq <= this.maxChunkDistSq;
      chunk.group.visible = visible;
      if (!visible || distSq > this.tuftDistSq) continue;

      const tuftCount = Math.floor(chunk.tuftEntries.length * this.tuftScale);
      if (chunk.tuftMesh.count !== tuftCount) {
        chunk.tuftMesh.count = tuftCount;
        chunk.tuftMesh.visible = tuftCount > 0;
      }
      if (chunk.tuftMesh.visible && tuftCount > 0) {
        for (let i = 0; i < tuftCount; i++) {
          const t = chunk.tuftEntries[i];
          const sway = Math.sin(elapsed * 2.2 + t.phase) * 0.14;
          this.dummy.position.set(t.wx, t.wy, t.wz);
          this.dummy.rotation.set(sway * 0.5, t.phase, sway);
          this.dummy.scale.set(t.scale, t.scale, t.scale);
          this.dummy.updateMatrix();
          chunk.tuftMesh.setMatrixAt(i, this.dummy.matrix);
        }
        chunk.tuftMesh.instanceMatrix.needsUpdate = true;
      }
    }
  }
}
