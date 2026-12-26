export const GRID_SIZE = 600;
export type MapSize = 128 | 224 | 300 | 600;
export type IslandArchetype = 'classic' | 'archipelago' | 'highland' | 'riverlands';
export type HairStyle = 'short' | 'bob' | 'ponytail' | 'curly';
export const CHUNK_SIZE = 16;
export const TILE_SIZE = 1;
export const ELEVATION_STEP = 0.55;
export const SEED_COST = 10;
export const DECOR_COST = 5;
export const TURNIP_SELL_PRICE = 25;
export const COTTAGE_UPGRADE_COST = 150;
export const CHICKEN_COOP_COST = 250;
export const COZY_BARN_COST = 400;
export const MAX_ENERGY = 100;

export type TileType = 'water' | 'sand' | 'grass' | 'dirt' | 'tilled' | 'watered' | 'ramp' | 'bridge';

export type RampDir = 'N' | 'S' | 'E' | 'W';

export type FastTravelId =
  | 'homestead'
  | 'plaza'
  | 'pineWoods'
  | 'goldenCoast'
  | 'westCove'
  | 'eastWilds'
  | 'beachPier'
  | 'townSquare'
  | 'grandpaFarm'
  | 'forestEdge'
  | 'minesBase'
  | 'monsterOutpost'
  | 'watchTower';

export type WaterBiome = 'river' | 'lake' | 'ocean' | 'cave' | 'reef';

export interface TileCell {
  gx: number;
  gz: number;
  type: TileType;
  /** Integer terrace level: 0 = beach/water/pier, 1 = meadow/plaza/bridge, 2 = woods/cliff tier 1, 3 = lookout cliff */
  elevation: number;
  rampDir?: RampDir;
  blocked?: boolean;
  noProp?: boolean;
}

export type ToolId = 'hoe' | 'water' | 'seeds' | 'hand' | 'decor' | 'rod' | 'pickaxe' | 'machine' | 'net';

export type BugId = 'monarch' | 'blueMorpho' | 'ladybug' | 'firefly' | 'goldenBeetle';

export type HatId =
  | 'none'
  | 'sunHat'
  | 'strawHat'
  | 'frogHood'
  | 'flowerCrown'
  | 'explorerHat'
  | 'pumpkinBeret'
  | 'cozyBeanie'
  | 'sailorCap'
  | 'royalCrown'
  | 'mushroomHat';

export const STARTER_HATS: HatId[] = ['none', 'sunHat', 'strawHat', 'frogHood', 'cozyBeanie'];

export interface PlayerAppearance {
  skinTone?: string;
  hairStyle?: HairStyle;
  hairColor: string;
  shirtColor: string;
  pantsColor: string;
  hat: HatId;
}

export interface MailLetter {
  id: string;
  sender: string;
  title: string;
  body: string;
  read: boolean;
  claimed: boolean;
  reward?: { kind: 'seeds' | 'snack' | 'coins'; id?: string; qty: number; label: string };
}

export function createDefaultAppearance(): PlayerAppearance {
  return {
    skinTone: '#ffdfc4',
    hairStyle: 'short',
    hairColor: '#6b442a',
    shirtColor: '#fff5e4',
    pantsColor: '#6ea6d4',
    hat: 'sunHat',
  };
}

export type MachineKind =
  | 'copperSprinkler'
  | 'ironSprinkler'
  | 'beeHouse'
  | 'mayoMaker'
  | 'preservesJar'
  | 'cheesePress';

export type ArtisanProductId =
  | 'milk'
  | 'wool'
  | 'goldenHoney'
  | 'flowerHoney'
  | 'artisanMayo'
  | 'cozyCheese'
  | 'turnipPickles'
  | 'berryPreserves'
  | 'pumpkinPreserves'
  | 'fruitPreserves'
  | 'artisanFlour'
  | 'duckEgg'
  | 'duckFeather'
  | 'goatMilk'
  | 'goatCheese'
  | 'truffle'
  | 'angoraWool';

export type CropQuality = 'normal' | 'silver' | 'gold';

export interface PlacedMachine {
  gx: number;
  gz: number;
  kind: MachineKind;
  state: 'idle' | 'working' | 'ready';
  daysRemaining: number;
  outputProduct?: ArtisanProductId;
}

export type CropType = 'turnip' | 'strawberry' | 'pumpkin' | 'melon' | 'yam' | 'frostberry';

export type DecorKind = 'fence' | 'path' | 'flowerBed' | 'bench' | 'lantern';

export type IndoorFurnitureId =
  | 'rug'
  | 'table'
  | 'bookshelf'
  | 'pottedPlant'
  | 'floorLamp'
  | 'fireplace'
  | 'welcomeWreath'
  | 'celestialLamp'
  | 'starryRug';

export type FishType =
  | 'minnow'
  | 'riverTrout'
  | 'salmon'
  | 'koi'
  | 'goldenCarp'
  | 'seaBass'
  | 'redSnapper'
  | 'blueMarlin'
  | 'caveGoby'
  | 'crystalEel'
  | 'ghostfish'
  | 'clownfish'
  | 'mantaRay'
  | 'parrotfish'
  | 'moonfish'
  | 'lanternSquid';

export type OreId = 'stone' | 'copper' | 'iron' | 'gold' | 'amethyst' | 'emerald';

export type SnackId = 'bread' | 'coffee' | 'berryTart' | 'petTreat';

export type CuriosityId =
  | 'apple'
  | 'orange'
  | 'fossil'
  | 'shinyShell'
  | 'egg'
  | 'coconut'
  | 'pearlShell'
  | 'ancientRelic'
  | 'ancientCoin'
  | 'blueRose'
  | 'goldTulip'
  | 'sunsetLily';

export type DishId = 'turnipSoup' | 'strawberryJam' | 'grilledKoi' | 'pumpkinPie' | 'omelette';

export type NpcId = 'milo' | 'pip' | 'luna' | 'hana' | 'idris' | 'flora';

export type HybridFlowerKind = 'blueRose' | 'goldTulip' | 'sunsetLily';

export interface V2SaveState {
  lighthouseBuilt: boolean;
  windmillBuilt: boolean;
  windmillCrop: CropType | null;
  windmillReady: boolean;
  completedBundles: SeasonId[];
  heartEventsClaimed: string[];
  puppyName: string;
  catAdopted: boolean;
  catName: string;
  petHearts: number;
  starCropBonusCoins: number;
  mapSize?: MapSize;
  archetype?: IslandArchetype;
  ducksOwned?: number;
  bunniesOwned?: number;
  goatsOwned?: number;
  pigsOwned?: number;
  treasureDetectorOwned?: boolean;
  photoAlbum?: string[];
  hybridFlowers?: { gx: number; gz: number; kind: HybridFlowerKind }[];
  marshmallowBuff?: boolean;
  stoneSkippedDay?: number;
}

export function createDefaultV2State(): V2SaveState {
  return {
    lighthouseBuilt: false,
    windmillBuilt: false,
    windmillCrop: null,
    windmillReady: false,
    completedBundles: [],
    heartEventsClaimed: [],
    puppyName: 'Mochi',
    catAdopted: false,
    catName: 'Pippin',
    petHearts: 0,
    starCropBonusCoins: 0,
    mapSize: 128,
    archetype: 'classic',
    ducksOwned: 0,
    bunniesOwned: 0,
    goatsOwned: 0,
    pigsOwned: 0,
    treasureDetectorOwned: false,
    photoAlbum: [],
    hybridFlowers: [],
    marshmallowBuff: false,
    stoneSkippedDay: 0,
  };
}

export interface StarterChecklistState {
  tilled: boolean;
  plantedWatered: boolean;
  talkedNpc: boolean;
  caughtFish: boolean;
  slept: boolean;
  dismissed: boolean;
  wreathRewarded: boolean;
}

export interface ScrapbookPhoto {
  id: string;
  label: string;
  day: number;
  dataUrl: string;
}

export interface V3SaveState {
  introSeen: boolean;
  checklist: StarterChecklistState;
  cottageTier: 1 | 2 | 3;
  cottagePaint: { roofColor: string; wallColor: string };
  kalimbaOwned: boolean;
  kalimbaGiftedDay: number;
  cafeMatchDay: number;
  achievements: string[];
  activeTitle: string;
  stats: {
    cropsHarvested: number;
    fishCaught: number;
    dishesCooked: number;
    photosTaken: number;
    bugsCaught: number;
  };
  scrapbookPhotos: ScrapbookPhoto[];
  farmKeyUnlocked?: boolean;
  plot1Owned?: boolean;
  plot2Owned?: boolean;
  swordTier?: 1 | 2;
  ruinsChestDay?: number;
}

export function createDefaultV3State(isNewGame = false): V3SaveState {
  return {
    introSeen: !isNewGame,
    checklist: {
      tilled: false,
      plantedWatered: false,
      talkedNpc: false,
      caughtFish: false,
      slept: false,
      dismissed: !isNewGame,
      wreathRewarded: false,
    },
    cottageTier: 1,
    cottagePaint: { roofColor: '#c95f4a', wallColor: '#f6e7c8' },
    kalimbaOwned: false,
    kalimbaGiftedDay: 0,
    cafeMatchDay: 0,
    achievements: [],
    activeTitle: 'Island Newcomer',
    stats: {
      cropsHarvested: 0,
      fishCaught: 0,
      dishesCooked: 0,
      photosTaken: 0,
      bugsCaught: 0,
    },
    scrapbookPhotos: [],
    farmKeyUnlocked: !isNewGame,
    plot1Owned: false,
    plot2Owned: false,
    swordTier: 1,
    ruinsChestDay: 0,
  };
}

export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';

export type WeatherType = 'sunny' | 'cloudy' | 'rainy';

export interface ToolTiers {
  hoe: 'basic' | 'copper';
  water: 'basic' | 'copper';
  pickaxe: 'basic' | 'iron';
  rod: 'basic' | 'gold';
}

export interface CropData {
  gx: number;
  gz: number;
  cropType: CropType;
  daysGrown: number;
}

export interface PlacedDecor {
  gx: number;
  gz: number;
  kind: DecorKind;
}

export interface PlacedFurniture {
  id: IndoorFurnitureId;
  gx: number;
  gz: number;
  rotation: 0 | 1 | 2 | 3;
}

export interface ForageSaveState {
  day: number;
  fruitTreeCooldowns: Record<string, number>;
  digSpots: { gx: number; gz: number; dug: boolean }[];
  bottle: { gx: number; gz: number; collected: boolean } | null;
}

export type TimeOfDay = 'morning' | 'afternoon' | 'golden' | 'twilight';

export interface GridCoord {
  gx: number;
  gz: number;
}

export interface DailyQuest {
  npcId: NpcId;
  day: number;
  itemKind: 'crop' | 'fish';
  itemId: CropType | FishType | 'any_fish';
  required: number;
  rewardCoins: number;
  completed: boolean;
  prompt: string;
}

export interface ShippingBinState {
  crops: Record<CropType, number>;
  fish: Record<FishType, number>;
  curiosities: Record<CuriosityId, number>;
  dishes: Record<DishId, number>;
  ores: Record<OreId, number>;
  artisan: Record<ArtisanProductId, number>;
  bugs: Record<BugId, number>;
}

export interface InventoryState {
  wood: number;
  seeds: Record<CropType, number>;
  crops: Record<CropType, number>;
  fish: Record<FishType, number>;
  curiosities: Record<CuriosityId, number>;
  dishes: Record<DishId, number>;
  ores: Record<OreId, number>;
  snacks: Record<SnackId, number>;
  machines: Record<MachineKind, number>;
  artisan: Record<ArtisanProductId, number>;
  bugs: Record<BugId, number>;
  decors: Record<DecorKind, number>;
  indoor: Record<IndoorFurnitureId, number>;
  shippingBin: ShippingBinState;
}

export interface SaveState {
  version: 11;
  dayProgress: number;
  reefHarvest: { palms: boolean[]; pearls: boolean[] };
  day: number;
  coins: number;
  energy: number;
  toolTiers: ToolTiers;
  deepestCaveFloor: number;
  coopBuilt: boolean;
  coopEggs: GridCoord[];
  barnBuilt: boolean;
  livestockCollectedToday: Record<string, boolean>;
  placedMachines: PlacedMachine[];
  museumDonations: string[];
  greenhouseUnlocked: boolean;
  boatRepaired: boolean;
  shrineBlessedDay: number;
  appearance: PlayerAppearance;
  unlockedHats: HatId[];
  mailLetters: MailLetter[];
  completedFestivals: string[];
  inventory: InventoryState;
  tilledTiles: GridCoord[];
  wateredTiles: GridCoord[];
  crops: CropData[];
  placedDecors: PlacedDecor[];
  friendship: Record<NpcId, number>;
  dailyQuests: Record<NpcId, DailyQuest>;
  cottageUpgraded: boolean;
  placedFurniture: PlacedFurniture[];
  season: SeasonId;
  weather: WeatherType;
  tomorrowWeather: WeatherType;
  petState: { wx: number; wz: number; petsCount: number } | null;
  discoveredJournal: string[];
  forageState: ForageSaveState | null;
  playerPos: { wx: number; wz: number } | null;
  v2?: V2SaveState;
  v3?: V3SaveState;
}

export function createEmptyCropCounts(): Record<CropType, number> {
  return { turnip: 0, strawberry: 0, pumpkin: 0, melon: 0, yam: 0, frostberry: 0 };
}

export function createEmptyFishCounts(): Record<FishType, number> {
  return {
    minnow: 0,
    riverTrout: 0,
    salmon: 0,
    koi: 0,
    goldenCarp: 0,
    seaBass: 0,
    redSnapper: 0,
    blueMarlin: 0,
    caveGoby: 0,
    crystalEel: 0,
    ghostfish: 0,
    clownfish: 0,
    mantaRay: 0,
    parrotfish: 0,
    moonfish: 0,
    lanternSquid: 0,
  };
}

export function createEmptyBugCounts(): Record<BugId, number> {
  return { monarch: 0, blueMorpho: 0, ladybug: 0, firefly: 0, goldenBeetle: 0 };
}

export function createEmptyOreCounts(): Record<OreId, number> {
  return { stone: 0, copper: 0, iron: 0, gold: 0, amethyst: 0, emerald: 0 };
}

export function createEmptySnackCounts(): Record<SnackId, number> {
  return { bread: 0, coffee: 0, berryTart: 0, petTreat: 0 };
}

export function createEmptyMachineCounts(): Record<MachineKind, number> {
  return {
    copperSprinkler: 0,
    ironSprinkler: 0,
    beeHouse: 0,
    mayoMaker: 0,
    preservesJar: 0,
    cheesePress: 0,
  };
}

export function createEmptyArtisanCounts(): Record<ArtisanProductId, number> {
  return {
    milk: 0,
    wool: 0,
    goldenHoney: 0,
    flowerHoney: 0,
    artisanMayo: 0,
    cozyCheese: 0,
    turnipPickles: 0,
    berryPreserves: 0,
    pumpkinPreserves: 0,
    fruitPreserves: 0,
    artisanFlour: 0,
    duckEgg: 0,
    duckFeather: 0,
    goatMilk: 0,
    goatCheese: 0,
    truffle: 0,
    angoraWool: 0,
  };
}

export function createEmptyCuriosityCounts(): Record<CuriosityId, number> {
  return {
    apple: 0,
    orange: 0,
    fossil: 0,
    shinyShell: 0,
    egg: 0,
    coconut: 0,
    pearlShell: 0,
    ancientRelic: 0,
    ancientCoin: 0,
    blueRose: 0,
    goldTulip: 0,
    sunsetLily: 0,
  };
}

export function createEmptyDishCounts(): Record<DishId, number> {
  return { turnipSoup: 0, strawberryJam: 0, grilledKoi: 0, pumpkinPie: 0, omelette: 0 };
}

export function createEmptyDecorCounts(): Record<DecorKind, number> {
  return { fence: 0, path: 0, flowerBed: 0, bench: 0, lantern: 0 };
}

export function createEmptyIndoorCounts(): Record<IndoorFurnitureId, number> {
  return {
    rug: 0,
    table: 0,
    bookshelf: 0,
    pottedPlant: 0,
    floorLamp: 0,
    fireplace: 0,
    welcomeWreath: 0,
    celestialLamp: 0,
    starryRug: 0,
  };
}

export function createDefaultToolTiers(): ToolTiers {
  return { hoe: 'basic', water: 'basic', pickaxe: 'basic', rod: 'basic' };
}

export function createDefaultInventory(): InventoryState {
  return {
    wood: 0,
    seeds: { turnip: 3, strawberry: 0, pumpkin: 0, melon: 0, yam: 0, frostberry: 0 },
    crops: createEmptyCropCounts(),
    fish: createEmptyFishCounts(),
    curiosities: createEmptyCuriosityCounts(),
    dishes: createEmptyDishCounts(),
    ores: createEmptyOreCounts(),
    snacks: createEmptySnackCounts(),
    machines: createEmptyMachineCounts(),
    artisan: createEmptyArtisanCounts(),
    bugs: createEmptyBugCounts(),
    decors: createEmptyDecorCounts(),
    indoor: createEmptyIndoorCounts(),
    shippingBin: {
      crops: createEmptyCropCounts(),
      fish: createEmptyFishCounts(),
      curiosities: createEmptyCuriosityCounts(),
      dishes: createEmptyDishCounts(),
      ores: createEmptyOreCounts(),
      artisan: createEmptyArtisanCounts(),
      bugs: createEmptyBugCounts(),
    },
  };
}
