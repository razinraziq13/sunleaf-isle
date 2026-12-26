import {
  createDefaultAppearance,
  createDefaultInventory,
  createDefaultToolTiers,
  createDefaultV2State,
  createDefaultV3State,
  createEmptyArtisanCounts,
  createEmptyBugCounts,
  createEmptyCropCounts,
  createEmptyCuriosityCounts,
  createEmptyDecorCounts,
  createEmptyDishCounts,
  createEmptyFishCounts,
  createEmptyIndoorCounts,
  createEmptyMachineCounts,
  createEmptyOreCounts,
  createEmptySnackCounts,
  MAX_ENERGY,
  STARTER_HATS,
  type ArtisanProductId,
  type BugId,
  type CropData,
  type CropType,
  type CuriosityId,
  type DailyQuest,
  type DecorKind,
  type DishId,
  type FishType,
  type ForageSaveState,
  type GridCoord,
  type HairStyle,
  type HatId,
  type HybridFlowerKind,
  type IndoorFurnitureId,
  type InventoryState,
  type IslandArchetype,
  type MachineKind,
  type MailLetter,
  type MapSize,
  type NpcId,
  type OreId,
  type PlacedDecor,
  type PlacedFurniture,
  type PlacedMachine,
  type PlayerAppearance,
  type SaveState,
  type SeasonId,
  type SnackId,
  type ToolTiers,
  type V2SaveState,
  type V3SaveState,
  type WeatherType,
} from '../types';

const SAVE_KEY = 'cozy_isle_save_v1';

const VALID_SEASONS: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];
const VALID_WEATHERS: WeatherType[] = ['sunny', 'cloudy', 'rainy'];
const VALID_INDOOR_IDS: IndoorFurnitureId[] = ['rug', 'table', 'bookshelf', 'pottedPlant', 'floorLamp', 'fireplace', 'welcomeWreath', 'celestialLamp', 'starryRug'];
const VALID_MACHINES: MachineKind[] = ['copperSprinkler', 'ironSprinkler', 'beeHouse', 'mayoMaker', 'preservesJar', 'cheesePress'];

function deriveSeason(day: number): SeasonId {
  const idx = Math.floor((Math.max(1, day) - 1) / 7) % 4;
  return VALID_SEASONS[idx];
}

function normalizeCounts<T extends string>(
  raw: Partial<Record<T, unknown>> | undefined,
  fallback: Record<T, number>,
): Record<T, number> {
  const out = { ...fallback };
  if (!raw || typeof raw !== 'object') return out;
  for (const key of Object.keys(fallback) as T[]) {
    const val = raw[key];
    if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      out[key] = Math.floor(val);
    }
  }
  return out;
}

function normalizeInventory(raw: Partial<InventoryState> | undefined): InventoryState {
  const def = createDefaultInventory();
  if (!raw || typeof raw !== 'object') return def;
  return {
    wood: typeof raw.wood === 'number' && Number.isFinite(raw.wood) && raw.wood >= 0 ? Math.floor(raw.wood) : 0,
    seeds: normalizeCounts<CropType>(raw.seeds, def.seeds),
    crops: normalizeCounts<CropType>(raw.crops, createEmptyCropCounts()),
    fish: normalizeCounts<FishType>(raw.fish, createEmptyFishCounts()),
    curiosities: normalizeCounts<CuriosityId>(raw.curiosities, createEmptyCuriosityCounts()),
    dishes: normalizeCounts<DishId>(raw.dishes, createEmptyDishCounts()),
    ores: normalizeCounts<OreId>(raw.ores, createEmptyOreCounts()),
    snacks: normalizeCounts<SnackId>(raw.snacks, createEmptySnackCounts()),
    machines: normalizeCounts<MachineKind>(raw.machines, createEmptyMachineCounts()),
    artisan: normalizeCounts<ArtisanProductId>(raw.artisan, createEmptyArtisanCounts()),
    bugs: normalizeCounts<BugId>(raw.bugs, createEmptyBugCounts()),
    decors: normalizeCounts<DecorKind>(raw.decors, createEmptyDecorCounts()),
    indoor: normalizeCounts<IndoorFurnitureId>(raw.indoor, createEmptyIndoorCounts()),
    shippingBin: {
      crops: normalizeCounts<CropType>(raw.shippingBin?.crops, createEmptyCropCounts()),
      fish: normalizeCounts<FishType>(raw.shippingBin?.fish, createEmptyFishCounts()),
      curiosities: normalizeCounts<CuriosityId>(raw.shippingBin?.curiosities, createEmptyCuriosityCounts()),
      dishes: normalizeCounts<DishId>(raw.shippingBin?.dishes, createEmptyDishCounts()),
      ores: normalizeCounts<OreId>(raw.shippingBin?.ores, createEmptyOreCounts()),
      artisan: normalizeCounts<ArtisanProductId>(raw.shippingBin?.artisan, createEmptyArtisanCounts()),
      bugs: normalizeCounts<BugId>(raw.shippingBin?.bugs, createEmptyBugCounts()),
    },
  };
}

function normalizeToolTiers(raw: unknown): ToolTiers {
  const def = createDefaultToolTiers();
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Partial<ToolTiers>;
  return {
    hoe: r.hoe === 'copper' ? 'copper' : 'basic',
    water: r.water === 'copper' ? 'copper' : 'basic',
    pickaxe: r.pickaxe === 'iron' ? 'iron' : 'basic',
    rod: r.rod === 'gold' ? 'gold' : 'basic',
  };
}

function normalizePlacedFurniture(raw: unknown): PlacedFurniture[] {
  if (!Array.isArray(raw)) return [];
  const out: PlacedFurniture[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const f = item as Partial<PlacedFurniture>;
    if (!VALID_INDOOR_IDS.includes(f.id as IndoorFurnitureId)) continue;
    if (typeof f.gx !== 'number' || typeof f.gz !== 'number') continue;
    const rot = (typeof f.rotation === 'number' ? ((Math.round(f.rotation) % 4) + 4) % 4 : 0) as 0 | 1 | 2 | 3;
    out.push({ id: f.id as IndoorFurnitureId, gx: Math.round(f.gx), gz: Math.round(f.gz), rotation: rot });
  }
  return out;
}

function normalizeGridCoords(raw: unknown): GridCoord[] {
  if (!Array.isArray(raw)) return [];
  const out: GridCoord[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const g = item as Partial<GridCoord>;
    if (typeof g.gx === 'number' && typeof g.gz === 'number') {
      out.push({ gx: Math.round(g.gx), gz: Math.round(g.gz) });
    }
  }
  return out;
}

function normalizePlacedMachines(raw: unknown): PlacedMachine[] {
  if (!Array.isArray(raw)) return [];
  const out: PlacedMachine[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const m = item as Partial<PlacedMachine>;
    if (!VALID_MACHINES.includes(m.kind as MachineKind)) continue;
    if (typeof m.gx !== 'number' || typeof m.gz !== 'number') continue;
    const st = m.state === 'working' || m.state === 'ready' ? m.state : 'idle';
    out.push({
      gx: Math.round(m.gx),
      gz: Math.round(m.gz),
      kind: m.kind as MachineKind,
      state: st,
      daysRemaining: typeof m.daysRemaining === 'number' && Number.isFinite(m.daysRemaining) ? Math.max(0, Math.floor(m.daysRemaining)) : 0,
      outputProduct: typeof m.outputProduct === 'string' ? (m.outputProduct as ArtisanProductId) : undefined,
    });
  }
  return out;
}

export const slots = [1, 2, 3] as const;
export type Slot = typeof slots[number];
export interface Profile {
  farmName: string;
  playerName: string;
  playtime: number;
  lastSaved: number;
  lastPlayed: number;
}
export type FarmSave = SaveState & Profile;
export type SlotInfo = Profile & Pick<SaveState, 'day' | 'season' | 'coins'>;
export interface SlotFile {
  slot: Slot;
  raw: string | null;
  data?: FarmSave;
}
const indexKey = 'cozy_game_slots';
const slotKey = (slot: Slot) => 'slot_' + slot;

export function readSlot(slot: Slot): SlotFile {
  try {
    const raw = localStorage.getItem(slotKey(slot));
    return { slot, raw, data: raw === null ? undefined : parseSave(raw) };
  } catch {
    return { slot, raw: null, data: undefined };
  }
}

function metadata(data: FarmSave): SlotInfo {
  const { farmName, playerName, playtime, lastSaved, lastPlayed, day, season, coins } = data;
  return { farmName, playerName, playtime, lastSaved, lastPlayed, day, season, coins };
}

export function listSlots(): SlotFile[] {
  const files = slots.map(readSlot);
  const index: Partial<Record<Slot, SlotInfo>> = {};
  for (const { slot, data } of files) {
    if (data) index[slot] = metadata(data);
  }
  // Rebuild from the payloads if a previous metadata write was interrupted.
  try {
    const raw = JSON.stringify(index);
    if (localStorage.getItem(indexKey) !== raw) localStorage.setItem(indexKey, raw);
  } catch { /* Full storage should not prevent reading an existing farm. */ }
  return files;
}

export function migrateLegacy(): void {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
  } catch {
    return;
  }
  if (raw === null) return;
  if (!parseSave(raw)) throw Error('Your older save could not be read. It was left untouched.');
  const key = slotKey(1);
  if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
  if (localStorage.getItem(key) !== raw) throw Error('Slot 1 is occupied. Your older save has been kept separately.');
  localStorage.removeItem(SAVE_KEY);
  listSlots();
}

// Compare with the exact file the player opened, including before deletion or replacement.
export function writeSlot(file: SlotFile, data: FarmSave | null): boolean {
  try {
    const key = slotKey(file.slot);
    if (localStorage.getItem(key) !== file.raw) return false;
    const raw = data === null ? null : JSON.stringify(data);
    if (raw === null) localStorage.removeItem(key);
    else localStorage.setItem(key, raw);
    file.raw = raw;
    file.data = data ?? undefined;
    try {
      const index = JSON.parse(localStorage.getItem(indexKey) ?? '{}');
      if (data) index[file.slot] = metadata(data);
      else delete index[file.slot];
      localStorage.setItem(indexKey, JSON.stringify(index));
    } catch { /* The next slot listing repairs this optional cache. */ }
    return true;
  } catch { return false; }
}

export function encodeSaveCode(raw: string): string {
  const bytes = new TextEncoder().encode(raw);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return 'SUNLEAF1:' + btoa(binary);
}

export function decodeSaveCode(code: string): FarmSave | undefined {
  try {
    const trimmed = code.trim();
    if (!trimmed.startsWith('SUNLEAF1:')) return parseSave(trimmed);
    const binary = atob(trimmed.slice('SUNLEAF1:'.length));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    return parseSave(json);
  } catch {
    return undefined;
  }
}

export function parseSave(raw: string): FarmSave | undefined {
  try {
    const parsed = JSON.parse(raw, (key, value) => {
      if (['__proto__', 'prototype', 'constructor'].includes(key) ||
          (typeof value === 'string' && /[<>]/.test(value)) ||
          (typeof value === 'number' && !Number.isFinite(value))) throw Error('Invalid save field');
      return value;
    }) as Record<string, unknown>;
    const ver = parsed?.version;
    if (typeof ver !== 'number' || !Number.isInteger(ver) || ver < 1 || ver > 11 ||
        typeof parsed.day !== 'number' || !Number.isSafeInteger(parsed.day) || parsed.day < 1) return undefined;
    if (ver >= 2 && (!parsed.inventory || typeof parsed.inventory !== 'object' || Array.isArray(parsed.inventory))) return undefined;
    if (ver >= 10) {
      const forage = parsed.forageState as Partial<ForageSaveState> | null;
      if (forage != null && (!forage.fruitTreeCooldowns || !Array.isArray(forage.digSpots))) return undefined;
      for (const key of ['crops', 'placedDecors', 'placedMachines', 'placedFurniture', 'tilledTiles', 'wateredTiles']) {
        const list = parsed[key];
        if (list === undefined && ver === 10) continue;
        if (!Array.isArray(list) || list.some(tile => !Number.isInteger(tile?.gx) || !Number.isInteger(tile?.gz))) return undefined;
      }
    }
    if (Array.isArray(parsed.placedDecors) && parsed.placedDecors.some(d => !d ||
        !['fence', 'path', 'flowerBed', 'bench', 'lantern'].includes(d.kind))) return undefined;
    if (Array.isArray(parsed.placedMachines) && parsed.placedMachines.some(m =>
        m?.outputProduct != null && !Object.hasOwn(createEmptyArtisanCounts(), m.outputProduct))) return undefined;
    const harvest = parsed.reefHarvest as SaveState['reefHarvest'] | undefined;
    const progress = parsed.dayProgress;
    if (ver === 11 && (!Number.isFinite(parsed.coins) || !Number.isFinite(parsed.energy) ||
        !Array.isArray(harvest?.palms) || !Array.isArray(harvest.pearls) ||
        ![...harvest.palms, ...harvest.pearls].every(v => typeof v === 'boolean') ||
        typeof progress !== 'number' || !(progress >= 0 && progress <= 1))) return undefined;

    const day = parsed.day;
    const coins = typeof parsed.coins === 'number' ? parsed.coins : 100;
    const energy =
      typeof parsed.energy === 'number' && Number.isFinite(parsed.energy)
        ? Math.max(0, Math.min(MAX_ENERGY, Math.round(parsed.energy)))
        : MAX_ENERGY;
    const friendshipRaw = parsed.friendship as Partial<Record<NpcId, number>> | undefined;
    const seasonRaw = parsed.season as SeasonId | undefined;
    const weatherRaw = parsed.weather as WeatherType | undefined;
    const tomorrowRaw = parsed.tomorrowWeather as WeatherType | undefined;

    let inv = createDefaultInventory();
    if (ver === 1) {
      inv.seeds.turnip = typeof parsed.seeds === 'number' ? parsed.seeds : 3;
      inv.crops.turnip = typeof parsed.turnips === 'number' ? parsed.turnips : 0;
      inv.shippingBin.crops.turnip = typeof parsed.shippingBinTurnips === 'number' ? parsed.shippingBinTurnips : 0;
    } else {
      inv = normalizeInventory(parsed.inventory as Partial<InventoryState> | undefined);
    }

    // Legacy 32x32 / 64x64 saves (v1..v5) keep all progress/inventory/journal/friendship/cottage/indoor furniture,
    // and cleanly reset outdoor coordinates so nothing spawns inside water or cliffs on the 128x128 island.
    const isLegacyMap = ver < 6;

    const rawCrops = isLegacyMap ? [] : (Array.isArray(parsed.crops) ? (parsed.crops as Partial<CropData>[]) : []);
    const crops: CropData[] = rawCrops.map((c) => ({
      gx: typeof c.gx === 'number' ? c.gx : 0,
      gz: typeof c.gz === 'number' ? c.gz : 0,
      cropType: (c.cropType === 'strawberry' || c.cropType === 'pumpkin' ? c.cropType : 'turnip') as CropType,
      daysGrown: typeof c.daysGrown === 'number' ? Math.max(0, c.daysGrown) : 0,
    }));

    const rawPos = isLegacyMap ? null : (parsed.playerPos as { wx?: number; wz?: number } | null | undefined);
    const playerPos =
      rawPos && typeof rawPos.wx === 'number' && typeof rawPos.wz === 'number'
        ? { wx: rawPos.wx, wz: rawPos.wz }
        : null;

    const rawPet = isLegacyMap ? null : (parsed.petState as { wx?: number; wz?: number; petsCount?: number } | null | undefined);
    const petState =
      rawPet && typeof rawPet.wx === 'number' && typeof rawPet.wz === 'number'
        ? { wx: rawPet.wx, wz: rawPet.wz, petsCount: typeof rawPet.petsCount === 'number' ? rawPet.petsCount : 0 }
        : null;

    const rawLiv = parsed.livestockCollectedToday;
    const livestockCollectedToday: Record<string, boolean> = {};
    if (rawLiv && typeof rawLiv === 'object') {
      for (const [k, v] of Object.entries(rawLiv as Record<string, unknown>)) {
        if (v === true) livestockCollectedToday[k] = true;
      }
    }

    const rawApp = parsed.appearance as Partial<PlayerAppearance> | undefined;
    const defApp = createDefaultAppearance();
    for (const color of [rawApp?.skinTone, rawApp?.hairColor, rawApp?.shirtColor, rawApp?.pantsColor]) {
      if (color != null && !/^#[0-9a-f]{6}$/i.test(color)) return undefined;
    }
    const validHairStyles: HairStyle[] = ['short', 'bob', 'ponytail', 'curly'];
    const validHats: HatId[] = ['none', 'sunHat', 'strawHat', 'frogHood', 'flowerCrown', 'explorerHat', 'pumpkinBeret', 'cozyBeanie', 'sailorCap', 'royalCrown', 'mushroomHat'];
    const appearance: PlayerAppearance = {
      skinTone: typeof rawApp?.skinTone === 'string' ? rawApp.skinTone : defApp.skinTone,
      hairStyle: validHairStyles.includes(rawApp?.hairStyle as HairStyle) ? (rawApp!.hairStyle as HairStyle) : defApp.hairStyle,
      hairColor: typeof rawApp?.hairColor === 'string' ? rawApp.hairColor : defApp.hairColor,
      shirtColor: typeof rawApp?.shirtColor === 'string' ? rawApp.shirtColor : defApp.shirtColor,
      pantsColor: typeof rawApp?.pantsColor === 'string' ? rawApp.pantsColor : defApp.pantsColor,
      hat: validHats.includes(rawApp?.hat as HatId) ? (rawApp!.hat as HatId) : defApp.hat,
    };

    const hatSet = new Set<HatId>(STARTER_HATS);
    if (Array.isArray(parsed.unlockedHats)) {
      for (const h of parsed.unlockedHats) {
        if (validHats.includes(h as HatId)) hatSet.add(h as HatId);
      }
    }

    const mailLetters: MailLetter[] = Array.isArray(parsed.mailLetters)
      ? (parsed.mailLetters as MailLetter[]).filter((l) => l && typeof l.id === 'string' && typeof l.title === 'string')
      : [];

    const completedFestivals: string[] = Array.isArray(parsed.completedFestivals)
      ? parsed.completedFestivals.filter((s): s is string => typeof s === 'string')
      : [];

    const state: FarmSave = {
      farmName: typeof parsed.farmName === 'string' && parsed.farmName.trim() ? parsed.farmName.trim().slice(0, 32) : 'Sunleaf Farm',
      playerName: typeof parsed.playerName === 'string' && parsed.playerName.trim() ? parsed.playerName.trim().slice(0, 20) : 'Farmer',
      playtime: typeof parsed.playtime === 'number' ? Math.max(0, parsed.playtime) : 0,
      lastSaved: typeof parsed.lastSaved === 'number' ? parsed.lastSaved : 0,
      lastPlayed: typeof parsed.lastPlayed === 'number' ? parsed.lastPlayed : 0,
      version: 11,
      dayProgress: ver === 11 ? Number(progress) : 0,
      reefHarvest: ver === 11 && harvest ? harvest : { palms: [], pearls: [] },
      day,
      coins,
      energy,
      toolTiers: normalizeToolTiers(parsed.toolTiers),
      deepestCaveFloor:
        typeof parsed.deepestCaveFloor === 'number' && Number.isFinite(parsed.deepestCaveFloor)
          ? Math.max(0, Math.min(10, Math.floor(parsed.deepestCaveFloor)))
          : 0,
      coopBuilt: parsed.coopBuilt === true,
      coopEggs: normalizeGridCoords(parsed.coopEggs),
      barnBuilt: parsed.barnBuilt === true,
      livestockCollectedToday,
      placedMachines: isLegacyMap ? [] : normalizePlacedMachines(parsed.placedMachines),
      museumDonations: Array.isArray(parsed.museumDonations)
        ? parsed.museumDonations.filter((s): s is string => typeof s === 'string')
        : [],
      greenhouseUnlocked: parsed.greenhouseUnlocked === true,
      boatRepaired: parsed.boatRepaired === true,
      shrineBlessedDay:
        typeof parsed.shrineBlessedDay === 'number' && Number.isFinite(parsed.shrineBlessedDay)
          ? Math.floor(parsed.shrineBlessedDay)
          : 0,
      appearance,
      unlockedHats: Array.from(hatSet),
      mailLetters,
      completedFestivals,
      inventory: inv,
      tilledTiles: isLegacyMap ? [] : normalizeGridCoords(parsed.tilledTiles),
      wateredTiles: isLegacyMap ? [] : normalizeGridCoords(parsed.wateredTiles),
      crops,
      placedDecors: isLegacyMap ? [] : (Array.isArray(parsed.placedDecors) ? (parsed.placedDecors as PlacedDecor[]) : []),
      friendship: {
        milo: typeof friendshipRaw?.milo === 'number' ? friendshipRaw.milo : 0,
        pip: typeof friendshipRaw?.pip === 'number' ? friendshipRaw.pip : 0,
        luna: typeof friendshipRaw?.luna === 'number' ? friendshipRaw.luna : 0,
        hana: typeof friendshipRaw?.hana === 'number' ? friendshipRaw.hana : 0,
        idris: typeof friendshipRaw?.idris === 'number' ? friendshipRaw.idris : 0,
        flora: typeof friendshipRaw?.flora === 'number' ? friendshipRaw.flora : 0,
      },
      dailyQuests: (parsed.dailyQuests && typeof parsed.dailyQuests === 'object'
        ? parsed.dailyQuests
        : {}) as Record<NpcId, DailyQuest>,
      cottageUpgraded: parsed.cottageUpgraded === true,
      placedFurniture: normalizePlacedFurniture(parsed.placedFurniture),
      season: VALID_SEASONS.includes(seasonRaw as SeasonId) ? (seasonRaw as SeasonId) : deriveSeason(day),
      weather: VALID_WEATHERS.includes(weatherRaw as WeatherType) ? (weatherRaw as WeatherType) : 'sunny',
      tomorrowWeather: VALID_WEATHERS.includes(tomorrowRaw as WeatherType) ? (tomorrowRaw as WeatherType) : 'sunny',
      petState,
      discoveredJournal: Array.isArray(parsed.discoveredJournal)
        ? parsed.discoveredJournal.filter((s): s is string => typeof s === 'string')
        : [],
      forageState:
        !isLegacyMap && parsed.forageState && typeof parsed.forageState === 'object'
          ? (parsed.forageState as ForageSaveState)
          : null,
      playerPos,
      ...(parsed.v2 && typeof parsed.v2 === 'object'
        ? {
            v2: (() => {
              const r = parsed.v2 as Partial<V2SaveState>;
              const def = createDefaultV2State();
              return {
                lighthouseBuilt: r.lighthouseBuilt === true,
                windmillBuilt: r.windmillBuilt === true,
                windmillCrop: typeof r.windmillCrop === 'string' ? (r.windmillCrop as CropType) : null,
                windmillReady: r.windmillReady === true,
                completedBundles: Array.isArray(r.completedBundles)
                  ? r.completedBundles.filter((s): s is SeasonId => VALID_SEASONS.includes(s as SeasonId))
                  : [],
                heartEventsClaimed: Array.isArray(r.heartEventsClaimed)
                  ? r.heartEventsClaimed.filter((s): s is string => typeof s === 'string')
                  : [],
                puppyName: typeof r.puppyName === 'string' && r.puppyName.trim() ? r.puppyName.trim().slice(0, 16) : def.puppyName,
                catAdopted: r.catAdopted === true,
                catName: typeof r.catName === 'string' && r.catName.trim() ? r.catName.trim().slice(0, 16) : def.catName,
                petHearts: typeof r.petHearts === 'number' && Number.isFinite(r.petHearts) ? Math.max(0, Math.min(5, Math.floor(r.petHearts))) : 0,
                starCropBonusCoins: typeof r.starCropBonusCoins === 'number' && Number.isFinite(r.starCropBonusCoins) ? Math.max(0, Math.floor(r.starCropBonusCoins)) : 0,
                mapSize: (r.mapSize === 224 || r.mapSize === 300 ? r.mapSize : 128) as MapSize,
                archetype: (r.archetype === 'archipelago' || r.archetype === 'highland' || r.archetype === 'riverlands' ? r.archetype : 'classic') as IslandArchetype,
                ducksOwned: typeof r.ducksOwned === 'number' && Number.isFinite(r.ducksOwned) ? Math.max(0, Math.min(6, Math.floor(r.ducksOwned))) : 0,
                bunniesOwned: typeof r.bunniesOwned === 'number' && Number.isFinite(r.bunniesOwned) ? Math.max(0, Math.min(6, Math.floor(r.bunniesOwned))) : 0,
                goatsOwned: typeof r.goatsOwned === 'number' && Number.isFinite(r.goatsOwned) ? Math.max(0, Math.min(6, Math.floor(r.goatsOwned))) : 0,
                pigsOwned: typeof r.pigsOwned === 'number' && Number.isFinite(r.pigsOwned) ? Math.max(0, Math.min(6, Math.floor(r.pigsOwned))) : 0,
                treasureDetectorOwned: r.treasureDetectorOwned === true,
                photoAlbum: Array.isArray(r.photoAlbum) ? r.photoAlbum.filter((s): s is string => typeof s === 'string') : [],
                hybridFlowers: Array.isArray(r.hybridFlowers)
                  ? r.hybridFlowers.filter(
                      (hf): hf is { gx: number; gz: number; kind: HybridFlowerKind } =>
                        !!hf && Number.isInteger(hf.gx) && Number.isInteger(hf.gz) && ['blueRose', 'goldTulip', 'sunsetLily'].includes(hf.kind),
                    )
                  : [],
                marshmallowBuff: r.marshmallowBuff === true,
                stoneSkippedDay: typeof r.stoneSkippedDay === 'number' && Number.isFinite(r.stoneSkippedDay) ? Math.max(0, Math.floor(r.stoneSkippedDay)) : 0,
              };
            })(),
          }
        : {}),
      ...(parsed.v3 && typeof parsed.v3 === 'object'
        ? {
            v3: (() => {
              const r = parsed.v3 as Partial<V3SaveState>;
              const def = createDefaultV3State(false);
              const cl = r.checklist ?? def.checklist;
              const st = r.stats ?? def.stats;
              const pt = r.cottagePaint ?? def.cottagePaint;
              const hexOk = (s: unknown, fb: string) => (typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s) ? s : fb);
              const tier = r.cottageTier === 2 || r.cottageTier === 3 ? r.cottageTier : 1;
              return {
                introSeen: r.introSeen !== false,
                checklist: {
                  tilled: cl.tilled === true,
                  plantedWatered: cl.plantedWatered === true,
                  talkedNpc: cl.talkedNpc === true,
                  caughtFish: cl.caughtFish === true,
                  slept: cl.slept === true,
                  dismissed: cl.dismissed === true,
                  wreathRewarded: cl.wreathRewarded === true,
                },
                cottageTier: tier,
                cottagePaint: {
                  roofColor: hexOk(pt.roofColor, def.cottagePaint.roofColor),
                  wallColor: hexOk(pt.wallColor, def.cottagePaint.wallColor),
                },
                kalimbaOwned: r.kalimbaOwned === true,
                kalimbaGiftedDay: typeof r.kalimbaGiftedDay === 'number' && Number.isFinite(r.kalimbaGiftedDay) ? Math.floor(r.kalimbaGiftedDay) : 0,
                cafeMatchDay: typeof r.cafeMatchDay === 'number' && Number.isFinite(r.cafeMatchDay) ? Math.floor(r.cafeMatchDay) : 0,
                achievements: Array.isArray(r.achievements) ? r.achievements.filter((s): s is string => typeof s === 'string') : [],
                activeTitle: typeof r.activeTitle === 'string' && r.activeTitle.trim() ? r.activeTitle.trim().slice(0, 32) : def.activeTitle,
                stats: {
                  cropsHarvested: typeof st.cropsHarvested === 'number' && Number.isFinite(st.cropsHarvested) ? Math.max(0, Math.floor(st.cropsHarvested)) : 0,
                  fishCaught: typeof st.fishCaught === 'number' && Number.isFinite(st.fishCaught) ? Math.max(0, Math.floor(st.fishCaught)) : 0,
                  dishesCooked: typeof st.dishesCooked === 'number' && Number.isFinite(st.dishesCooked) ? Math.max(0, Math.floor(st.dishesCooked)) : 0,
                  photosTaken: typeof st.photosTaken === 'number' && Number.isFinite(st.photosTaken) ? Math.max(0, Math.floor(st.photosTaken)) : 0,
                  bugsCaught: typeof st.bugsCaught === 'number' && Number.isFinite(st.bugsCaught) ? Math.max(0, Math.floor(st.bugsCaught)) : 0,
                },
                scrapbookPhotos: Array.isArray(r.scrapbookPhotos)
                  ? r.scrapbookPhotos
                      .filter((p) => p && typeof p.id === 'string' && typeof p.label === 'string' && typeof p.dataUrl === 'string' && p.dataUrl.startsWith('data:image/'))
                      .slice(0, 6)
                  : [],
                farmKeyUnlocked: r.farmKeyUnlocked !== false,
                plot1Owned: r.plot1Owned === true,
                plot2Owned: r.plot2Owned === true,
                swordTier: r.swordTier === 2 ? 2 : 1,
                ruinsChestDay: typeof r.ruinsChestDay === 'number' && Number.isFinite(r.ruinsChestDay) ? Math.floor(r.ruinsChestDay) : 0,
              };
            })(),
          }
        : {}),
    };
    return state;
  } catch {
    return undefined;
  }
}
