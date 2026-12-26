import { texture, groundShadow } from './ProceduralTextures';
import { plantGrove } from './Grove';
import * as THREE from 'three';
import { buildBoat, dressFacade, buildTent, buildCottage, buildShopStall } from './BuildingModels';
import type { DecorKind, FastTravelId, GridCoord, PlacedDecor } from '../types';
import { DECOR_DEFS } from '../systems/ShopSystem';
import type { SeasonPalette } from '../systems/SeasonSystem';
import { type ZoneRect, type FastTravelSignpost, type IslandLayout } from './IslandGenerator';
import type { TerrainGrid } from './TerrainGrid';

interface BounceAnim {
  obj: THREE.Object3D;
  progress: number;
}

interface LanternEntry {
  light: THREE.PointLight;
  bulbMat: THREE.MeshStandardMaterial;
  baseIntensity: number;
  nightIntensity: number;
  ownerKey?: string;
  glowSprite?: THREE.Sprite;
}

interface SmokePuff {
  mesh: THREE.Mesh;
  age: number;
  life: number;
  driftX: number;
}

interface CloudEntry {
  group: THREE.Group;
  shadow: THREE.Mesh;
  speed: number;
  baseY: number;
  phase: number;
}

export class PropsManager {
  public readonly group = new THREE.Group();
  public readonly tentTileSet = new Set<string>();
  public readonly shopTileSet = new Set<string>();
  public readonly binTile: GridCoord;
  public readonly campfireTile: GridCoord;
  public readonly bulletinTile: GridCoord;
  public readonly plazaLogTiles: GridCoord[];
  public readonly overlookBenchTile: GridCoord;
  public readonly fastTravelSignposts: FastTravelSignpost[];
  public readonly shopCenterWorld = new THREE.Vector3();
  public readonly blacksmithCenterWorld = new THREE.Vector3();
  public readonly cafeCenterWorld = new THREE.Vector3();
  public readonly floraCenterWorld = new THREE.Vector3();
  public readonly libraryDoorWorld = new THREE.Vector3();
  public readonly schoolDoorWorld = new THREE.Vector3();
  public readonly townBenchTiles: GridCoord[] = [];
  public readonly caveDoorWorld = new THREE.Vector3();
  public readonly museumDoorWorld = new THREE.Vector3();
  public readonly pierBoatWorld = new THREE.Vector3();
  public readonly mailboxTile: GridCoord;
  public readonly mailboxWorld = new THREE.Vector3();
  private mailboxFlagPivot?: THREE.Group;
  private mailboxBodyGroup?: THREE.Group;
  private mailboxHasUnread = false;
  public readonly blacksmithTileSet = new Set<string>();
  public readonly cafeTileSet = new Set<string>();
  public readonly caveEntranceTileSet = new Set<string>();
  public readonly museumTileSet = new Set<string>();
  private greenhouseGroup?: THREE.Group;
  private brokenBoatGroup?: THREE.Group;
  private repairedBoatGroup?: THREE.Group;
  private readonly stumpMap = new Map<string, THREE.Group>();
  private fountainSpoutMesh?: THREE.Mesh;
  private fountainRingMesh?: THREE.Mesh;
  private forgeFlameMesh?: THREE.Mesh;
  private forgeLight?: THREE.PointLight;
  private forgeChimneyWorld = new THREE.Vector3();
  private bramNpc?: THREE.Group;
  private noraNpc?: THREE.Group;
  private readonly caveLanternLights: THREE.PointLight[] = [];
  private campfireFlameMesh!: THREE.Mesh;
  private campfireLight!: THREE.PointLight;
  private readonly campfireWorldPos = new THREE.Vector3();
  private readonly waterfallStrips: { mesh: THREE.Mesh; baseY: number; phase: number }[] = [];
  private readonly mistPuffs: { mesh: THREE.Mesh; age: number; life: number; driftX: number }[] = [];
  private waterfallSplashOrigin = new THREE.Vector3();
  private mistTimer = 0;

  private readonly terrain: TerrainGrid;
  private readonly wind: { value:number };
  private readonly glass = new THREE.MeshStandardMaterial({ color:0xffdf9b, emissive:0xff9b37, roughness:.5 });
  private readonly placedDecorMap = new Map<string, { kind: DecorKind; mesh: THREE.Group }>();
  private readonly decorGroup = new THREE.Group();
  private readonly bounceAnims: BounceAnim[] = [];
  private readonly lanterns: LanternEntry[] = [];
  private readonly smokePuffs: SmokePuff[] = [];
  private readonly clouds: CloudEntry[] = [];

  private readonly smokeGeo = new THREE.SphereGeometry(0.14, 7, 6);
  private smokeTimer = 0;
  private cottageChimneyWorld = new THREE.Vector3();
  private isCottageUpgraded = false;
  private currentTwilightFactor = 0.1;
  private glowTexture: THREE.CanvasTexture | null = null;
  private campfireGlowSprite?: THREE.Sprite;

  private getGlowTexture(): THREE.CanvasTexture {
    if (this.glowTexture) return this.glowTexture;
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
      grad.addColorStop(0, 'rgba(255, 240, 185, 0.95)');
      grad.addColorStop(0.35, 'rgba(255, 196, 102, 0.48)');
      grad.addColorStop(1, 'rgba(255, 160, 60, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.userData.shared = true;
    this.glowTexture = tex;
    return tex;
  }

  private ensureGlowSprite(light: THREE.PointLight, scale: number, opacity: number): THREE.Sprite {
    const mat = new THREE.SpriteMaterial({
      map: this.getGlowTexture(),
      color: 0xffd088,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(scale, scale, 1);
    light.parent?.add(sprite);
    sprite.position.copy(light.position);
    return sprite;
  }

  private tentMeshGroup!: THREE.Group;
  private cottageMeshGroup!: THREE.Group;
  private cottageTierFn?: (tier: 1 | 2 | 3) => void;
  private cottagePaintFn?: (roof: string, wall: string) => void;
  private cottageWindowMat!: THREE.MeshStandardMaterial;
  private pineMat1!: THREE.MeshStandardMaterial;
  private pineMat2!: THREE.MeshStandardMaterial;
  private roundMat1!: THREE.MeshStandardMaterial;
  private roundMat2!: THREE.MeshStandardMaterial;
  private blossomMat1!: THREE.MeshStandardMaterial;
  private blossomMat2!: THREE.MeshStandardMaterial;

  private binLidPivot!: THREE.Group;
  private binLidAnim = 0;
  private binBody!: THREE.Group;

  constructor(terrain: TerrainGrid, layout: IslandLayout) {
    this.terrain = terrain;
    this.mailboxTile = layout.mailboxTile;
    this.binTile = layout.binTile;
    this.campfireTile = layout.campfireTile;
    this.bulletinTile = layout.bulletinTile;
    this.plazaLogTiles = layout.plazaLogTiles;
    this.overlookBenchTile = layout.overlookBenchTile;
    this.fastTravelSignposts = layout.fastTravelSignposts;
    this.group.name = 'Props';
    this.decorGroup.name = 'PlacedDecors';
    this.group.add(this.decorGroup);

    // Tent / Cottage occupies 2x2 tiles
    for (const t of layout.tentTiles) {
      this.tentTileSet.add(`${t.gx},${t.gz}`);
      const cell = terrain.getCell(t.gx, t.gz);
      if (cell) cell.blocked = true;
    }
    const tent = buildTent(terrain, layout.tentAnchor);
    const cottage = buildCottage(terrain, layout.tentAnchor);
    this.tentMeshGroup = tent.group;
    this.cottageMeshGroup = cottage.group;
    this.cottageTierFn = cottage.setTier;
    this.cottagePaintFn = cottage.setPaint;
    this.cottageChimneyWorld.copy(cottage.chimney);
    this.cottageWindowMat = cottage.windowMat;
    this.lanterns.push(tent.lantern, cottage.lantern);
    this.group.add(tent.group, cottage.group);
    this.setCottageUpgraded(false);

    // Shipping bin occupies 1 tile
    const binCell = terrain.getCell(layout.binTile.gx, layout.binTile.gz);
    if (binCell) binCell.blocked = true;
    this.buildShippingBin(layout.binTile);

    // Village Shop Stall occupies 2x2 tiles
    for (const s of layout.shopTiles) {
      this.shopTileSet.add(`${s.gx},${s.gz}`);
      const cell = terrain.getCell(s.gx, s.gz);
      if (cell) cell.blocked = true;
    }
    const stall = buildShopStall(terrain, layout.shopAnchor);
    this.shopCenterWorld.copy(stall.center);
    this.lanterns.push(stall.lantern);
    this.group.add(stall.group);

    // Shared seasonal tree foliage materials
    this.pineMat1 = new THREE.MeshStandardMaterial({ color: 0x4e8c57, roughness: 0.85, flatShading: true });
    this.pineMat2 = new THREE.MeshStandardMaterial({ color: 0x5ea366, roughness: 0.85, flatShading: true });
    this.roundMat1 = new THREE.MeshStandardMaterial({ color: 0x67b362, roughness: 0.84, flatShading: true });
    this.roundMat2 = new THREE.MeshStandardMaterial({ color: 0x7ec972, roughness: 0.84, flatShading: true });
    this.blossomMat1 = new THREE.MeshStandardMaterial({ color: 0xffb3c8, roughness: 0.82, flatShading: true });
    this.blossomMat2 = new THREE.MeshStandardMaterial({ color: 0xffccd9, roughness: 0.82, flatShading: true });

    this.wind = plantGrove(this.group, terrain, layout, {
      pine: [this.pineMat1,this.pineMat2], round: [this.roundMat1,this.roundMat2],
      blossom: [this.blossomMat1,this.blossomMat2],
    });

    // Plaza Campfire & Cooking Pot, Sitting Logs & Bulletin Board
    this.buildCampfire(this.campfireTile);
    this.buildPlazaLog(this.plazaLogTiles[0], 0.35);
    this.buildPlazaLog(this.plazaLogTiles[1], -0.35);
    this.buildBulletinBoard(this.bulletinTile);

    // Decorative Villager Cottages (Milo & Luna)
    for (const vc of layout.villagerCottages) {
      this.buildVillagerCottage(vc.anchor, vc.roofColor);
    }

    // Pine Woods Stumps
    for (const st of layout.pineStumps) {
      this.buildStump(st);
    }

    // Lookout Cliff scenic Overlook Bench (sittable!)
    this.buildFixedBench(layout.overlookBenchTile);

    // Animated Blocky Waterfall cascading from Lookout Cliff into main river
    this.buildWaterfall(layout.waterfallRect);

    // Tranquil Koi Pond Lily Pads
    this.buildKoiLilyPads(layout.koiPondRect);

    // 4 Fast-Travel Signposts
    for (const sp of this.fastTravelSignposts) {
      this.buildFastTravelSignpost(sp);
    }

    // Farm Plot perimeter posts, border hedges, and east Wooden Entrance Arch
    this.buildFarmPlotPerimeter(layout);

    // Cozy Town additions: Stone Fountain, Blacksmith Forge, Nora's Cozy Café, Streetlamps
    this.buildStoneFountain(layout.fountainTile);
    for (const b of layout.blacksmithTiles) {
      this.blacksmithTileSet.add(`${b.gx},${b.gz}`);
      const cell = terrain.getCell(b.gx, b.gz);
      if (cell) cell.blocked = true;
    }
    this.buildBlacksmithForge(layout.blacksmithAnchor, layout.bramTile);

    for (const c of layout.cafeTiles) {
      this.cafeTileSet.add(`${c.gx},${c.gz}`);
      const cell = terrain.getCell(c.gx, c.gz);
      if (cell) cell.blocked = true;
    }
    this.buildCozyCafe(layout.cafeAnchor, layout.noraTile);

    for (const sl of layout.streetlampTiles) {
      this.buildTownStreetlamp(sl);
    }

    // Flora's Flower & Decor Stall (Market Row #3)
    for (const fl of layout.floraTiles) {
      const cell = terrain.getCell(fl.gx, fl.gz);
      if (cell) cell.blocked = true;
    }
    this.buildFloraStall(layout.floraAnchor);

    // 2 Cozy Café Tables in front of Nora's Bakery
    this.buildCafeTables(layout.cafeTableTiles);

    // Village School & Flagpole
    for (const sc of layout.schoolTiles) {
      const cell = terrain.getCell(sc.gx, sc.gz);
      if (cell) cell.blocked = true;
    }
    this.buildVillageSchool(layout.schoolAnchor, layout.flagpoleTile);

    // Cozy Public Library & Outdoor Reading Bench
    for (const lb of layout.libraryTiles) {
      const cell = terrain.getCell(lb.gx, lb.gz);
      if (cell) cell.blocked = true;
    }
    this.buildPublicLibrary(layout.libraryAnchor, layout.libraryDoorTile);
    this.buildTownBench(layout.readingBenchTile, 0);
    for (const fb of layout.fountainBenchTiles) {
      this.buildTownBench(fb, fb.gx < layout.fountainTile.gx ? Math.PI / 2 : -Math.PI / 2);
    }

    // Instanced Town Flower Planters & Overhead String Lights
    this.buildTownAtmosphere(layout);

    // NE Lookout Cliff Cave Entrance
    for (const ce of layout.caveEntranceTiles) {
      this.caveEntranceTileSet.add(`${ce.gx},${ce.gz}`);
      const cell = terrain.getCell(ce.gx, ce.gz);
      if (cell) cell.blocked = true;
    }
    this.buildCaveEntrance(layout.caveEntranceAnchor, layout.caveDoorTile);

    // Town Museum (north side of Town)
    for (const mt of layout.museumTiles) {
      this.museumTileSet.add(`${mt.gx},${mt.gz}`);
      const cell = terrain.getCell(mt.gx, mt.gz);
      if (cell) cell.blocked = true;
    }
    this.buildTownMuseum(layout.museumAnchor, layout.museumDoorTile);

    // Farm Greenhouse (unlocked at 10 Museum donations)
    this.buildGreenhouse(layout.greenhouseBounds);

    // Pier Rowboat (broken -> repaired -> Secret Reef Island)
    this.buildPierBoats(layout.pierBoatTile);

    // Blocky Cottage Mailbox beside the cottage/tent door
    this.buildMailbox(this.mailboxTile);

    // Fluffy low-poly drifting sky clouds
    this.buildClouds();
  }

  public setMailboxUnread(hasUnread: boolean): void {
    this.mailboxHasUnread = hasUnread;
  }

  public isMailboxTile(gx: number, gz: number): boolean {
    return gx === this.mailboxTile.gx && gz === this.mailboxTile.gz;
  }

  public isNearMailbox(pos: THREE.Vector3): boolean {
    const dx = pos.x - this.mailboxWorld.x;
    const dz = pos.z - this.mailboxWorld.z;
    return dx * dx + dz * dz <= 1.25 * 1.25;
  }

  private buildMailbox(tile: GridCoord): void {
    const cell = this.terrain.getCell(tile.gx, tile.gz);
    if (cell) cell.blocked = true;
    const w = this.terrain.gridToWorld(tile.gx, tile.gz);
    const y = this.terrain.getSurfaceY(tile.gx, tile.gz);
    this.mailboxWorld.set(w.wx, y, w.wz);

    const g = new THREE.Group();
    g.position.set(w.wx, y, w.wz);
    const postMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0x7c5030, roughness: 0.9, flatShading: true });
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x5c8fc9, roughness: 0.65, flatShading: true });
    const flagMat = new THREE.MeshStandardMaterial({ color: 0xe64848, emissive: 0x9e1c1c, emissiveIntensity: 0.25 });

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.14), postMat);
    post.position.y = 0.36;
    post.castShadow = true;

    const body = new THREE.Group();
    body.position.y = 0.78;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.56), boxMat);
    box.castShadow = true;
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.56, 8, 1, false, 0, Math.PI), boxMat);
    roof.rotation.z = Math.PI / 2;
    roof.rotation.x = Math.PI / 2;
    roof.position.y = 0.15;

    const flagPivot = new THREE.Group();
    flagPivot.position.set(0.24, 0.04, 0.05);
    const stick = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.04), flagMat);
    stick.position.y = 0.16;
    const pennant = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.18), flagMat);
    pennant.position.set(0, 0.28, -0.08);
    flagPivot.add(stick, pennant);
    this.mailboxFlagPivot = flagPivot;

    body.add(box, roof, flagPivot);
    this.mailboxBodyGroup = body;
    g.add(post, body);
    this.group.add(g);
  }

  public isNearMuseumEntrance(pos: THREE.Vector3): boolean {
    const dx = pos.x - this.museumDoorWorld.x;
    const dz = pos.z - this.museumDoorWorld.z;
    return dx * dx + dz * dz <= 2.1 * 2.1;
  }

  public isNearPierBoat(pos: THREE.Vector3): boolean {
    const dx = pos.x - this.pierBoatWorld.x;
    const dz = pos.z - this.pierBoatWorld.z;
    return dx * dx + dz * dz <= 2.4 * 2.4;
  }

  public setGreenhouseUnlocked(unlocked: boolean): void {
    if (this.greenhouseGroup) this.greenhouseGroup.visible = unlocked;
  }

  public setBoatRepaired(repaired: boolean): void {
    if (this.brokenBoatGroup) this.brokenBoatGroup.visible = !repaired;
    if (this.repairedBoatGroup) this.repairedBoatGroup.visible = repaired;
  }

  public isNearBlacksmith(pos: THREE.Vector3): boolean {
    const dx = pos.x - this.blacksmithCenterWorld.x;
    const dz = pos.z - this.blacksmithCenterWorld.z;
    return dx * dx + dz * dz <= 3.1 * 3.1;
  }

  public isNearCafe(pos: THREE.Vector3): boolean {
    const dx = pos.x - this.cafeCenterWorld.x;
    const dz = pos.z - this.cafeCenterWorld.z;
    return dx * dx + dz * dz <= 3.1 * 3.1;
  }

  public isNearFloraStall(pos: THREE.Vector3): boolean {
    const dx = pos.x - this.floraCenterWorld.x;
    const dz = pos.z - this.floraCenterWorld.z;
    return dx * dx + dz * dz <= 3.1 * 3.1;
  }

  public isNearLibrary(pos: THREE.Vector3): boolean {
    const dx = pos.x - this.libraryDoorWorld.x;
    const dz = pos.z - this.libraryDoorWorld.z;
    return dx * dx + dz * dz <= 2.4 * 2.4;
  }

  public isNearSchool(pos: THREE.Vector3): boolean {
    const dx = pos.x - this.schoolDoorWorld.x;
    const dz = pos.z - this.schoolDoorWorld.z;
    return dx * dx + dz * dz <= 2.4 * 2.4;
  }

  public getTownBenchTiles(): GridCoord[] {
    return this.townBenchTiles;
  }

  public isNearCaveEntrance(pos: THREE.Vector3): boolean {
    const dx = pos.x - this.caveDoorWorld.x;
    const dz = pos.z - this.caveDoorWorld.z;
    return dx * dx + dz * dz <= 1.85 * 1.85;
  }

  public isBlacksmithTile(gx: number, gz: number): boolean {
    return this.blacksmithTileSet.has(`${gx},${gz}`);
  }

  public isCafeTile(gx: number, gz: number): boolean {
    return this.cafeTileSet.has(`${gx},${gz}`);
  }

  public isPineStumpTile(gx: number, gz: number): boolean {
    return this.stumpMap.has(`${gx},${gz}`);
  }

  public chopPineStump(gx: number, gz: number): boolean {
    const key = `${gx},${gz}`;
    const g = this.stumpMap.get(key);
    if (!g) return false;
    this.group.remove(g);
    this.stumpMap.delete(key);
    const cell = this.terrain.getCell(gx, gz);
    if (cell) cell.blocked = false;
    return true;
  }

  public getNearestFastTravelSignpost(gx: number, gz: number): FastTravelSignpost | null {
    for (const sp of this.fastTravelSignposts) {
      if (Math.abs(sp.tile.gx - gx) <= 1 && Math.abs(sp.tile.gz - gz) <= 1) return sp;
    }
    return null;
  }

  public getFastTravelSpawnWorld(id: FastTravelId): THREE.Vector3 | null {
    const sp = this.fastTravelSignposts.find((s) => s.id === id);
    if (!sp) return null;
    const { wx, wz } = this.terrain.gridToWorld(sp.spawnTile.gx, sp.spawnTile.gz);
    return new THREE.Vector3(wx, this.terrain.getHeightAtWorld(wx, wz), wz);
  }

  public isCampfireTile(gx: number, gz: number): boolean {
    return gx === this.campfireTile.gx && gz === this.campfireTile.gz;
  }

  public isBulletinTile(gx: number, gz: number): boolean {
    return gx === this.bulletinTile.gx && gz === this.bulletinTile.gz;
  }

  public getCampfireWorldPos(): THREE.Vector3 {
    return this.campfireWorldPos.clone();
  }

  public getAllSeatTiles(): { gx: number; gz: number; facing: number; seatY: number }[] {
    const out: { gx: number; gz: number; facing: number; seatY: number }[] = [];
    for (const l of this.plazaLogTiles) {
      const y = this.terrain.getSurfaceY(l.gx, l.gz);
      out.push({ gx: l.gx, gz: l.gz, facing: l.gx < this.campfireTile.gx ? 0.65 : -0.65, seatY: y + 0.14 });
    }
    out.push({
      gx: this.overlookBenchTile.gx,
      gz: this.overlookBenchTile.gz,
      facing: 0,
      seatY: this.terrain.getSurfaceY(this.overlookBenchTile.gx, this.overlookBenchTile.gz) + 0.16,
    });
    for (const [key, val] of this.placedDecorMap.entries()) {
      if (val.kind === 'bench') {
        const [gx, gz] = key.split(',').map(Number);
        const y = this.terrain.getSurfaceY(gx, gz);
        out.push({ gx, gz, facing: 0, seatY: y + 0.16 });
      }
    }
    return out;
  }

  public getPlacedBenchTiles(): GridCoord[] {
    const out: GridCoord[] = [];
    for (const [key, val] of this.placedDecorMap.entries()) {
      if (val.kind === 'bench') {
        const [gx, gz] = key.split(',').map(Number);
        out.push({ gx, gz });
      }
    }
    return out;
  }

  public isTentTile(gx: number, gz: number): boolean {
    return this.tentTileSet.has(`${gx},${gz}`);
  }

  public isShopTile(gx: number, gz: number): boolean {
    return this.shopTileSet.has(`${gx},${gz}`);
  }

  public isBinTile(gx: number, gz: number): boolean {
    return gx === this.binTile.gx && gz === this.binTile.gz;
  }

  public hasDecor(gx: number, gz: number): boolean {
    return this.placedDecorMap.has(`${gx},${gz}`);
  }

  public getDecor(gx: number, gz: number): DecorKind | null {
    return this.placedDecorMap.get(`${gx},${gz}`)?.kind ?? null;
  }

  public setLanternGlow(twilightFactor: number): void {
    this.currentTwilightFactor = twilightFactor;
    this.glass.emissiveIntensity = .1 + 2.2 * twilightFactor;
    const spriteOpacity = THREE.MathUtils.lerp(0.08, 0.68, twilightFactor);
    for (const entry of this.lanterns) {
      entry.light.intensity = THREE.MathUtils.lerp(entry.baseIntensity, entry.nightIntensity, twilightFactor);
      entry.bulbMat.emissiveIntensity = THREE.MathUtils.lerp(0.35, 2.5, twilightFactor);
      if (!entry.glowSprite && entry.light.parent) {
        entry.glowSprite = this.ensureGlowSprite(entry.light, 1.55, spriteOpacity);
      }
      if (entry.glowSprite) {
        (entry.glowSprite.material as THREE.SpriteMaterial).opacity = spriteOpacity;
      }
    }
    if (this.campfireLight) {
      if (!this.campfireGlowSprite && this.campfireLight.parent) {
        this.campfireGlowSprite = this.ensureGlowSprite(this.campfireLight, 2.5, THREE.MathUtils.lerp(0.2, 0.72, twilightFactor));
      }
      if (this.campfireGlowSprite) {
        (this.campfireGlowSprite.material as THREE.SpriteMaterial).opacity = THREE.MathUtils.lerp(0.2, 0.72, twilightFactor);
      }
    }
    if (this.cottageWindowMat) {
      this.cottageWindowMat.emissiveIntensity = THREE.MathUtils.lerp(0.25, 1.9, twilightFactor);
    }
  }

  public setCottageUpgraded(upgraded: boolean): void {
    this.lightCount = -1;
    this.isCottageUpgraded = upgraded;
    this.tentMeshGroup.visible = !upgraded;
    this.cottageMeshGroup.visible = upgraded;
  }

  public setCottageTier(tier: 1 | 2 | 3): void {
    this.cottageTierFn?.(tier);
  }

  public setCottagePaint(roofColor: string, wallColor: string): void {
    this.cottagePaintFn?.(roofColor, wallColor);
  }

  public applySeasonPalette(palette: SeasonPalette): void {
    this.pineMat1.color.setHex(palette.pineA);
    this.pineMat2.color.setHex(palette.pineB);
    this.roundMat1.color.setHex(palette.roundA);
    this.roundMat2.color.setHex(palette.roundB);
    this.blossomMat1.color.setHex(palette.blossomA);
    this.blossomMat2.color.setHex(palette.blossomB);
  }

  public triggerBinDepositAnim(): void {
    this.binLidAnim = 1.0;
  }

  public getBinWorldPos(): THREE.Vector3 {
    const { wx, wz } = this.terrain.gridToWorld(this.binTile.gx, this.binTile.gz);
    return new THREE.Vector3(wx, this.terrain.getSurfaceY(this.binTile.gx, this.binTile.gz) + 0.9, wz);
  }

  public getShopWorldPos(): THREE.Vector3 {
    return this.shopCenterWorld.clone().add(new THREE.Vector3(0, 1.3, 0));
  }

  private buildShippingBin(tile: GridCoord): void {
    const bin = new THREE.Group();
    bin.name = 'ShippingBin';
    const { wx, wz } = this.terrain.gridToWorld(tile.gx, tile.gz);
    const baseY = this.terrain.getSurfaceY(tile.gx, tile.gz);
    bin.position.set(wx, baseY, wz);

    this.binBody = new THREE.Group();
    bin.add(this.binBody);

    const woodLight = new THREE.MeshStandardMaterial({ color: 0xb97c4a, roughness: 0.85, flatShading: true });
    const woodDark = new THREE.MeshStandardMaterial({ color: 0x6f4628, roughness: 0.88, flatShading: true });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x525760, roughness: 0.5, metalness: 0.55 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4c452, roughness: 0.35, metalness: 0.45 });

    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.58, 0.72), woodLight);
    crate.position.y = 0.29;
    crate.castShadow = true;
    crate.receiveShadow = true;
    this.binBody.add(crate);

    for (const sx of [-0.4, 0.4]) {
      for (const sz of [-0.33, 0.33]) {
        const corner = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.61, 0.1), woodDark);
        corner.position.set(sx, 0.305, sz);
        corner.castShadow = true;
        this.binBody.add(corner);
      }
    }

    const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 10), goldMat);
    emblem.rotation.x = Math.PI / 2;
    emblem.position.set(0, 0.32, 0.37);
    this.binBody.add(emblem);

    this.binLidPivot = new THREE.Group();
    this.binLidPivot.position.set(0, 0.58, -0.35);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 0.78), woodDark);
    lid.position.set(0, 0.05, 0.35);
    lid.castShadow = true;
    lid.receiveShadow = true;
    this.binLidPivot.add(lid);

    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.06), ironMat);
    clasp.position.set(0, 0.03, 0.74);
    this.binLidPivot.add(clasp);

    this.binBody.add(this.binLidPivot);
    this.group.add(bin);
  }

  private buildCampfire(tile: GridCoord): void {
    const cell = this.terrain.getCell(tile.gx, tile.gz);
    if (cell) cell.blocked = true;
    const { wx, wz } = this.terrain.gridToWorld(tile.gx, tile.gz);
    const baseY = this.terrain.getSurfaceY(tile.gx, tile.gz);
    this.campfireWorldPos.set(wx, baseY, wz);

    const g = new THREE.Group();
    g.name = 'PlazaCampfire';
    g.position.set(wx, baseY, wz);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8f8a82, roughness: 0.92, flatShading: true });
    const logMat = new THREE.MeshStandardMaterial({ color: 0x6b452c, roughness: 0.9, flatShading: true });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x3b3e45, roughness: 0.5, metalness: 0.6 });

    // Ring of stones
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), stoneMat);
      st.position.set(Math.cos(a) * 0.36, 0.08, Math.sin(a) * 0.36);
      st.castShadow = true;
      g.add(st);
    }

    // Crossed logs
    for (const rot of [0.5, -0.5]) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.58, 6), logMat);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = rot;
      log.position.y = 0.09;
      g.add(log);
    }

    // Animated flame
    this.campfireFlameMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.44, 6),
      new THREE.MeshStandardMaterial({ color: 0xffa63d, emissive: 0xff701f, emissiveIntensity: 2.2, roughness: 0.25 }),
    );
    this.campfireFlameMesh.position.y = 0.28;
    g.add(this.campfireFlameMesh);

    // Tripod + Cooking Pot above the fire
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.3;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.35, 5), ironMat);
      leg.position.set(Math.cos(a) * 0.25, 0.6, Math.sin(a) * 0.25);
      leg.rotation.z = Math.cos(a) * 0.34;
      leg.rotation.x = -Math.sin(a) * 0.34;
      leg.castShadow = true;
      g.add(leg);
    }
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), ironMat);
    pot.scale.set(1.05, 0.78, 1.05);
    pot.position.y = 0.66;
    pot.castShadow = true;
    const stew = new THREE.Mesh(
      new THREE.CircleGeometry(0.18, 10),
      new THREE.MeshStandardMaterial({ color: 0xe38b47, emissive: 0xb8581f, emissiveIntensity: 0.35 }),
    );
    stew.rotation.x = -Math.PI / 2;
    stew.position.y = 0.8;
    g.add(pot, stew);

    this.campfireLight = new THREE.PointLight(0xffa44a, 1.6, 10.5, 1.35);
    this.campfireLight.position.y = 0.75;
    g.add(this.campfireLight);

    this.group.add(g);
  }

  private buildPlazaLog(tile: GridCoord, rotY: number): void {
    const cell = this.terrain.getCell(tile.gx, tile.gz);
    if (cell) cell.blocked = true;
    const { wx, wz } = this.terrain.gridToWorld(tile.gx, tile.gz);
    const baseY = this.terrain.getSurfaceY(tile.gx, tile.gz);

    const log = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.22, 0.9, 8),
      new THREE.MeshStandardMaterial({ color: 0x9c6b42, roughness: 0.88, flatShading: true }),
    );
    log.rotation.z = Math.PI / 2;
    log.rotation.y = rotY;
    log.position.set(wx, baseY + 0.19, wz);
    log.castShadow = true;
    log.receiveShadow = true;
    this.group.add(log);
  }

  private buildBulletinBoard(tile: GridCoord): void {
    const cell = this.terrain.getCell(tile.gx, tile.gz);
    if (cell) cell.blocked = true;
    const { wx, wz } = this.terrain.gridToWorld(tile.gx, tile.gz);
    const baseY = this.terrain.getSurfaceY(tile.gx, tile.gz);

    const g = new THREE.Group();
    g.name = 'BulletinBoard';
    g.position.set(wx, baseY, wz);

    const darkWood = new THREE.MeshStandardMaterial({ color: 0x6f4628, roughness: 0.88, flatShading: true });
    const lightWood = new THREE.MeshStandardMaterial({ color: 0xb98552, roughness: 0.85, flatShading: true });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x5c8c62, roughness: 0.82, flatShading: true });

    for (const sx of [-0.42, 0.42]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.35, 0.1), darkWood);
      post.position.set(sx, 0.67, 0);
      post.castShadow = true;
      g.add(post);
    }
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.68, 0.08), lightWood);
    board.position.set(0, 0.95, 0);
    board.castShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.12, 0.34), roofMat);
    roof.position.set(0, 1.36, 0.02);
    roof.castShadow = true;

    // Pinned pastel notes
    const notes: [number, number, number][] = [[-0.24, 1.02, 0xfff3c4], [0.06, 0.96, 0xffd6e0], [0.26, 0.86, 0xd4f0f7]];
    for (const [nx, ny, col] of notes) {
      const n = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.02), new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 }));
      n.position.set(nx, ny, 0.05);
      n.rotation.z = (nx * 0.4);
      g.add(n);
    }

    g.add(board, roof);
    this.group.add(g);
  }

  private buildVillagerCottage(anchor: GridCoord, roofColor: number): void {
    for (let dz = 0; dz <= 1; dz++) {
      for (let dx = 0; dx <= 1; dx++) {
        const c = this.terrain.getCell(anchor.gx + dx, anchor.gz + dz);
        if (c) c.blocked = true;
      }
    }
    const w0 = this.terrain.gridToWorld(anchor.gx, anchor.gz);
    const w1 = this.terrain.gridToWorld(anchor.gx + 1, anchor.gz + 1);
    const cx = (w0.wx + w1.wx) / 2;
    const cz = (w0.wz + w1.wz) / 2;
    const baseY = this.terrain.getSurfaceY(anchor.gx, anchor.gz);

    const g = new THREE.Group();
    g.position.set(cx, baseY, cz);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xfff5e6, roughness: 0.85, flatShading: true });
    const trimMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0x734b30, roughness: 0.88, flatShading: true });
    const roofMat = new THREE.MeshStandardMaterial({ map: texture('shingles'), color: roofColor, roughness: 0.8, flatShading: true });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x8f5b38, roughness: 0.84 });

    const walls = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.05, 1.56), wallMat);
    walls.position.y = 0.525;
    walls.castShadow = true;
    walls.receiveShadow = true;

    const roofShape = new THREE.Shape();
    roofShape.moveTo(-1.18, 0);
    roofShape.lineTo(1.18, 0);
    roofShape.lineTo(0, 0.86);
    roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 2.04, bevelEnabled: false });
    roofGeo.translate(0, 0, -1.02);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.set(0, 1.02, 0);
    roof.castShadow = true;

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xa09589, roughness: 0.92, flatShading: true });
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.62, 0.28), stoneMat);
    chimney.position.set(0.54, 1.62, -0.35);
    chimney.castShadow = true;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.65, 0.08), doorMat);
    door.position.set(-0.28, 0.32, 0.78);
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.32, 0.08),
      this.glass,
    );
    win.position.set(0.38, 0.58, 0.78);
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.4, 0.06), trimMat);
    winFrame.position.set(0.38, 0.58, 0.77);
    const flowerBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.18), trimMat);
    flowerBox.position.set(0.38, 0.36, 0.84);
    const blooms = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.12, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xff92ad, roughness: 0.76 }),
    );
    blooms.position.set(0.38, 0.46, 0.84);

    dressFacade(g, .38, .34, .82);
    g.add(walls, roof, chimney, door, winFrame, win, flowerBox, blooms);
    this.group.add(g);
  }

  private buildStump(tile: GridCoord): void {
    const cell = this.terrain.getCell(tile.gx, tile.gz);
    if (cell) cell.blocked = true;
    const { wx, wz } = this.terrain.gridToWorld(tile.gx, tile.gz);
    const baseY = this.terrain.getSurfaceY(tile.gx, tile.gz);
    const g = new THREE.Group();
    g.position.set(wx, baseY, wz);
    const bark = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 0.34, 7),
      new THREE.MeshStandardMaterial({ color: 0x6f4a2e, roughness: 0.92, flatShading: true }),
    );
    bark.position.y = 0.17;
    bark.castShadow = true;
    const top = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 0.04, 7),
      new THREE.MeshStandardMaterial({ color: 0xd9b589, roughness: 0.88 }),
    );
    top.position.y = 0.35;
    g.add(bark, top);
    this.group.add(g);
    this.stumpMap.set(`${tile.gx},${tile.gz}`, g);
  }

  private buildFarmPlotPerimeter(layout: IslandLayout): void {
    const { x0, z0, x1, z1 } = layout.zones.FARM_PLOT;
    const off = layout.coreOffset;
    const postMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0x7c5030, roughness: 0.9, flatShading: true });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xd9a86c, roughness: 0.85, flatShading: true });
    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x4f9450, roughness: 0.9, flatShading: true });
    const archMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0x8f5b38, roughness: 0.85, flatShading: true });

    // Corner wooden posts with warm cap trim (never placed on a path/noProp tile!)
    const corners: [number, number][] = [
      [x0, z0], [x1, z0], [x0, z1], [x1, z1],
    ];
    for (const [gx, gz] of corners) {
      const cell = this.terrain.getCell(gx, gz);
      if (!cell || cell.type === 'water' || cell.type === 'dirt' || cell.type === 'ramp' || cell.type === 'bridge' || cell.noProp) continue;
      const { wx, wz } = this.terrain.gridToWorld(gx, gz);
      const y = this.terrain.getSurfaceY(gx, gz);
      const g = new THREE.Group();
      g.position.set(wx, y, wz);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.96, 0.28), postMat);
      post.position.y = 0.48;
      post.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.36), capMat);
      cap.position.y = 0.98;
      g.add(post, cap);
      this.group.add(g);
    }

    // Low decorative border hedges (non-blocking visual boundary) with gaps for roads
    const hedges = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),hedgeMat,384);
    const shades = new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
      new THREE.MeshBasicMaterial({map:texture('shadow'),transparent:true,depthWrite:false}),128);
    shades.count = hedges.count = 0;
    hedges.castShadow = hedges.receiveShadow = true;
    this.group.add(hedges,shades);
    const dummy = new THREE.Object3D();
    const addHedge = (gx: number, gz: number, alongX: boolean): void => {
      const cell = this.terrain.getCell(gx, gz);
      if (!cell || cell.type === 'water' || cell.type === 'dirt' || cell.type === 'ramp' || cell.type === 'bridge' || cell.noProp) return;
      const { wx, wz } = this.terrain.gridToWorld(gx, gz);
      const y = this.terrain.getSurfaceY(gx, gz);
      const ox = alongX ? 0 : (gx === x0 ? -0.36 : 0.36);
      const oz = alongX ? (gz === z0 ? -0.36 : 0.36) : 0;
      dummy.position.set(wx+ox,y+.012,wz+oz);
      dummy.scale.set(alongX?1.35:.76,1,alongX?.76:1.35);
      dummy.updateMatrix();
      shades.setMatrixAt(shades.count++,dummy.matrix);
      for(const offset of [-.31,0,.31]){
        dummy.position.set(wx+ox+(alongX?offset:0),y+.18,wz+oz+(alongX?0:offset));
        dummy.scale.set(.255,offset===0?.295:.22,.255);
        dummy.updateMatrix();
        hedges.setColorAt(hedges.count,new THREE.Color(offset===0?0xffffcc:0xc7ecdb));
        hedges.setMatrixAt(hedges.count++,dummy.matrix);
      }
    };

    for (let gx = x0 + 1; gx <= x1 - 1; gx++) {
      if (gx >= 28 + off && gx <= 31 + off) continue; // North road gap (west ramp)
      if (gx >= 43 + off && gx <= 46 + off) continue; // North road gap (east ramp)
      addHedge(gx, z0, true);
      if (gx >= 36 + off && gx <= 39 + off) continue; // South road gap (beach ramp)
      addHedge(gx, z1, true);
    }
    for (let gz = z0 + 1; gz <= z1 - 1; gz++) {
      addHedge(x0, gz, false);
      if (gz >= 54 + off && gz <= 57 + off) continue; // East entrance arch gap toward Town
      addHedge(x1, gz, false);
    }

    // Wooden Entrance Arch on East edge of Farm Plot facing Town (gx: 47, gz: 55..57)
    const archTopW = this.terrain.gridToWorld(x1, 56 + off);
    const archY = this.terrain.getSurfaceY(x1, 56 + off);
    const arch = new THREE.Group();
    arch.position.set(archTopW.wx + 0.42, archY, archTopW.wz);
    const legN = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.25, 0.24), archMat);
    legN.position.set(0, 1.12, -1.55);
    legN.castShadow = true;
    const legS = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.25, 0.24), archMat);
    legS.position.set(0, 1.12, 1.55);
    legS.castShadow = true;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 3.65), capMat);
    beam.position.set(0, 2.28, 0);
    beam.castShadow = true;
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 1.45), postMat);
    sign.position.set(0.08, 2.6, 0);
    sign.castShadow = true;
    arch.add(legN, legS, beam, sign);

    // Hanging glowing lanterns on the Farm Plot exit archway
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xffe494,
      emissive: 0xffa63d,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });
    const capDark = new THREE.MeshStandardMaterial({ color: 0x4e3729, roughness: 0.9, flatShading: true });
    for (const lz of [-1.05, 1.05]) {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 5), capDark);
      chain.position.set(0.06, 2.04, lz);
      const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.12, 4), capDark);
      lCap.position.set(0.06, 1.9, lz);
      lCap.rotation.y = Math.PI / 4;
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.16), bulbMat);
      bulb.position.set(0.06, 1.76, lz);
      const lgt = new THREE.PointLight(0xffb55e, 0.4, 7.5, 1.6);
      lgt.position.set(0.06, 1.72, lz);
      this.lanterns.push({ light: lgt, bulbMat, baseIntensity: 0.35, nightIntensity: 5.5, ownerKey: `arch_${lz}` });
      arch.add(chain, lCap, bulb, lgt);
    }
    this.group.add(arch);

    // Stone Gateway Pillars entering Sunlit Town (framing z: 55..57 boulevard)
    const pStone = new THREE.MeshStandardMaterial({ color: 0xc2bdb2, roughness: 0.9, flatShading: true });
    const pTrim = new THREE.MeshStandardMaterial({ color: 0x918c81, roughness: 0.92, flatShading: true });
    for (const gz of [54 + off, 58 + off]) {
      const pw = this.terrain.gridToWorld(52 + off, gz);
      const py = this.terrain.getSurfaceY(52 + off, gz);
      const pg = new THREE.Group();
      pg.position.set(pw.wx, py, pw.wz);
      const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.32, 0.66), pTrim);
      pBase.position.y = 0.16;
      const pCol = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.45, 0.46), pStone);
      pCol.position.y = 0.98;
      pCol.castShadow = true;
      const pCap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, 0.62), pTrim);
      pCap.position.y = 1.78;
      const pOrb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), bulbMat);
      pOrb.position.y = 2.02;
      pg.add(pBase, pCol, pCap, pOrb);
      this.group.add(pg);
    }

    // Wooden Directional Trail Signs (strictly 1 tile outside path edges!)
    const trailSigns: { gx: number; gz: number; rotY: number }[] = [
      { gx: 27, gz: 41, rotY: 0 },            // Whispering Pine Woods entrance
      { gx: 60, gz: 91, rotY: 0 },            // Golden Coast beach ramp
      { gx: 83, gz: 53, rotY: Math.PI / 2 },  // Wildflower Meadow bridge
    ];
    for (const ts of trailSigns) {
      const cell = this.terrain.getCell(ts.gx + off, ts.gz + off);
      if (!cell || cell.noProp || cell.type === 'dirt') continue;
      const tw = this.terrain.gridToWorld(ts.gx + off, ts.gz + off);
      const ty = this.terrain.getSurfaceY(ts.gx + off, ts.gz + off);
      const sg = new THREE.Group();
      sg.position.set(tw.wx, ty, tw.wz);
      sg.rotation.y = ts.rotY;
      const sPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.14), archMat);
      sPost.position.y = 0.575;
      sPost.castShadow = true;
      const sArrow = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.08), capMat);
      sArrow.position.set(0.14, 0.96, 0.06);
      sArrow.castShadow = true;
      const sTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 3), capMat);
      sTip.rotation.z = -Math.PI / 2;
      sTip.position.set(0.56, 0.96, 0.06);
      sg.add(sPost, sArrow, sTip);
      this.group.add(sg);
    }
  }

  private buildFloraStall(anchor: GridCoord): void {
    const w0 = this.terrain.gridToWorld(anchor.gx, anchor.gz);
    const w1 = this.terrain.gridToWorld(anchor.gx + 1, anchor.gz + 1);
    const cx = (w0.wx + w1.wx) / 2;
    const cz = (w0.wz + w1.wz) / 2;
    const y = this.terrain.getSurfaceY(anchor.gx, anchor.gz);
    this.floraCenterWorld.set(cx, y, cz);

    const g = new THREE.Group();
    g.position.set(cx, y, cz);
    const woodMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0xb68452, roughness: 0.88, flatShading: true });
    const postMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0x7c5030, roughness: 0.9, flatShading: true });
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 1.1), woodMat);
    counter.position.set(0, 0.36, 0.15);
    counter.castShadow = true;
    counter.receiveShadow = true;
    g.add(counter);

    for (const sx of [-0.86, 0.86]) {
      for (const sz of [-0.45, 0.62]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.85, 0.11), postMat);
        post.position.set(sx, 0.925, sz);
        post.castShadow = true;
        g.add(post);
      }
    }
    // Sunny yellow & white striped awning
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf7cf52, roughness: 0.8, flatShading: true });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfffdf2, roughness: 0.82, flatShading: true });
    for (let i = 0; i < 6; i++) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.1, 1.48), i % 2 === 0 ? yellowMat : whiteMat);
      stripe.position.set(-0.875 + i * 0.35, 1.9, 0.1);
      stripe.rotation.x = 0.24;
      stripe.castShadow = true;
      g.add(stripe);
    }
    // Potted blooms on counter
    const potMat = new THREE.MeshStandardMaterial({ color: 0xc26e48, roughness: 0.85, flatShading: true });
    const bloomColors = [0xff88a8, 0xc39bf0, 0xffd15c, 0x7cd1a8];
    for (let i = 0; i < 4; i++) {
      const px = -0.66 + i * 0.44;
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.18, 6), potMat);
      pot.position.set(px, 0.81, 0.32);
      const flower = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.14, 0),
        new THREE.MeshStandardMaterial({ color: bloomColors[i], roughness: 0.72, flatShading: true }),
      );
      flower.position.set(px, 0.98, 0.32);
      g.add(pot, flower);
    }
    this.group.add(g);
  }

  private buildCafeTables(tiles: GridCoord[]): void {
    const woodMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0xc49562, roughness: 0.85, flatShading: true });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x6b472d, roughness: 0.9 });
    const clothMat = new THREE.MeshStandardMaterial({ color: 0xffd6de, roughness: 0.82 });
    const cupMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.4 });
    for (const tile of tiles) {
      const cell = this.terrain.getCell(tile.gx, tile.gz);
      if (cell) cell.blocked = true;
      const { wx, wz } = this.terrain.gridToWorld(tile.gx, tile.gz);
      const y = this.terrain.getSurfaceY(tile.gx, tile.gz);
      const g = new THREE.Group();
      g.position.set(wx, y, wz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.56, 6), legMat);
      leg.position.y = 0.28;
      leg.castShadow = true;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.07, 8), woodMat);
      top.position.y = 0.58;
      top.castShadow = true;
      top.receiveShadow = true;
      const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.02, 8), clothMat);
      cloth.position.y = 0.625;
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 6), cupMat);
      cup.position.set(0.12, 0.68, 0.04);
      g.add(leg, top, cloth, cup);
      this.group.add(g);
    }
  }

  private buildVillageSchool(anchor: GridCoord, flagpoleTile: GridCoord): void {
    const w0 = this.terrain.gridToWorld(anchor.gx, anchor.gz);
    const w1 = this.terrain.gridToWorld(anchor.gx + 2, anchor.gz + 1);
    const cx = (w0.wx + w1.wx) / 2;
    const cz = (w0.wz + w1.wz) / 2;
    const y = this.terrain.getSurfaceY(anchor.gx, anchor.gz);

    const g = new THREE.Group();
    g.position.set(cx, y, cz);
    this.schoolDoorWorld.set(cx, y, cz + 1.0);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xfff3dc, roughness: 0.85, flatShading: true });
    const brickMat = new THREE.MeshStandardMaterial({ color: 0xb95f4a, roughness: 0.9, flatShading: true });
    const roofMat = new THREE.MeshStandardMaterial({ map: texture('shingles'), color: 0xc94e43, roughness: 0.78, flatShading: true });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x6b452d, roughness: 0.88 });
    const bellMat = new THREE.MeshStandardMaterial({ color: 0xf4c95d, metalness: 0.5, roughness: 0.35 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.24, 1.98), brickMat);
    base.position.y = 0.12;
    base.receiveShadow = true;
    const walls = new THREE.Mesh(new THREE.BoxGeometry(2.88, 1.48, 1.8), wallMat);
    walls.position.y = 0.98;
    walls.castShadow = true;
    walls.receiveShadow = true;

    const roofShape = new THREE.Shape();
    roofShape.moveTo(-1.12, 0);
    roofShape.lineTo(1.12, 0);
    roofShape.lineTo(0, 0.95);
    roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 3.16, bevelEnabled: false });
    roofGeo.rotateY(Math.PI / 2);
    roofGeo.translate(-1.58, 0, 0);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 1.72;
    roof.castShadow = true;

    // Mini bell tower + clock face
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.72, 0.66), wallMat);
    tower.position.set(0, 2.75, 0);
    tower.castShadow = true;
    const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.52, 4), roofMat);
    towerRoof.rotation.y = Math.PI / 4;
    towerRoof.position.set(0, 3.36, 0);
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.18, 8), bellMat);
    bell.position.set(0, 2.66, 0.32);

    const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12), trimMat);
    clockRim.rotation.x = Math.PI / 2;
    clockRim.position.set(0, 1.48, 0.92);
    const clockFace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.09, 12),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe4a0, emissiveIntensity: 0.25 }),
    );
    clockFace.rotation.x = Math.PI / 2;
    clockFace.position.set(0, 1.48, 0.93);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.86, 0.08), trimMat);
    door.position.set(0, 0.56, 0.9);
    g.add(base, walls, roof, tower, towerRoof, bell, clockRim, clockFace, door);

    for (const sx of [-0.95, 0.95]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.08), this.glass);
      win.position.set(sx, 1.0, 0.9);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.06), trimMat);
      frame.position.set(sx, 1.0, 0.89);
      g.add(frame, win);
    }
    this.group.add(g);

    // Wooden flagpole beside the schoolyard
    const fCell = this.terrain.getCell(flagpoleTile.gx, flagpoleTile.gz);
    if (fCell) fCell.blocked = true;
    const fw = this.terrain.gridToWorld(flagpoleTile.gx, flagpoleTile.gz);
    const fy = this.terrain.getSurfaceY(flagpoleTile.gx, flagpoleTile.gz);
    const poleGroup = new THREE.Group();
    poleGroup.position.set(fw.wx, fy, fw.wz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 2.55, 6), trimMat);
    pole.position.y = 1.275;
    pole.castShadow = true;
    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.34, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xf4b942, roughness: 0.72 }),
    );
    flag.position.set(0.31, 2.26, 0);
    poleGroup.add(pole, flag);
    this.group.add(poleGroup);
  }

  private buildPublicLibrary(anchor: GridCoord, doorTile: GridCoord): void {
    const w0 = this.terrain.gridToWorld(anchor.gx, anchor.gz);
    const w1 = this.terrain.gridToWorld(anchor.gx + 2, anchor.gz + 1);
    const cx = (w0.wx + w1.wx) / 2;
    const cz = (w0.wz + w1.wz) / 2;
    const y = this.terrain.getSurfaceY(anchor.gx, anchor.gz);
    const dw = this.terrain.gridToWorld(doorTile.gx, doorTile.gz);
    this.libraryDoorWorld.set(dw.wx, y, dw.wz);

    const g = new THREE.Group();
    g.position.set(cx, y, cz);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xb7aa98, roughness: 0.9, flatShading: true });
    const timberMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0x6f4b32, roughness: 0.88, flatShading: true });
    const roofMat = new THREE.MeshStandardMaterial({ map: texture('shingles'), color: 0x3b6e6d, roughness: 0.8, flatShading: true });
    const bookMat = new THREE.MeshStandardMaterial({ color: 0xfff3d4, emissive: 0xffd27a, emissiveIntensity: 0.25 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.22, 1.96), stoneMat);
    base.position.y = 0.11;
    base.receiveShadow = true;
    const walls = new THREE.Mesh(new THREE.BoxGeometry(2.86, 1.56, 1.78), stoneMat);
    walls.position.y = 1.0;
    walls.castShadow = true;
    walls.receiveShadow = true;

    const roofShape = new THREE.Shape();
    roofShape.moveTo(-1.12, 0);
    roofShape.lineTo(1.12, 0);
    roofShape.lineTo(0, 0.88);
    roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 3.16, bevelEnabled: false });
    roofGeo.rotateY(Math.PI / 2);
    roofGeo.translate(-1.58, 0, 0);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 1.76;
    roof.castShadow = true;

    // Arched glowing windows + timber door + hanging book signboard
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.92, 0.09), timberMat);
    door.position.set(0, 0.58, 0.9);
    const signArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.45), timberMat);
    signArm.position.set(0.42, 1.48, 1.05);
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.08), bookMat);
    signBoard.position.set(0.42, 1.24, 1.22);
    g.add(base, walls, roof, door, signArm, signBoard);

    for (const sx of [-0.92, 0.92]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.68, 0.08), this.glass);
      win.position.set(sx, 1.02, 0.9);
      const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 10, 1, false, 0, Math.PI), this.glass);
      arch.rotation.z = Math.PI / 2;
      arch.rotation.y = Math.PI / 2;
      arch.position.set(sx, 1.36, 0.9);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.22), timberMat);
      box.position.set(sx, 0.62, 0.98);
      const bloom = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.14, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xff8ea6, roughness: 0.78 }),
      );
      bloom.position.set(sx, 0.74, 0.98);
      g.add(win, arch, box, bloom);
    }
    this.group.add(g);
  }

  private buildTownBench(tile: GridCoord, rotY: number): void {
    const cell = this.terrain.getCell(tile.gx, tile.gz);
    if (cell) cell.blocked = true;
    this.townBenchTiles.push(tile);
    const { wx, wz } = this.terrain.gridToWorld(tile.gx, tile.gz);
    const y = this.terrain.getSurfaceY(tile.gx, tile.gz);
    const g = new THREE.Group();
    g.position.set(wx, y, wz);
    g.rotation.y = rotY;
    const wood = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0xb8814c, roughness: 0.85, flatShading: true });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x5c4030, roughness: 0.9 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.09, 0.36), wood);
    seat.position.y = 0.32;
    seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.28, 0.08), wood);
    back.position.set(0, 0.52, -0.14);
    back.castShadow = true;
    for (const sx of [-0.34, 0.34]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.32), legMat);
      leg.position.set(sx, 0.16, 0);
      g.add(leg);
    }
    g.add(seat, back);
    this.group.add(g);
  }

  private buildTownAtmosphere({ coreOffset: off, planterTiles: planterCoords }: IslandLayout): void {
    const potGeo = new THREE.BoxGeometry(0.56, 0.34, 0.56);
    const potMat = new THREE.MeshStandardMaterial({ color: 0xb86e4b, roughness: 0.86, flatShading: true });
    const pots = new THREE.InstancedMesh(potGeo, potMat, planterCoords.length);
    pots.castShadow = true;
    pots.receiveShadow = true;

    const bloomGeo = new THREE.DodecahedronGeometry(0.18, 0);
    const bloomMat = new THREE.MeshStandardMaterial({ roughness: 0.72, flatShading: true });
    const blooms = new THREE.InstancedMesh(bloomGeo, bloomMat, planterCoords.length * 3);
    const dummy = new THREE.Object3D();
    const palette = [0xff8ea6, 0xffe066, 0xc3b1f0, 0xffb37a, 0x8ae0c0];
    let bIdx = 0;
    planterCoords.forEach(({ gx, gz }, idx) => {
      const cell = this.terrain.getCell(gx, gz);
      if (cell) cell.blocked = true;
      const w = this.terrain.gridToWorld(gx, gz);
      const y = this.terrain.getSurfaceY(gx, gz);
      dummy.position.set(w.wx, y + 0.17, w.wz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      pots.setMatrixAt(idx, dummy.matrix);
      for (let j = -1; j <= 1; j++) {
        dummy.position.set(w.wx + j * 0.15, y + 0.42, w.wz + (j === 0 ? 0.08 : -0.06));
        dummy.scale.set(0.95, 0.85, 0.95);
        dummy.updateMatrix();
        blooms.setMatrixAt(bIdx, dummy.matrix);
        blooms.setColorAt(bIdx, new THREE.Color(palette[(idx + j + 5) % palette.length]));
        bIdx++;
      }
    });
    pots.instanceMatrix.needsUpdate = true;
    blooms.instanceMatrix.needsUpdate = true;
    if (blooms.instanceColor) blooms.instanceColor.needsUpdate = true;
    this.group.add(pots, blooms);

    // Warm overhead String Lights spanning across the Town main avenue (high y=2.55, zero blocking!)
    const bulbGeo = new THREE.SphereGeometry(0.065, 6, 5);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe89e });
    const stringXs = [53, 61, 65, 78];
    const stringBulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, stringXs.length * 6);
    const wireMat = new THREE.LineBasicMaterial({ color: 0x4d3a2c });
    let sIdx = 0;
    for (const gx of stringXs) {
      const wN = this.terrain.gridToWorld(gx + off, 54 + off);
      const wS = this.terrain.gridToWorld(gx + off, 58 + off);
      const y = this.terrain.getSurfaceY(gx + off, 54 + off) + 2.55;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6;
        const z = THREE.MathUtils.lerp(wN.wz, wS.wz, t);
        const sag = Math.sin(t * Math.PI) * 0.35;
        pts.push(new THREE.Vector3(wN.wx, y - sag, z));
        if (i < 6 && i > 0) {
          dummy.position.set(wN.wx, y - sag - 0.06, z);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          stringBulbs.setMatrixAt(sIdx++, dummy.matrix);
        }
      }
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat);
      this.group.add(line);
    }
    stringBulbs.count = sIdx;
    stringBulbs.instanceMatrix.needsUpdate = true;
    this.group.add(stringBulbs);
  }

  private buildStoneFountain(tile: GridCoord): void {
    const cell = this.terrain.getCell(tile.gx, tile.gz);
    if (cell) cell.blocked = true;
    const { wx, wz } = this.terrain.gridToWorld(tile.gx, tile.gz);
    const y = this.terrain.getSurfaceY(tile.gx, tile.gz);
    const g = new THREE.Group();
    g.position.set(wx, y, wz);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xbcb8ad, roughness: 0.9, flatShading: true });
    const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x8f8b80, roughness: 0.92, flatShading: true });
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x62c4e8,
      emissive: 0x1c698a,
      emissiveIntensity: 0.25,
      roughness: 0.22,
      transparent: true,
      opacity: 0.88,
    });

    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.82, 0.36, 10), stoneMat);
    basin.position.y = 0.18;
    basin.castShadow = true;
    basin.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.085, 6, 12), darkStoneMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.36;
    const waterDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.05, 10), waterMat);
    waterDisk.position.y = 0.33;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.68, 8), darkStoneMat);
    pillar.position.y = 0.56;
    pillar.castShadow = true;
    const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.18, 0.18, 8), stoneMat);
    topBowl.position.y = 0.86;
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.56, 6), waterMat);
    spout.position.y = 1.08;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.24, 16),
      new THREE.MeshBasicMaterial({ color: 0xe6faff, transparent: true, opacity: 0.7, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.365;

    this.fountainSpoutMesh = spout;
    this.fountainRingMesh = ring;
    g.add(basin, rim, waterDisk, pillar, topBowl, spout, ring);
    this.group.add(g);
  }

  private buildMiniNpc(colorShirt: number, colorHat: number, colorSkin: number): THREE.Group {
    const npc = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.22, 0.28, 4, 8),
      new THREE.MeshStandardMaterial({ color: colorShirt, roughness: 0.82, flatShading: true }),
    );
    body.position.y = 0.38;
    body.castShadow = true;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.27, 10, 8),
      new THREE.MeshStandardMaterial({ color: colorSkin, roughness: 0.8, flatShading: true }),
    );
    head.position.y = 0.84;
    head.castShadow = true;
    const hat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.31, 0.16, 8),
      new THREE.MeshStandardMaterial({ color: colorHat, roughness: 0.82, flatShading: true }),
    );
    hat.position.y = 1.08;
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x2b1e16 });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
    eyeL.position.set(-0.09, 0.86, 0.24);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.09;
    groundShadow(npc,.86,.74);
    npc.add(body, head, hat, eyeL, eyeR);
    return npc;
  }

  private buildBlacksmithForge(anchor: GridCoord, bramTile: GridCoord): void {
    const w0 = this.terrain.gridToWorld(anchor.gx, anchor.gz);
    const w1 = this.terrain.gridToWorld(anchor.gx + 1, anchor.gz + 1);
    const cx = (w0.wx + w1.wx) / 2;
    const cz = (w0.wz + w1.wz) / 2;
    const y = this.terrain.getSurfaceY(anchor.gx, anchor.gz);
    this.blacksmithCenterWorld.set(cx + 0.3, y, cz + 0.7);

    const g = new THREE.Group();
    g.position.set(cx, y, cz);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5c5855, roughness: 0.92, flatShading: true });
    const roofMat = new THREE.MeshStandardMaterial({ map: texture('shingles'), color: 0x754f44, roughness: 0.86, flatShading: true });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.45, metalness: 0.6, flatShading: true });
    const flameMat = new THREE.MeshStandardMaterial({
      color: 0xffa83d,
      emissive: 0xff5a1f,
      emissiveIntensity: 1.5,
      roughness: 0.3,
    });

    const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.15, 1.38), stoneMat);
    hearth.position.set(0, 0.575, -0.15);
    hearth.castShadow = true;
    hearth.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.22, 1.75), roofMat);
    roof.position.set(0, 1.24, -0.1);
    roof.castShadow = true;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.35, 0.55), stoneMat);
    chimney.position.set(-0.52, 1.78, -0.45);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(.69,.14,.69),roofMat);
    trim.position.set(-.52,2.42,-.45);
    const beamMat = new THREE.MeshStandardMaterial({map:texture('planks'),color:0xb8774d,roughness:.9});
    g.add(trim);
    for (const x of [-.84,.84]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(.135,1.14,.14),beamMat);
      beam.position.set(x,.57,.55);
      g.add(beam);
    }
    chimney.castShadow = true;
    this.forgeChimneyWorld.set(cx - 0.52, y + 2.55, cz - 0.45);

    const fireOpening = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.58, 0.2),
      new THREE.MeshBasicMaterial({ color: 0x1c1412 }),
    );
    fireOpening.position.set(-0.15, 0.42, 0.5);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.48, 6), flameMat);
    flame.position.set(-0.15, 0.38, 0.56);
    this.forgeFlameMesh = flame;

    const light = new THREE.PointLight(0xff8e3c, 2.5, 7, 1.6);
    light.position.set(-0.15, 0.72, 1.0);
    this.forgeLight = light;

    // Iron Anvil in front-right
    const anvilBase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.38), ironMat);
    anvilBase.position.set(0.68, 0.14, 0.72);
    anvilBase.castShadow = true;
    const anvilTop = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.2, 0.32), ironMat);
    anvilTop.position.set(0.68, 0.36, 0.72);
    anvilTop.castShadow = true;

    g.add(hearth, roof, chimney, fireOpening, flame, light, anvilBase, anvilTop);
    this.group.add(g);

    // Chibi Blacksmith NPC Bram
    const bramCell = this.terrain.getCell(bramTile.gx, bramTile.gz);
    if (bramCell) bramCell.blocked = true;
    const bp = this.terrain.gridToWorld(bramTile.gx, bramTile.gz);
    const bram = this.buildMiniNpc(0x453b38, 0x8f4e32, 0xe8bc96);
    bram.position.set(bp.wx, this.terrain.getSurfaceY(bramTile.gx, bramTile.gz), bp.wz);
    bram.rotation.y = -0.35;
    this.bramNpc = bram;
    this.group.add(bram);
  }

  private buildCozyCafe(anchor: GridCoord, noraTile: GridCoord): void {
    const w0 = this.terrain.gridToWorld(anchor.gx, anchor.gz);
    const w1 = this.terrain.gridToWorld(anchor.gx + 1, anchor.gz + 1);
    const cx = (w0.wx + w1.wx) / 2;
    const cz = (w0.wz + w1.wz) / 2;
    const y = this.terrain.getSurfaceY(anchor.gx, anchor.gz);
    this.cafeCenterWorld.set(cx + 0.35, y, cz + 0.8);

    const g = new THREE.Group();
    g.position.set(cx, y, cz);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xfff3e0, roughness: 0.86, flatShading: true });
    const woodMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0x8f5d3b, roughness: 0.85, flatShading: true });
    const awningA = new THREE.MeshStandardMaterial({ color: 0xe37c8b, roughness: 0.78, flatShading: true });
    const awningB = new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.82, flatShading: true });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.88, 1.32, 1.48), wallMat);
    body.position.set(0, 0.66, -0.1);
    body.castShadow = true;
    body.receiveShadow = true;
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.56, 0.45), woodMat);
    counter.position.set(0, 0.28, 0.72);
    counter.castShadow = true;

    const top = new THREE.Mesh(new THREE.BoxGeometry(2.24,.23,1.86),
      new THREE.MeshStandardMaterial({color:0xca6556,map:texture('shingles'),roughness:.89}));
    top.position.set(0,1.43,-.12);
    top.castShadow = true;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.47,.52,.065),this.glass);
    glass.position.set(0,.9,.65);
    g.add(top,glass);
    dressFacade(g,.49,.63,.69);

    // Striped rose & cream café awning
    for (let i = 0; i < 5; i++) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.14, 0.96),
        i % 2 === 0 ? awningA : awningB,
      );
      stripe.position.set(-0.8 + i * 0.4, 1.36, 0.55);
      stripe.rotation.x = 0.26;
      stripe.castShadow = true;
      g.add(stripe);
    }

    // Little ceramic espresso cup on counter
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.06, 0.14, 8),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }),
    );
    cup.position.set(-0.35, 0.63, 0.72);

    // Outdoor small café table with chair
    const tblTop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 10), awningB);
    tblTop.position.set(-0.65, 0.46, 1.35);
    tblTop.castShadow = true;
    const tblLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.44, 6), woodMat);
    tblLeg.position.set(-0.65, 0.22, 1.35);

    g.add(body, counter, cup, tblTop, tblLeg);
    this.group.add(g);

    // Chibi Café NPC Nora
    const noraCell = this.terrain.getCell(noraTile.gx, noraTile.gz);
    if (noraCell) noraCell.blocked = true;
    const np = this.terrain.gridToWorld(noraTile.gx, noraTile.gz);
    const nora = this.buildMiniNpc(0xe37c8b, 0xfff0d4, 0xf6d3b6);
    nora.position.set(np.wx, this.terrain.getSurfaceY(noraTile.gx, noraTile.gz), np.wz);
    nora.rotation.y = 0.25;
    this.noraNpc = nora;
    this.group.add(nora);
  }

  private buildTownStreetlamp(tile: GridCoord): void {
    const cell = this.terrain.getCell(tile.gx, tile.gz);
    if (cell) cell.blocked = true;
    const { wx, wz } = this.terrain.gridToWorld(tile.gx, tile.gz);
    const y = this.terrain.getSurfaceY(tile.gx, tile.gz);
    const lamp = this.createLanternMesh(`streetlamp_${tile.gx},${tile.gz}`);
    lamp.position.set(wx, y, wz);
    this.group.add(lamp);
  }

  private buildCaveEntrance(anchor: GridCoord, doorTile: GridCoord): void {
    const cWorld = this.terrain.gridToWorld(anchor.gx, anchor.gz);
    const dWorld = this.terrain.gridToWorld(doorTile.gx, doorTile.gz);
    const y = this.terrain.getSurfaceY(doorTile.gx, doorTile.gz);
    this.caveDoorWorld.set(dWorld.wx, y, dWorld.wz);

    const g = new THREE.Group();
    g.position.set(cWorld.wx, y, cWorld.wz + 0.15);

    const rockMat = new THREE.MeshStandardMaterial({ color: 0x62666e, roughness: 0.96, flatShading: true });
    const darkRockMat = new THREE.MeshStandardMaterial({ color: 0x454952, roughness: 0.96, flatShading: true });
    const beamMat = new THREE.MeshStandardMaterial({ color: 0x7c5030, roughness: 0.88, flatShading: true });
    const portalMat = new THREE.MeshBasicMaterial({ color: 0x10131a });

    // Rocky mound flanking the cave mouth
    const moundL = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), rockMat);
    moundL.position.set(-1.18, 0.9, -0.15);
    moundL.scale.set(0.95, 1.25, 0.85);
    moundL.castShadow = true;
    const moundR = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), rockMat);
    moundR.position.set(1.18, 0.9, -0.15);
    moundR.scale.set(0.95, 1.25, 0.85);
    moundR.castShadow = true;
    const moundTop = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), darkRockMat);
    moundTop.position.set(0, 2.05, -0.35);
    moundTop.scale.set(1.65, 0.82, 0.85);
    moundTop.castShadow = true;

    // Dark recessed cave portal
    const portal = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.65, 0.45), portalMat);
    portal.position.set(0, 0.82, 0.25);

    // Timber support beams
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.85, 0.22), beamMat);
    postL.position.set(-0.78, 0.92, 0.56);
    postL.castShadow = true;
    const postR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.85, 0.22), beamMat);
    postR.position.set(0.78, 0.92, 0.56);
    postR.castShadow = true;
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.24, 0.28), beamMat);
    crossBeam.position.set(0, 1.86, 0.56);
    crossBeam.castShadow = true;

    // 2 Flickering warm cave lanterns
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xffe494,
      emissive: 0xffa63d,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    for (const sx of [-0.95, 0.95]) {
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.2), bulbMat);
      bulb.position.set(sx, 1.48, 0.72);
      const lgt = new THREE.PointLight(0xffa94d, 2.8, 6.5, 1.5);
      lgt.position.set(sx, 1.5, 0.85);
      this.caveLanternLights.push(lgt);
      g.add(bulb, lgt);
    }

    g.add(moundL, moundR, moundTop, portal, postL, postR, crossBeam);
    this.group.add(g);
  }

  private buildTownMuseum(anchor: GridCoord, doorTile: GridCoord): void {
    const w0 = this.terrain.gridToWorld(anchor.gx, anchor.gz);
    const w1 = this.terrain.gridToWorld(anchor.gx + 2, anchor.gz + 1);
    const cx = (w0.wx + w1.wx) / 2;
    const cz = (w0.wz + w1.wz) / 2;
    const y = this.terrain.getSurfaceY(doorTile.gx, doorTile.gz);
    const dw = this.terrain.gridToWorld(doorTile.gx, doorTile.gz);
    this.museumDoorWorld.set(dw.wx, y, dw.wz);

    const g = new THREE.Group();
    g.position.set(cx, y, cz);

    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xfaf5eb, roughness: 0.55, flatShading: true });
    const trimMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0xd9cfc0, roughness: 0.65, flatShading: true });
    const domeMat = new THREE.MeshStandardMaterial({ color: 0x4ba3a8, roughness: 0.42, flatShading: true });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x6b452c, roughness: 0.85 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.95, 1.55, 1.95), marbleMat);
    body.position.y = 0.775;
    body.castShadow = true;
    body.receiveShadow = true;
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.22, 2.35), trimMat);
    base.position.y = 0.11;
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.22, 2.25), trimMat);
    cornice.position.y = 1.62;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.05, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      domeMat,
    );
    dome.position.y = 1.72;
    dome.castShadow = true;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 6), new THREE.MeshStandardMaterial({ color: 0xf2c94c, metalness: 0.6, roughness: 0.35 }));
    spire.position.y = 2.92;

    // 4 Front marble columns
    const colGeo = new THREE.CylinderGeometry(0.11, 0.13, 1.48, 8);
    for (const sx of [-1.15, -0.52, 0.52, 1.15]) {
      const col = new THREE.Mesh(colGeo, marbleMat);
      col.position.set(sx, 0.82, 1.05);
      col.castShadow = true;
      g.add(col);
    }
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.05, 0.1), doorMat);
    door.position.set(0, 0.55, 0.99);

    g.add(base, body, cornice, dome, spire, door);
    this.group.add(g);
  }

  private buildGreenhouse({ x0, z0, x1, z1 }: ZoneRect): void {
    const w0 = this.terrain.gridToWorld(x0, z0);
    const w1 = this.terrain.gridToWorld(x1, z1);
    const cx = (w0.wx + w1.wx) / 2;
    const cz = (w0.wz + w1.wz) / 2;
    const y = this.terrain.getSurfaceY(x0, z0);

    const g = new THREE.Group();
    g.position.set(cx, y, cz);
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xbef2f5,
      transparent: true,
      opacity: 0.32,
      roughness: 0.12,
      depthWrite: false,
    });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x8f5b38, roughness: 0.84, flatShading: true });

    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 3.2), glassMat);
    roof.position.y = 2.05;
    g.add(roof);
    for (const [px, pz] of [[-1.55, -1.55], [1.55, -1.55], [-1.55, 1.55], [1.55, 1.55]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.1, 0.14), frameMat);
      post.position.set(px, 1.05, pz);
      post.castShadow = true;
      g.add(post);
    }
    for (const pz of [-1.55, 0, 1.55]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.12, 0.12), frameMat);
      beam.position.set(0, 2.08, pz);
      g.add(beam);
    }
    g.visible = false;
    this.greenhouseGroup = g;
    this.group.add(g);
  }

  private buildPierBoats(tile: GridCoord): void {
    const bw = this.terrain.gridToWorld(tile.gx, tile.gz);
    this.pierBoatWorld.set(bw.wx, 0.0, bw.wz);

    // Broken weathered rowboat
    const broken = buildBoat(false);
    broken.position.set(bw.wx, .02, bw.wz+.35);
    broken.rotation.z = .12;
    this.brokenBoatGroup = broken;
    this.group.add(broken);
    const repaired = buildBoat(true);
    repaired.position.set(bw.wx, .06, bw.wz+.35);
    repaired.visible = false;
    this.repairedBoatGroup = repaired;
    this.group.add(repaired);
  }

  private buildFixedBench(tile: GridCoord): void {
    const cell = this.terrain.getCell(tile.gx, tile.gz);
    if (cell) cell.blocked = true;
    const { wx, wz } = this.terrain.gridToWorld(tile.gx, tile.gz);
    const baseY = this.terrain.getSurfaceY(tile.gx, tile.gz);
    const bench = this.createBenchMesh();
    bench.position.set(wx, baseY, wz);
    this.group.add(bench);
  }

  private buildWaterfall(rect: { x0: number; z0: number; x1: number; z1: number }): void {
    const w0 = this.terrain.gridToWorld(rect.x0, rect.z0);
    const w1 = this.terrain.gridToWorld(rect.x1, rect.z0);
    const cx = (w0.wx + w1.wx) / 2;
    const zTop = w0.wz - 0.3;
    const mat = new THREE.MeshBasicMaterial({
      color: 0x8be0ff,
      transparent: true,
      opacity: 0.82,
    });
    const foamMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.7,
    });

    // Vertical cascading water curtain from elevation 3 cliff lip down to river
    const curtain = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.9, 0.35), mat);
    curtain.position.set(cx, 0.72, zTop);
    this.group.add(curtain);

    for (let i = 0; i < 6; i++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.42), foamMat);
      const sx = cx - 1.1 + i * 0.44;
      strip.position.set(sx, 1.4 - (i % 3) * 0.45, zTop + 0.08);
      this.group.add(strip);
      this.waterfallStrips.push({ mesh: strip, baseY: 1.55, phase: i * 0.55 });
    }
    this.waterfallSplashOrigin.set(cx, 0.06, zTop + 0.5);
  }

  private buildKoiLilyPads(rect: { x0: number; z0: number; x1: number; z1: number }): void {
    const padMat = new THREE.MeshStandardMaterial({ color: 0x5ca856, roughness: 0.78, flatShading: true });
    const bloomMat = new THREE.MeshStandardMaterial({ color: 0xffa6c4, roughness: 0.7 });
    const spots: [number, number, boolean][] = [
      [rect.x0 + 1, rect.z0 + 1, true],
      [rect.x1 - 1, rect.z0 + 2, false],
      [rect.x0 + 2, rect.z1 - 1, true],
      [rect.x1 - 2, rect.z1 - 1, false],
    ];
    for (const [gx, gz, hasBloom] of spots) {
      const { wx, wz } = this.terrain.gridToWorld(gx, gz);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 8), padMat);
      pad.position.set(wx, -0.02, wz);
      this.group.add(pad);
      if (hasBloom) {
        const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), bloomMat);
        b.position.set(wx + 0.04, 0.06, wz);
        this.group.add(b);
      }
    }
  }

  private buildFastTravelSignpost(sp: FastTravelSignpost): void {
    const cell = this.terrain.getCell(sp.tile.gx, sp.tile.gz);
    if (cell) cell.blocked = true;
    const { wx, wz } = this.terrain.gridToWorld(sp.tile.gx, sp.tile.gz);
    const baseY = this.terrain.getSurfaceY(sp.tile.gx, sp.tile.gz);

    const g = new THREE.Group();
    g.position.set(wx, baseY, wz);
    const postMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0x734a2e, roughness: 0.9, flatShading: true });
    const boardMat = new THREE.MeshStandardMaterial({ color: 0xd9a76c, roughness: 0.84, flatShading: true });
    const pinMat = new THREE.MeshStandardMaterial({ color: 0x67c8f0, emissive: 0x4db0e8, emissiveIntensity: 0.55 });

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 1.25, 6), postMat);
    post.position.y = 0.62;
    post.castShadow = true;
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.22, 0.08), boardMat);
    b1.position.set(0.14, 1.0, 0.04);
    b1.rotation.z = 0.04;
    b1.castShadow = true;
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.2, 0.08), boardMat);
    b2.position.set(-0.12, 0.72, 0.04);
    b2.rotation.z = -0.05;
    b2.castShadow = true;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), pinMat);
    orb.position.y = 1.38;

    g.add(post, b1, b2, orb);
    this.group.add(g);
  }

  private buildClouds(): void {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xfffaf2,
      roughness: 0.95,
      flatShading: true,
      transparent: true,
      opacity: 0.92,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x26384d,
      transparent: true,
      opacity: 0.085,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const shadowGeo = new THREE.CircleGeometry(2.6, 16);
    shadowGeo.rotateX(-Math.PI / 2);

    for (let i = 0; i < 8; i++) {
      const g = new THREE.Group();
      const puffs = 3 + (i % 2);
      for (let p = 0; p < puffs; p++) {
        const w = 1.6 + ((p + i) % 3) * 0.6;
        const h = 0.65 + (p === 1 ? 0.35 : 0);
        const d = 1.3 + ((p * 2 + i) % 2) * 0.5;
        const block = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cloudMat);
        block.position.set((p - 1) * 1.15, p === 1 ? 0.25 : 0, (p % 2 === 0 ? 0.25 : -0.25));
        g.add(block);
      }
      const x = -50 + (i / 8) * 100 + (Math.random() - 0.5) * 6;
      const y = 14.8 + (i % 3) * 1.8;
      const z = -42 + (i % 4) * 24 + (Math.random() - 0.5) * 5;
      g.position.set(x, y, z);
      this.group.add(g);

      // Soft dappled drifting cloud shadow gliding across the meadow below
      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.position.set(x + 1.5, 0.585, z + 1.2);
      const sx = 1.0 + (i % 3) * 0.22;
      shadow.scale.set(sx, 1, 0.78);
      this.group.add(shadow);

      this.clouds.push({ group: g, shadow, speed: 0.65 + (i % 3) * 0.24, baseY: y, phase: i * 0.9 });
    }
  }

  public placeDecor(gx: number, gz: number, kind: DecorKind, animate = true): void {
    const key = `${gx},${gz}`;
    if (this.placedDecorMap.has(key)) return;
    const cell = this.terrain.getCell(gx, gz);
    if (!cell) return;

    const { wx, wz } = this.terrain.gridToWorld(gx, gz);
    const baseY = this.terrain.getSurfaceY(gx, gz);

    let mesh: THREE.Group;
    switch (kind) {
      case 'fence': mesh = this.createFenceMesh(gx, gz); break;
      case 'path': mesh = this.createPathMesh(); break;
      case 'flowerBed': mesh = this.createFlowerBedMesh(); break;
      case 'bench': mesh = this.createBenchMesh(); break;
      case 'lantern': mesh = this.createLanternMesh(key); break;
    }
    mesh.position.set(wx, baseY, wz);

    if (DECOR_DEFS[kind].blocksWalking) {
      cell.blocked = true;
    }

    this.decorGroup.add(mesh);
    this.placedDecorMap.set(key, { kind, mesh });

    if (kind === 'fence') {
      this.refreshNeighborFences(gx, gz);
    }

    if (animate) {
      mesh.scale.set(0.1, 0.1, 0.1);
      this.bounceAnims.push({ obj: mesh, progress: 0 });
    }
  }

  /** Removes placed outdoor decor, clears blocked flag & lantern entry, refreshes adjacent fences, and returns kind. */
  public removeDecor(gx: number, gz: number): DecorKind | null {
    const key = `${gx},${gz}`;
    const entry = this.placedDecorMap.get(key);
    if (!entry) return null;

    this.decorGroup.remove(entry.mesh);
    this.placedDecorMap.delete(key);

    const cell = this.terrain.getCell(gx, gz);
    if (cell && DECOR_DEFS[entry.kind].blocksWalking) {
      cell.blocked = false;
    }

    if (entry.kind === 'lantern') {
      const idx = this.lanterns.findIndex((l) => l.ownerKey === key);
      if (idx !== -1) this.lanterns.splice(idx, 1);
    }

    if (entry.kind === 'fence') {
      this.refreshNeighborFences(gx, gz);
    }

    return entry.kind;
  }

  private isFenceAt(gx: number, gz: number): boolean {
    return this.placedDecorMap.get(`${gx},${gz}`)?.kind === 'fence';
  }

  private refreshNeighborFences(gx: number, gz: number): void {
    const coords = [
      [gx, gz - 1],
      [gx, gz + 1],
      [gx - 1, gz],
      [gx + 1, gz],
    ];
    for (const [nx, nz] of coords) {
      const k = `${nx},${nz}`;
      const existing = this.placedDecorMap.get(k);
      if (!existing || existing.kind !== 'fence') continue;
      const pos = existing.mesh.position.clone();
      this.decorGroup.remove(existing.mesh);
      const rebuilt = this.createFenceMesh(nx, nz);
      rebuilt.position.copy(pos);
      this.decorGroup.add(rebuilt);
      existing.mesh = rebuilt;
    }
  }

  private createFenceMesh(gx: number, gz: number): THREE.Group {
    const g = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0xa47148, roughness: 0.88, flatShading: true });
    const railMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0xc29062, roughness: 0.86, flatShading: true });

    const n = this.isFenceAt(gx, gz - 1);
    const s = this.isFenceAt(gx, gz + 1);
    const w = this.isFenceAt(gx - 1, gz);
    const e = this.isFenceAt(gx + 1, gz);
    const hasAny = n || s || w || e;

    groundShadow(g,1.19,.62);
    // Central sturdy post
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.16), postMat);
    post.position.y = 0.36;
    post.castShadow = true;
    post.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.2), railMat);
    cap.position.y = 0.73;
    g.add(post, cap);

    // If isolated, draw cozy default east-west fence section with side posts
    if (!hasAny) {
      for (const ox of [-0.36, 0.36]) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.66, 0.13), postMat);
        sp.position.set(ox, 0.33, 0);
        sp.castShadow = true;
        g.add(sp);
      }
      for (const ry of [0.24, 0.48]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.09, 0.07), railMat);
        rail.position.set(0, ry, 0);
        rail.castShadow = true;
        g.add(rail);
      }
      return g;
    }

    // Auto-connecting rails extending to each adjacent fence neighbor
    const addArm = (dx: number, dz: number): void => {
      for (const ry of [0.24, 0.48]) {
        const isX = dx !== 0;
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(isX ? 0.54 : 0.07, 0.09, isX ? 0.07 : 0.54),
          railMat,
        );
        rail.position.set(dx * 0.27, ry, dz * 0.27);
        rail.castShadow = true;
        rail.receiveShadow = true;
        g.add(rail);
      }
    };
    if (n) addArm(0, -1);
    if (s) addArm(0, 1);
    if (w) addArm(-1, 0);
    if (e) addArm(1, 0);

    return g;
  }

  private createPathMesh(): THREE.Group {
    const g = new THREE.Group();
    const stoneA = new THREE.MeshStandardMaterial({ color: 0xcfc9bc, roughness: 0.9, flatShading: true });
    const stoneB = new THREE.MeshStandardMaterial({ color: 0xbcb5a6, roughness: 0.92, flatShading: true });

    const stones: [number, number, number, number, THREE.Material][] = [
      [-0.2, -0.18, 0.24, 0.2, stoneA],
      [0.2, -0.14, 0.2, 0.16, stoneB],
      [-0.08, 0.2, 0.26, 0.18, stoneB],
      [0.24, 0.22, 0.16, 0.15, stoneA],
    ];
    for (const [ox, oz, sx, sz, mat] of stones) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(sx, sx * 1.08, 0.07, 12), mat);
      s.position.set(ox, 0.035, oz);
      s.scale.set(1, 1, sz / sx);
      s.receiveShadow = true;
      g.add(s);
    }
    return g;
  }

  private createFlowerBedMesh(): THREE.Group {
    const g = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0xa47148, roughness: 0.88, flatShading: true });
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x6b4527, roughness: 0.95 });
    const colors = [0xff8fab, 0xffe066, 0xc3b1f0, 0xffffff];
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x63b256, roughness: 0.82, flatShading: true });

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.18, 0.82), woodMat);
    box.position.y = 0.09;
    box.castShadow = true;
    box.receiveShadow = true;
    g.add(box);

    const soil = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.7), soilMat);
    soil.position.y = 0.17;
    soil.receiveShadow = true;
    g.add(soil);

    const positions: [number, number][] = [
      [-0.22, -0.18], [0.22, -0.16], [-0.18, 0.18], [0.2, 0.18], [0, 0],
    ];
    positions.forEach(([ox, oz], idx) => {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), leafMat);
      tuft.scale.set(1.1, 0.65, 1.1);
      tuft.position.set(ox, 0.22, oz);
      const bloom = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.095, 0),
        new THREE.MeshStandardMaterial({ color: colors[idx % colors.length], roughness: 0.7, flatShading: true }),
      );
      bloom.position.set(ox, 0.31, oz);
      bloom.castShadow = true;
      g.add(tuft, bloom);
    });
    return g;
  }

  private createBenchMesh(): THREE.Group {
    const g = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0xb98251, roughness: 0.84, flatShading: true });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x5c4030, roughness: 0.8, flatShading: true });

    for (const sx of [-0.32, 0.32]) {
      const legF = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.3, 0.09), legMat);
      legF.position.set(sx, 0.15, 0.18);
      legF.castShadow = true;
      const legB = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.68, 0.09), legMat);
      legB.position.set(sx, 0.34, -0.18);
      legB.castShadow = true;
      g.add(legF, legB);
    }

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.07, 0.44), woodMat);
    seat.position.set(0, 0.3, 0.02);
    seat.castShadow = true;
    seat.receiveShadow = true;
    g.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.07), woodMat);
    back.position.set(0, 0.56, -0.18);
    back.castShadow = true;
    back.receiveShadow = true;
    g.add(back);

    return g;
  }

  private createLanternMesh(ownerKey: string): THREE.Group {
    const g = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0x6f4a2e, roughness: 0.88, flatShading: true });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x4d3a2c, roughness: 0.72, flatShading: true });

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.32), roofMat);
    base.position.y = 0.06;
    base.castShadow = true;
    base.receiveShadow = true;

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 1.05, 6), woodMat);
    post.position.y = 0.6;
    post.castShadow = true;

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.06), woodMat);
    arm.position.set(0.14, 1.08, 0);
    arm.castShadow = true;

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.12, 6), roofMat);
    cap.position.set(0.28, 0.99, 0);

    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff2c2,
      emissive: 0xffb347,
      emissiveIntensity: THREE.MathUtils.lerp(0.35, 2.5, this.currentTwilightFactor),
      roughness: 0.25,
    });
    const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.125, 0), bulbMat);
    bulb.position.set(0.28, 0.86, 0);

    const light = new THREE.PointLight(
      0xffbe66,
      THREE.MathUtils.lerp(0.3, 6.2, this.currentTwilightFactor),
      8.5,
      1.45,
    );
    light.position.set(0.28, 0.86, 0);

    this.lanterns.push({
      light,
      bulbMat,
      baseIntensity: 0.3,
      nightIntensity: 6.2,
      ownerKey,
    });

    g.add(base, post, arm, cap, bulb, light);
    return g;
  }

  public serializeDecors(): PlacedDecor[] {
    const out: PlacedDecor[] = [];
    for (const [key, val] of this.placedDecorMap.entries()) {
      const [gx, gz] = key.split(',').map(Number);
      out.push({ gx, gz, kind: val.kind });
    }
    return out;
  }

  private lightFocus = new THREE.Vector3(Infinity,0,0);
  private lightCount = -1;
  private lightPos = new THREE.Vector3();

  // Keep a fixed point-light budget. Distant fixtures still glow via emissive glass.
  private updateLights(focus: THREE.Vector3) {
    if (focus.distanceToSquared(this.lightFocus)<2 && this.lightCount===this.lanterns.length) return;
    this.lightFocus.copy(focus);
    this.lightCount = this.lanterns.length;
    const lights: { light:THREE.PointLight; distance:number }[] = [];
    this.group.traverse(obj => {
      if (!(obj instanceof THREE.PointLight)) return;
      obj.visible = false;
      for (let parent=obj.parent;parent && parent!==this.group;parent=parent.parent) {
        if (!parent.visible) return;
      }
      lights.push({ light:obj, distance:obj.getWorldPosition(this.lightPos).distanceToSquared(focus) });
    });
    lights.sort((a,b)=>a.distance-b.distance);
    for(const entry of lights.slice(0,4)) entry.light.visible = true;
  }

  public update(dt: number, elapsed: number, focus: THREE.Vector3): void {
    this.updateLights(focus);
    this.wind.value = elapsed;

    if (this.binLidAnim > 0) {
      this.binLidAnim = Math.max(0, this.binLidAnim - dt * 2.4);
      const wave = Math.sin(this.binLidAnim * Math.PI);
      this.binLidPivot.rotation.x = -wave * 1.05;
      const sy = 1 + wave * 0.14;
      const sxz = 1 - wave * 0.06;
      this.binBody.scale.set(sxz, sy, sxz);
    } else {
      this.binLidPivot.rotation.x = 0;
      this.binBody.scale.set(1, 1, 1);
    }

    for (let i = this.bounceAnims.length - 1; i >= 0; i--) {
      const a = this.bounceAnims[i];
      a.progress = Math.min(1, a.progress + dt * 5.0);
      const p = a.progress;
      const s = 1 + Math.sin(p * Math.PI) * 0.25 * (1 - p);
      const scale = p < 1 ? Math.min(1.22, p * 1.35 * s) : 1;
      a.obj.scale.set(scale, scale, scale);
      if (p >= 1) {
        a.obj.scale.set(1, 1, 1);
        this.bounceAnims.splice(i, 1);
      }
    }

    // Flickering warm Plaza Campfire
    if (this.campfireFlameMesh && this.campfireLight) {
      const flick = Math.sin(elapsed * 11.2) * 0.14 + Math.cos(elapsed * 17.5) * 0.08;
      this.campfireFlameMesh.scale.set(1 + flick * 0.35, 1 + flick, 1 + flick * 0.35);
      const baseInt = THREE.MathUtils.lerp(1.4, 7.2, this.currentTwilightFactor);
      this.campfireLight.intensity = baseInt + flick * 1.4;
    }

    // Animated Town Stone Fountain spout & ring ripple
    if (this.fountainSpoutMesh && this.fountainRingMesh) {
      this.fountainSpoutMesh.scale.y = 0.88 + Math.sin(elapsed * 6.5) * 0.14;
      const rp = (elapsed * 0.85) % 1.0;
      const rs = 0.9 + rp * 2.1;
      this.fountainRingMesh.scale.set(rs, rs, 1);
      (this.fountainRingMesh.material as THREE.MeshBasicMaterial).opacity = (1 - rp) * 0.65;
    }

    // Blacksmith Forge flame flicker + Cave lanterns flicker
    if (this.forgeFlameMesh && this.forgeLight) {
      const ff = Math.sin(elapsed * 14.3) * 0.16;
      this.forgeFlameMesh.scale.set(1 + ff * 0.3, 1 + ff, 1 + ff * 0.3);
      this.forgeLight.intensity = 2.6 + ff * 1.6;
    }
    for (let i = 0; i < this.caveLanternLights.length; i++) {
      this.caveLanternLights[i].intensity = 2.6 + Math.sin(elapsed * 8.5 + i * 2.1) * 0.55;
    }
    // Gentle idle bob for Bram & Nora
    if (this.bramNpc) this.bramNpc.scale.y = 1 + Math.sin(elapsed * 2.6) * 0.025;
    if (this.noraNpc) this.noraNpc.scale.y = 1 + Math.sin(elapsed * 2.8 + 1.4) * 0.025;

    // Cottage Mailbox red flag & unread bounce
    if (this.mailboxFlagPivot && this.mailboxBodyGroup) {
      const targetRot = this.mailboxHasUnread ? 0 : Math.PI / 2;
      this.mailboxFlagPivot.rotation.x = THREE.MathUtils.lerp(this.mailboxFlagPivot.rotation.x, targetRot, Math.min(1, dt * 8));
      this.mailboxBodyGroup.position.y = this.mailboxHasUnread
        ? 0.78 + Math.abs(Math.sin(elapsed * 4.5)) * 0.09
        : 0.78;
    }

    // Animated waterfall foam strips + rising mist puffs
    for (const s of this.waterfallStrips) {
      const drop = ((elapsed * 1.9 + s.phase) % 1.0);
      s.mesh.position.y = s.baseY - drop * 1.65;
    }
    if (this.waterfallStrips.length > 0) {
      this.mistTimer -= dt;
      if (this.mistTimer <= 0) {
        this.mistTimer = 0.35;
        const m = new THREE.Mesh(
          this.smokeGeo,
          new THREE.MeshBasicMaterial({ color: 0xe6f8ff, transparent: true, opacity: 0.55, depthWrite: false }),
        );
        m.position.set(
          this.waterfallSplashOrigin.x + (Math.random() - 0.5) * 2.2,
          this.waterfallSplashOrigin.y,
          this.waterfallSplashOrigin.z,
        );
        this.group.add(m);
        this.mistPuffs.push({ mesh: m, age: 0, life: 1.4, driftX: (Math.random() - 0.5) * 0.4 });
      }
    }
    for (let i = this.mistPuffs.length - 1; i >= 0; i--) {
      const mp = this.mistPuffs[i];
      mp.age += dt;
      if (mp.age >= mp.life) {
        this.group.remove(mp.mesh);
        (mp.mesh.material as THREE.Material).dispose();
        this.mistPuffs.splice(i, 1);
        continue;
      }
      const p = mp.age / mp.life;
      mp.mesh.position.y += 0.45 * dt;
      mp.mesh.position.x += mp.driftX * dt;
      const sc = 0.9 + p * 1.6;
      mp.mesh.scale.set(sc, sc * 0.65, sc);
      (mp.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.52;
    }

    // Fluffy low-poly clouds & soft dappled ground shadows drifting smoothly across the island
    for (const c of this.clouds) {
      c.group.position.x += c.speed * dt;
      c.group.position.y = c.baseY + Math.sin(elapsed * 0.4 + c.phase) * 0.18;
      if (c.group.position.x > 62) c.group.position.x = -62;
      c.shadow.position.x = c.group.position.x + 1.5;
      c.shadow.position.z = c.group.position.z + 1.2;
    }

    // Cozy rising smoke puffs from the upgraded Wooden Cottage chimney
    if (this.isCottageUpgraded) {
      this.smokeTimer -= dt;
      if (this.smokeTimer <= 0) {
        this.smokeTimer = 0.68;
        const mat = new THREE.MeshBasicMaterial({ color: 0xfff8f0, transparent: true, opacity: 0.62, depthWrite: false });
        const puff = new THREE.Mesh(this.smokeGeo, mat);
        puff.position.copy(this.cottageChimneyWorld);
        this.group.add(puff);
        this.smokePuffs.push({ mesh: puff, age: 0, life: 2.3, driftX: 0.25 + Math.random() * 0.22 });
      }
    }
    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const sp = this.smokePuffs[i];
      sp.age += dt;
      if (sp.age >= sp.life) {
        this.group.remove(sp.mesh);
        (sp.mesh.material as THREE.Material).dispose();
        this.smokePuffs.splice(i, 1);
        continue;
      }
      const p = sp.age / sp.life;
      sp.mesh.position.y += 0.68 * dt;
      sp.mesh.position.x += sp.driftX * dt;
      const s = 0.75 + p * 1.45;
      sp.mesh.scale.set(s, s, s);
      (sp.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.58;
    }
  }
}
