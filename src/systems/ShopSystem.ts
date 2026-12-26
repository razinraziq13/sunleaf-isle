import type {
  ArtisanProductId,
  BugId,
  CropType,
  CuriosityId,
  DecorKind,
  DishId,
  FishType,
  IndoorFurnitureId,
  InventoryState,
  MachineKind,
  OreId,
  ShippingBinState,
  SnackId,
  WaterBiome,
} from '../types';

export interface BugDef {
  id: BugId;
  name: string;
  sellPrice: number;
  icon: string;
  color: number;
  description: string;
}

export interface MachineDef {
  id: MachineKind;
  name: string;
  shortName: string;
  price: number;
  oreId?: OreId;
  oreQty?: number;
  icon: string;
  description: string;
}

export interface ArtisanDef {
  id: ArtisanProductId;
  name: string;
  sellPrice: number;
  energyRestore?: number;
  icon: string;
  description: string;
}

export interface CropDef {
  id: CropType;
  name: string;
  seedPrice: number;
  growDays: number;
  sellPrice: number;
  regrows: boolean;
  icon: string;
  description: string;
}

export interface DecorDef {
  id: DecorKind;
  name: string;
  price: number;
  blocksWalking: boolean;
  glowsAtNight: boolean;
  description: string;
}

export interface IndoorFurnitureDef {
  id: IndoorFurnitureId;
  name: string;
  shortName: string;
  price: number;
  blocksWalking: boolean;
  isFloorLayer: boolean;
  description: string;
}

export interface FishDef {
  id: FishType;
  name: string;
  biome: WaterBiome;
  sellPrice: number;
  weight: number;
  color: string;
  isRare?: boolean;
}

export interface OreDef {
  id: OreId;
  name: string;
  sellPrice: number;
  icon: string;
  color: string;
  description: string;
}

export interface SnackDef {
  id: SnackId;
  name: string;
  price: number;
  energyRestore: number;
  icon: string;
  description: string;
}

export interface CuriosityDef {
  id: CuriosityId;
  name: string;
  sellPrice: number;
  energyRestore?: number;
  icon: string;
  description: string;
}

export interface DishDef {
  id: DishId;
  name: string;
  sellPrice: number;
  energyRestore: number;
  icon: string;
  description: string;
}

export interface RecipeIngredient {
  kind: 'crop' | 'fish' | 'any_fruit' | 'egg';
  id?: CropType | FishType;
  qty: number;
  label: string;
}

export interface RecipeDef {
  dishId: DishId;
  ingredients: RecipeIngredient[];
}

export const CROP_ORDER: CropType[] = ['turnip', 'strawberry', 'pumpkin', 'melon', 'yam', 'frostberry'];
export const DECOR_ORDER: DecorKind[] = ['fence', 'path', 'flowerBed', 'bench', 'lantern'];
export const INDOOR_ORDER: IndoorFurnitureId[] = ['rug', 'table', 'bookshelf', 'pottedPlant', 'floorLamp', 'fireplace', 'welcomeWreath', 'celestialLamp', 'starryRug'];
export const FISH_ORDER: FishType[] = [
  'minnow',
  'riverTrout',
  'salmon',
  'koi',
  'goldenCarp',
  'seaBass',
  'redSnapper',
  'blueMarlin',
  'caveGoby',
  'crystalEel',
  'ghostfish',
  'clownfish',
  'mantaRay',
  'parrotfish',
  'moonfish',
  'lanternSquid',
];
export const BUG_ORDER: BugId[] = ['monarch', 'blueMorpho', 'ladybug', 'firefly', 'goldenBeetle'];
export const ORE_ORDER: OreId[] = ['stone', 'copper', 'iron', 'gold', 'amethyst', 'emerald'];
export const SNACK_ORDER: SnackId[] = ['bread', 'coffee', 'berryTart', 'petTreat'];
export const MACHINE_ORDER: MachineKind[] = [
  'copperSprinkler',
  'ironSprinkler',
  'beeHouse',
  'mayoMaker',
  'preservesJar',
  'cheesePress',
];
export const ARTISAN_ORDER: ArtisanProductId[] = [
  'milk',
  'wool',
  'goldenHoney',
  'flowerHoney',
  'artisanMayo',
  'cozyCheese',
  'turnipPickles',
  'berryPreserves',
  'pumpkinPreserves',
  'fruitPreserves',
  'artisanFlour',
  'duckEgg',
  'duckFeather',
  'goatMilk',
  'goatCheese',
  'truffle',
  'angoraWool',
];
export const CURIOSITY_ORDER: CuriosityId[] = [
  'apple', 'orange', 'egg', 'coconut', 'pearlShell', 'fossil', 'shinyShell',
  'ancientRelic', 'ancientCoin', 'blueRose', 'goldTulip', 'sunsetLily',
];
export const DISH_ORDER: DishId[] = ['turnipSoup', 'omelette', 'strawberryJam', 'grilledKoi', 'pumpkinPie'];

export const BIOME_LABELS: Record<WaterBiome, string> = {
  river: 'River',
  lake: 'Lake',
  ocean: 'Ocean',
  cave: 'Cave',
  reef: 'Reef',
};

export const CROP_DEFS: Record<CropType, CropDef> = {
  turnip: {
    id: 'turnip', name: 'Turnip', seedPrice: 10, growDays: 1, sellPrice: 25, regrows: false, icon: 'turnip', description: 'Spring fast sprout · 1 day',
  },
  strawberry: {
    id: 'strawberry', name: 'Strawberry', seedPrice: 25, growDays: 2, sellPrice: 45, regrows: true, icon: 'strawberry', description: 'Spring · 2 days · Regrows!',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', seedPrice: 40, growDays: 3, sellPrice: 110, regrows: false, icon: 'pumpkin', description: 'Autumn big harvest · 3 days',
  },
  melon: {
    id: 'melon', name: 'Melon', seedPrice: 45, growDays: 3, sellPrice: 135, regrows: false, icon: 'melon', description: 'Summer sweet melon · 3 days',
  },
  yam: {
    id: 'yam', name: 'Yam', seedPrice: 30, growDays: 2, sellPrice: 75, regrows: false, icon: 'yam', description: 'Autumn hearty yam · 2 days',
  },
  frostberry: {
    id: 'frostberry', name: 'Frostberry', seedPrice: 35, growDays: 2, sellPrice: 95, regrows: true, icon: 'frostberry', description: 'Winter hardy · Grows in snow!',
  },
};

export const DECOR_DEFS: Record<DecorKind, DecorDef> = {
  fence: { id: 'fence', name: 'Wooden Fence', price: 5, blocksWalking: true, glowsAtNight: false, description: 'Auto-connecting border rail' },
  path: { id: 'path', name: 'Stone Path', price: 5, blocksWalking: false, glowsAtNight: false, description: 'Walkable garden stones' },
  flowerBed: { id: 'flowerBed', name: 'Flower Bed', price: 15, blocksWalking: false, glowsAtNight: false, description: 'Pastel bloom planter' },
  bench: { id: 'bench', name: 'Park Bench', price: 30, blocksWalking: true, glowsAtNight: false, description: 'Sit & relax ([E])' },
  lantern: { id: 'lantern', name: 'Warm Lantern', price: 35, blocksWalking: true, glowsAtNight: true, description: 'Glows warmly at dusk' },
};

export const INDOOR_DEFS: Record<IndoorFurnitureId, IndoorFurnitureDef> = {
  rug: { id: 'rug', name: 'Cozy Rug', shortName: 'Rug', price: 20, blocksWalking: false, isFloorLayer: true, description: 'Soft woven floor runner' },
  table: { id: 'table', name: 'Wooden Table', shortName: 'Table', price: 30, blocksWalking: true, isFloorLayer: false, description: 'Warm oak dining table' },
  bookshelf: { id: 'bookshelf', name: 'Bookshelf', shortName: 'Shelf', price: 45, blocksWalking: true, isFloorLayer: false, description: 'Packed with cozy reads' },
  pottedPlant: { id: 'pottedPlant', name: 'Potted Plant', shortName: 'Plant', price: 25, blocksWalking: true, isFloorLayer: false, description: 'Terracotta leafy friend' },
  floorLamp: { id: 'floorLamp', name: 'Floor Lamp', shortName: 'Lamp', price: 40, blocksWalking: true, isFloorLayer: false, description: 'Casts a warm room glow' },
  fireplace: { id: 'fireplace', name: 'Brick Fireplace', shortName: 'Hearth', price: 80, blocksWalking: true, isFloorLayer: false, description: 'Crackling flickering fire' },
  welcomeWreath: { id: 'welcomeWreath', name: 'Welcome Wreath', shortName: 'Wreath', price: 65, blocksWalking: false, isFloorLayer: true, description: 'Earned from Starter Checklist!' },
  celestialLamp: { id: 'celestialLamp', name: 'Celestial Star Lamp', shortName: 'Star Lamp', price: 110, blocksWalking: true, isFloorLayer: false, description: 'Glowing moonlit merchant decor' },
  starryRug: { id: 'starryRug', name: 'Starry Velvet Rug', shortName: 'Star Rug', price: 95, blocksWalking: false, isFloorLayer: true, description: 'Deep indigo carpet with golden stars' },
};

export const FISH_DEFS: Record<FishType, FishDef> = {
  // River
  minnow: { id: 'minnow', name: 'Minnow', biome: 'river', sellPrice: 20, weight: 55, color: '#4f9dc4' },
  riverTrout: { id: 'riverTrout', name: 'River Trout', biome: 'river', sellPrice: 45, weight: 32, color: '#6ca98b' },
  salmon: { id: 'salmon', name: 'Salmon', biome: 'river', sellPrice: 80, weight: 13, color: '#e58a72', isRare: true },
  // Lake (Farm Pond & Koi Pond)
  koi: { id: 'koi', name: 'Koi', biome: 'lake', sellPrice: 55, weight: 72, color: '#e6754e' },
  goldenCarp: { id: 'goldenCarp', name: 'Golden Carp', biome: 'lake', sellPrice: 120, weight: 28, color: '#e5b12e', isRare: true },
  // Ocean & Pier
  seaBass: { id: 'seaBass', name: 'Sea Bass', biome: 'ocean', sellPrice: 35, weight: 52, color: '#5f8fae' },
  redSnapper: { id: 'redSnapper', name: 'Red Snapper', biome: 'ocean', sellPrice: 65, weight: 34, color: '#e06458' },
  blueMarlin: { id: 'blueMarlin', name: 'Blue Marlin', biome: 'ocean', sellPrice: 150, weight: 14, color: '#3b73b9', isRare: true },
  // Underground Cave Pool
  caveGoby: { id: 'caveGoby', name: 'Cave Goby', biome: 'cave', sellPrice: 50, weight: 54, color: '#8f7d99' },
  crystalEel: { id: 'crystalEel', name: 'Crystal Eel', biome: 'cave', sellPrice: 95, weight: 30, color: '#6cd0dc', isRare: true },
  ghostfish: { id: 'ghostfish', name: 'Ghostfish', biome: 'cave', sellPrice: 140, weight: 16, color: '#e4e8f7', isRare: true },
  // Secret Tropical Reef Island
  clownfish: { id: 'clownfish', name: 'Clownfish', biome: 'reef', sellPrice: 65, weight: 54, color: '#ff8a3d' },
  mantaRay: { id: 'mantaRay', name: 'Manta Ray', biome: 'reef', sellPrice: 145, weight: 30, color: '#456f9e', isRare: true },
  parrotfish: { id: 'parrotfish', name: 'Rainbow Parrotfish', biome: 'reef', sellPrice: 210, weight: 16, color: '#38d3b8', isRare: true },
  // Nocturnal Lighthouse Ocean Fish (available at twilight/night after Lighthouse is built!)
  moonfish: { id: 'moonfish', name: 'Moonfish', biome: 'ocean', sellPrice: 185, weight: 14, color: '#bcd6ff', isRare: true },
  lanternSquid: { id: 'lanternSquid', name: 'Lantern Squid', biome: 'ocean', sellPrice: 230, weight: 10, color: '#ffd97a', isRare: true },
};

export const BUG_DEFS: Record<BugId, BugDef> = {
  monarch: { id: 'monarch', name: 'Monarch Butterfly', sellPrice: 30, icon: '🦋', color: 0xff8c2b, description: 'Bright orange wings · Daytime' },
  blueMorpho: { id: 'blueMorpho', name: 'Blue Morpho', sellPrice: 65, icon: '🦋', color: 0x36a2ff, description: 'Shimmering blue wings · Daytime' },
  ladybug: { id: 'ladybug', name: 'Meadow Ladybug', sellPrice: 25, icon: '🐞', color: 0xe64545, description: 'Spotted friend in sunny grass' },
  firefly: { id: 'firefly', name: 'Dusk Firefly', sellPrice: 45, icon: '✨', color: 0xffe066, description: 'Glowing bug · Golden Hour & Night' },
  goldenBeetle: { id: 'goldenBeetle', name: 'Golden Beetle', sellPrice: 150, icon: '🪲', color: 0xf7c948, description: 'Rare gem beetle · Pine Woods trunks' },
};

export const ORE_DEFS: Record<OreId, OreDef> = {
  stone: { id: 'stone', name: 'Stone', sellPrice: 5, icon: '🪨', color: '#8c9099', description: 'Sturdy cave rock' },
  copper: { id: 'copper', name: 'Copper Ore', sellPrice: 15, icon: '🟠', color: '#d47f45', description: 'Warm metal · Floors 1–6' },
  iron: { id: 'iron', name: 'Iron Ore', sellPrice: 30, icon: '⚪', color: '#b5c1cc', description: 'Strong ore · Floors 4–10' },
  gold: { id: 'gold', name: 'Gold Ore', sellPrice: 60, icon: '🟡', color: '#f2c144', description: 'Gleaming vein · Floors 7–10' },
  amethyst: { id: 'amethyst', name: 'Amethyst', sellPrice: 90, icon: '🟣', color: '#b56ce8', description: 'Glowing purple gem · Floors 7–10' },
  emerald: { id: 'emerald', name: 'Emerald', sellPrice: 120, icon: '💚', color: '#45c77c', description: 'Radiant green gem · Floors 7–10' },
};

export const SNACK_DEFS: Record<SnackId, SnackDef> = {
  bread: { id: 'bread', name: 'Warm Bread', price: 15, energyRestore: 25, icon: '🥖', description: 'Soft crust · +25 Energy' },
  coffee: { id: 'coffee', name: 'Cozy Coffee', price: 25, energyRestore: 35, icon: '☕', description: 'Fresh roast · +35 Energy' },
  berryTart: { id: 'berryTart', name: 'Berry Tart', price: 45, energyRestore: 60, icon: '🧁', description: 'Sweet treat · +60 Energy' },
  petTreat: { id: 'petTreat', name: 'Pet Treat', price: 20, energyRestore: 10, icon: '🦴', description: 'Feed to your pet for +1 Heart!' },
};

export const MACHINE_DEFS: Record<MachineKind, MachineDef> = {
  copperSprinkler: {
    id: 'copperSprinkler', name: 'Copper Sprinkler', shortName: 'Cu Sprink.', price: 60, oreId: 'copper', oreQty: 2, icon: '💦',
    description: 'Auto-waters 4 adjacent tiles (N/S/E/W) each morning',
  },
  ironSprinkler: {
    id: 'ironSprinkler', name: 'Iron Sprinkler', shortName: 'Fe Sprink.', price: 120, oreId: 'iron', oreQty: 3, icon: '🌊',
    description: 'Auto-waters all 8 surrounding tiles (3×3) each morning',
  },
  beeHouse: {
    id: 'beeHouse', name: 'Bee House', shortName: 'Bee House', price: 80, icon: '🐝',
    description: 'Golden Honey (90g) every 2d (+30g near Flower Bed)',
  },
  mayoMaker: {
    id: 'mayoMaker', name: 'Mayo Maker', shortName: 'Mayo Mkr', price: 90, icon: '🥚',
    description: 'Insert 1 Egg → Artisan Mayo (85g) next morning',
  },
  preservesJar: {
    id: 'preservesJar', name: 'Preserves Jar', shortName: 'Preserves', price: 100, icon: '🫙',
    description: 'Insert 1 Crop/Fruit → Artisan Jam/Pickles (2.2× value)',
  },
  cheesePress: {
    id: 'cheesePress', name: 'Cheese Press', shortName: 'Cheese Prs', price: 110, icon: '🧀',
    description: 'Insert 1 Milk → Cozy Cheese (130g) next morning',
  },
};

export const ARTISAN_DEFS: Record<ArtisanProductId, ArtisanDef> = {
  milk: { id: 'milk', name: 'Fresh Milk', sellPrice: 55, energyRestore: 25, icon: '🥛', description: 'Creamy milk from a happy cow · +25⚡' },
  wool: { id: 'wool', name: 'Fluffy Wool', sellPrice: 70, icon: '🧶', description: 'Soft fleece sheared from a cozy sheep' },
  goldenHoney: { id: 'goldenHoney', name: 'Golden Honey', sellPrice: 90, energyRestore: 30, icon: '🍯', description: 'Sweet nectar from your Bee House · +30⚡' },
  flowerHoney: { id: 'flowerHoney', name: 'Wildflower Honey', sellPrice: 120, energyRestore: 40, icon: '🌼', description: 'Bonus honey made near flowers · +40⚡' },
  artisanMayo: { id: 'artisanMayo', name: 'Artisan Mayo', sellPrice: 85, energyRestore: 35, icon: '🫙', description: 'Rich farm mayo churned from fresh eggs · +35⚡' },
  cozyCheese: { id: 'cozyCheese', name: 'Cozy Cheese', sellPrice: 130, energyRestore: 55, icon: '🧀', description: 'Aged golden wheel pressed from milk · +55⚡' },
  turnipPickles: { id: 'turnipPickles', name: 'Turnip Pickles', sellPrice: 55, energyRestore: 30, icon: '🥒', description: 'Crisp pickled turnip (2.2× value) · +30⚡' },
  berryPreserves: { id: 'berryPreserves', name: 'Artisan Berry Jam', sellPrice: 99, energyRestore: 45, icon: '🍓', description: 'Rich jarred strawberry jam (2.2× value) · +45⚡' },
  pumpkinPreserves: { id: 'pumpkinPreserves', name: 'Pumpkin Preserves', sellPrice: 242, energyRestore: 70, icon: '🎃', description: 'Spiced pumpkin jar (2.2× value) · +70⚡' },
  fruitPreserves: { id: 'fruitPreserves', name: 'Orchard Fruit Jam', sellPrice: 40, energyRestore: 25, icon: '🍑', description: 'Sweet orchard preserves (2.2× value) · +25⚡' },
  artisanFlour: { id: 'artisanFlour', name: 'Artisan Flour', sellPrice: 145, icon: '🌾', description: 'Stone-milled in your Farm Windmill!' },
  duckEgg: { id: 'duckEgg', name: 'Duck Egg', sellPrice: 50, energyRestore: 20, icon: '🥚', description: 'Rich speckled egg from your farm duck · +20⚡' },
  duckFeather: { id: 'duckFeather', name: 'Duck Feather', sellPrice: 90, icon: '🪶', description: 'Iridescent emerald feather shed by a happy duck' },
  goatMilk: { id: 'goatMilk', name: 'Goat Milk', sellPrice: 75, energyRestore: 30, icon: '🥛', description: 'Sweet milk · Press into Goat Cheese! · +30⚡' },
  goatCheese: { id: 'goatCheese', name: 'Goat Cheese', sellPrice: 165, energyRestore: 65, icon: '🧀', description: 'Tangy artisan wheel from Goat Milk · +65⚡' },
  truffle: { id: 'truffle', name: 'Golden Truffle', sellPrice: 180, icon: '🍄', description: 'Rare earthy delicacy found by your truffle pig!' },
  angoraWool: { id: 'angoraWool', name: 'Angora Wool', sellPrice: 110, icon: '🧶', description: 'Cloud-soft fleece brushed from a fluffy bunny' },
};

export const CURIOSITY_DEFS: Record<CuriosityId, CuriosityDef> = {
  apple: { id: 'apple', name: 'Island Apple', sellPrice: 18, energyRestore: 15, icon: '🍎', description: 'Crisp orchard fruit · +15 Energy' },
  orange: { id: 'orange', name: 'Sun Orange', sellPrice: 18, energyRestore: 15, icon: '🍊', description: 'Sweet citrus fruit · +15 Energy' },
  egg: { id: 'egg', name: 'Fresh Egg', sellPrice: 35, icon: '🥚', description: 'Laid by a happy coop chicken' },
  coconut: { id: 'coconut', name: 'Tropical Coconut', sellPrice: 45, energyRestore: 25, icon: '🥥', description: 'Sweet Reef Island nut · +25⚡' },
  pearlShell: { id: 'pearlShell', name: 'Glowing Pearl Shell', sellPrice: 95, icon: '🦪', description: 'Iridescent treasure from Reef beach' },
  fossil: { id: 'fossil', name: 'Ancient Fossil', sellPrice: 55, icon: '🦴', description: 'Spiral relic dug from the meadow' },
  shinyShell: { id: 'shinyShell', name: 'Shiny Shell', sellPrice: 40, icon: '🐚', description: 'Pearlescent treasure found in sand' },
  ancientRelic: { id: 'ancientRelic', name: 'Ancient Relic', sellPrice: 140, icon: '🏺', description: 'Lost sunleaf idol found with the Treasure Detector' },
  ancientCoin: { id: 'ancientCoin', name: 'Ancient Coin', sellPrice: 95, icon: '🪙', description: 'Gleaming heirloom coin buried near the shore' },
  blueRose: { id: 'blueRose', name: 'Blue Rose', sellPrice: 125, icon: '🌹', description: 'Rare hybrid flower · boosts nearby Bee Houses!' },
  goldTulip: { id: 'goldTulip', name: 'Gold Tulip', sellPrice: 135, icon: '🌷', description: 'Rare sunlit hybrid · boosts nearby Bee Houses!' },
  sunsetLily: { id: 'sunsetLily', name: 'Sunset Lily', sellPrice: 150, icon: '🌺', description: 'Rare coral hybrid · boosts nearby Bee Houses!' },
};

export const DISH_DEFS: Record<DishId, DishDef> = {
  turnipSoup: { id: 'turnipSoup', name: 'Turnip Soup', sellPrice: 80, energyRestore: 40, icon: '🍲', description: 'Warm bowl · 2 Turnips · +40⚡' },
  omelette: { id: 'omelette', name: 'Fluffy Omelette', sellPrice: 95, energyRestore: 45, icon: '🍳', description: 'Golden fold · 2 Eggs · +45⚡' },
  strawberryJam: { id: 'strawberryJam', name: 'Strawberry Jam', sellPrice: 130, energyRestore: 50, icon: '🫙', description: 'Sweet jar · 2 Strawberries · +50⚡' },
  grilledKoi: { id: 'grilledKoi', name: 'Grilled Koi', sellPrice: 140, energyRestore: 60, icon: '🍱', description: 'Glazed fillet · 1 Koi + 1 Fruit · +60⚡' },
  pumpkinPie: { id: 'pumpkinPie', name: 'Pumpkin Pie', sellPrice: 200, energyRestore: 80, icon: '🥧', description: 'Spiced classic · 1 Pumpkin + 1 Fruit · +80⚡' },
};

export const RECIPES: RecipeDef[] = [
  { dishId: 'turnipSoup', ingredients: [{ kind: 'crop', id: 'turnip', qty: 2, label: '2 Turnips' }] },
  { dishId: 'omelette', ingredients: [{ kind: 'egg', qty: 2, label: '2 Eggs' }] },
  { dishId: 'strawberryJam', ingredients: [{ kind: 'crop', id: 'strawberry', qty: 2, label: '2 Strawberries' }] },
  {
    dishId: 'grilledKoi',
    ingredients: [
      { kind: 'fish', id: 'koi', qty: 1, label: '1 Koi' },
      { kind: 'any_fruit', qty: 1, label: '1 Fruit' },
    ],
  },
  {
    dishId: 'pumpkinPie',
    ingredients: [
      { kind: 'crop', id: 'pumpkin', qty: 1, label: '1 Pumpkin' },
      { kind: 'any_fruit', qty: 1, label: '1 Fruit' },
    ],
  },
];

export function getIngredientHave(ing: RecipeIngredient, inv: InventoryState): number {
  if (ing.kind === 'crop' && ing.id) return inv.crops[ing.id as CropType] ?? 0;
  if (ing.kind === 'fish' && ing.id) return inv.fish[ing.id as FishType] ?? 0;
  if (ing.kind === 'egg') return inv.curiosities.egg ?? 0;
  return (inv.curiosities.apple ?? 0) + (inv.curiosities.orange ?? 0);
}

export function canCookRecipe(recipe: RecipeDef, inv: InventoryState): boolean {
  return recipe.ingredients.every((ing) => getIngredientHave(ing, inv) >= ing.qty);
}

export function cookRecipe(recipe: RecipeDef, inv: InventoryState): boolean {
  if (!canCookRecipe(recipe, inv)) return false;
  for (const ing of recipe.ingredients) {
    if (ing.kind === 'crop' && ing.id) {
      inv.crops[ing.id as CropType] -= ing.qty;
    } else if (ing.kind === 'fish' && ing.id) {
      inv.fish[ing.id as FishType] -= ing.qty;
    } else if (ing.kind === 'egg') {
      inv.curiosities.egg -= ing.qty;
    } else {
      let rem = ing.qty;
      const takeApple = Math.min(inv.curiosities.apple ?? 0, rem);
      inv.curiosities.apple -= takeApple;
      rem -= takeApple;
      if (rem > 0) inv.curiosities.orange -= rem;
    }
  }
  inv.dishes[recipe.dishId] = (inv.dishes[recipe.dishId] ?? 0) + 1;
  return true;
}

export function rollFishForBiome(
  biome: WaterBiome,
  isGoldRod: boolean,
  allowNocturnalOcean = false,
): FishType {
  const pool = FISH_ORDER.filter((id) => {
    if (FISH_DEFS[id].biome !== biome) return false;
    if (!allowNocturnalOcean && (id === 'moonfish' || id === 'lanternSquid')) return false;
    return true;
  });
  const weighted = pool.map((id) => {
    const def = FISH_DEFS[id];
    const w = def.isRare && isGoldRod ? def.weight * 2.2 : def.weight;
    return { id, w };
  });
  const total = weighted.reduce((sum, entry) => sum + entry.w, 0);
  let r = Math.random() * total;
  for (const entry of weighted) {
    r -= entry.w;
    if (r <= 0) return entry.id;
  }
  return pool[0] ?? 'minnow';
}

export function rollRandomFish(): FishType {
  return rollFishForBiome('river', false);
}

export function getTotalCount<T extends string>(record: Record<T, number>): number {
  let total = 0;
  for (const k of Object.keys(record) as T[]) {
    total += record[k] ?? 0;
  }
  return total;
}

export function depositInventory(inventory: InventoryState): void {
  for (const category of Object.keys(inventory.shippingBin) as (keyof ShippingBinState)[]) {
    const items: Record<string, number> = inventory[category];
    const bin: Record<string, number> = inventory.shippingBin[category];
    for (const id of Object.keys(bin)) {
      bin[id] += items[id];
      items[id] = 0;
    }
  }
}

export function computeShippingPayout(bin: ShippingBinState): { totalItems: number; totalCoins: number } {
  let totalItems = 0;
  let totalCoins = 0;
  for (const id of CROP_ORDER) {
    const qty = bin.crops[id] ?? 0;
    totalItems += qty;
    totalCoins += qty * CROP_DEFS[id].sellPrice;
  }
  for (const id of FISH_ORDER) {
    const qty = bin.fish[id] ?? 0;
    totalItems += qty;
    totalCoins += qty * FISH_DEFS[id].sellPrice;
  }
  for (const id of CURIOSITY_ORDER) {
    const qty = bin.curiosities[id] ?? 0;
    totalItems += qty;
    totalCoins += qty * CURIOSITY_DEFS[id].sellPrice;
  }
  for (const id of DISH_ORDER) {
    const qty = bin.dishes[id] ?? 0;
    totalItems += qty;
    totalCoins += qty * DISH_DEFS[id].sellPrice;
  }
  for (const id of ORE_ORDER) {
    const qty = bin.ores[id] ?? 0;
    totalItems += qty;
    totalCoins += qty * ORE_DEFS[id].sellPrice;
  }
  for (const id of ARTISAN_ORDER) {
    const qty = bin.artisan[id] ?? 0;
    totalItems += qty;
    totalCoins += qty * ARTISAN_DEFS[id].sellPrice;
  }
  for (const id of BUG_ORDER) {
    const qty = bin.bugs[id] ?? 0;
    totalItems += qty;
    totalCoins += qty * BUG_DEFS[id].sellPrice;
  }
  return { totalItems, totalCoins };
}
