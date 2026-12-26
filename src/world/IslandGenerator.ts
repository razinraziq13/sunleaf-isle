import {
  GRID_SIZE,
  type FastTravelId,
  type GridCoord,
  type NpcId,
  type RampDir,
  type TileCell,
  type WaterBiome,
} from '../types';

export const ZONES = {
  FARM_PLOT: { x0: 18, z0: 46, x1: 47, z1: 73 },
  TOWN: { x0: 52, z0: 42, x1: 80, z1: 72 },
  PINE_WOODS: { x0: 10, z0: 10, x1: 51, z1: 45 },
  CLIFF: { x0: 52, z0: 10, x1: 118, z1: 41 },
  BEACH: { x0: 10, z0: 86, x1: 118, z1: 127 },
  MEADOW: { x0: 81, z0: 42, x1: 118, z1: 85 },
} as const;

export const FARM_PLOT_BOUNDS = ZONES.FARM_PLOT;
export const GREENHOUSE_BOUNDS = { x0: 38, z0: 49, x1: 40, z1: 51 };

export function isInsideGreenhouse(gx: number, gz: number): boolean {
  return (
    gx >= GREENHOUSE_BOUNDS.x0 &&
    gx <= GREENHOUSE_BOUNDS.x1 &&
    gz >= GREENHOUSE_BOUNDS.z0 &&
    gz <= GREENHOUSE_BOUNDS.z1
  );
}

export function isInsideFarmPlot(gx: number, gz: number): boolean {
  return (
    gx >= FARM_PLOT_BOUNDS.x0 &&
    gx <= FARM_PLOT_BOUNDS.x1 &&
    gz >= FARM_PLOT_BOUNDS.z0 &&
    gz <= FARM_PLOT_BOUNDS.z1
  );
}

export interface WalkabilityReport {
  reachableCount: number;
  allZonesReachable: boolean;
  unreachableTargets: string[];
}

export interface FastTravelSignpost {
  id: FastTravelId;
  label: string;
  tile: GridCoord;
  spawnTile: GridCoord;
}

export interface DistrictLabel {
  name: string;
  gx: number;
  gz: number;
}

export interface IslandLayout {
  grid: TileCell[][];
  tentAnchor: GridCoord;
  tentTiles: GridCoord[];
  binTile: GridCoord;
  coopAnchor: GridCoord;
  coopTiles: GridCoord[];
  barnAnchor: GridCoord;
  barnTiles: GridCoord[];
  farmPondRect: { x0: number; z0: number; x1: number; z1: number };
  shopAnchor: GridCoord;
  shopTiles: GridCoord[];
  fountainTile: GridCoord;
  blacksmithAnchor: GridCoord;
  blacksmithTiles: GridCoord[];
  bramTile: GridCoord;
  cafeAnchor: GridCoord;
  cafeTiles: GridCoord[];
  noraTile: GridCoord;
  cafeTableTiles: GridCoord[];
  floraAnchor: GridCoord;
  floraTiles: GridCoord[];
  floraNpcTile: GridCoord;
  schoolAnchor: GridCoord;
  schoolTiles: GridCoord[];
  flagpoleTile: GridCoord;
  libraryAnchor: GridCoord;
  libraryTiles: GridCoord[];
  libraryDoorTile: GridCoord;
  readingBenchTile: GridCoord;
  fountainBenchTiles: GridCoord[];
  streetlampTiles: GridCoord[];
  campfireTile: GridCoord;
  bulletinTile: GridCoord;
  plazaLogTiles: GridCoord[];
  villagerCottages: { id: 'milo' | 'luna' | 'hana' | 'idris'; anchor: GridCoord; roofColor: number }[];
  caveEntranceAnchor: GridCoord;
  caveEntranceTiles: GridCoord[];
  caveDoorTile: GridCoord;
  museumAnchor: GridCoord;
  museumTiles: GridCoord[];
  museumDoorTile: GridCoord;
  pierBoatTile: GridCoord;
  overlookBenchTile: GridCoord;
  waterfallRect: { x0: number; z0: number; x1: number; z1: number };
  koiPondRect: { x0: number; z0: number; x1: number; z1: number };
  pierRect: { x0: number; z0: number; x1: number; z1: number };
  fastTravelSignposts: FastTravelSignpost[];
  fruitTreePlacements: { gx: number; gz: number; fruit: 'apple' | 'orange' }[];
  pineStumps: GridCoord[];
  districtLabels: DistrictLabel[];
  npcHomes: Record<NpcId, GridCoord>;
  spawnTile: GridCoord;
  treeTiles: { gx: number; gz: number; variant: 'pine' | 'round' | 'blossom' }[];
  flowerTiles: { gx: number; gz: number; color: number }[];
  walkability: WalkabilityReport;
}

export function getWaterBiome(gx: number, gz: number, layout: IslandLayout, isCave: boolean): WaterBiome {
  if (isCave) return 'cave';
  const kp = layout.koiPondRect;
  if (gx >= kp.x0 && gx <= kp.x1 && gz >= kp.z0 && gz <= kp.z1) return 'lake';
  const fp = layout.farmPondRect;
  if (gx >= fp.x0 && gx <= fp.x1 && gz >= fp.z0 && gz <= fp.z1) return 'lake';
  if (gx >= 85 && gx <= 87 && gz >= 33 && gz <= 93) return 'river';
  return 'ocean';
}

function setRect(
  grid: TileCell[][],
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  type: TileCell['type'],
  elevation: number,
  noProp = false,
): void {
  for (let gz = Math.max(0, z0); gz <= Math.min(GRID_SIZE - 1, z1); gz++) {
    for (let gx = Math.max(0, x0); gx <= Math.min(GRID_SIZE - 1, x1); gx++) {
      grid[gz][gx] = { gx, gz, type, elevation, ...(noProp ? { noProp: true } : {}) };
    }
  }
}

function makeRamp(grid: TileCell[][], gx: number, gz: number, lowElev: number, dir: RampDir): void {
  grid[gz][gx] = { gx, gz, type: 'ramp', elevation: lowElev, rampDir: dir, noProp: true };
}

function makeBridge(grid: TileCell[][], gx: number, gz: number, elevation = 1): void {
  grid[gz][gx] = { gx, gz, type: 'bridge', elevation, noProp: true };
}

function hash2(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function isStepValid(from: TileCell, to: TileCell): boolean {
  if (to.type === 'water' || to.blocked) return false;
  if (from.type === 'ramp') {
    return to.elevation === from.elevation || to.elevation === from.elevation + 1;
  }
  if (to.type === 'ramp') {
    return from.elevation === to.elevation || from.elevation === to.elevation + 1;
  }
  return from.elevation === to.elevation;
}

export function generateIsland(): IslandLayout {
  const grid: TileCell[][] = [];
  for (let gz = 0; gz < GRID_SIZE; gz++) {
    const row: TileCell[] = [];
    for (let gx = 0; gx < GRID_SIZE; gx++) {
      row.push({ gx, gz, type: 'water', elevation: 0 });
    }
    grid.push(row);
  }

  // 1. Generous rounded-rectangle landmass (128x128 with wide ocean horizon, zero inland puddles)
  const cx = 63.5;
  const cz = 58.0;
  for (let gz = 10; gz <= 104; gz++) {
    for (let gx = 10; gx <= 116; gx++) {
      const dx = (gx - cx) / 51.0;
      const dz = (gz - cz) / 44.0;
      const d = Math.pow(Math.abs(dx), 4.0) + Math.pow(Math.abs(dz), 4.0);
      if (d <= 0.96) {
        grid[gz][gx].type = 'grass';
        grid[gz][gx].elevation = 1;
      } else if (d <= 1.12) {
        grid[gz][gx].type = 'sand';
        grid[gz][gx].elevation = 0;
      }
    }
  }

  // Ensure smooth sandy outer beach rim
  for (let gz = 1; gz < GRID_SIZE - 1; gz++) {
    for (let gx = 1; gx < GRID_SIZE - 1; gx++) {
      if (grid[gz][gx].type === 'grass') {
        const touchesWater =
          grid[gz - 1][gx].type === 'water' ||
          grid[gz + 1][gx].type === 'water' ||
          grid[gz][gx - 1].type === 'water' ||
          grid[gz][gx + 1].type === 'water';
        if (touchesWater) {
          grid[gz][gx].type = 'sand';
          grid[gz][gx].elevation = 0;
        }
      }
    }
  }

  // --- DISTRICT 3: Whispering Pine Woods (North-West, elevation 2) ---
  setRect(grid, 18, 16, 54, 38, 'grass', 2);
  for (let gx = 28; gx <= 30; gx++) makeRamp(grid, gx, 39, 1, 'N');
  for (let gx = 44; gx <= 46; gx++) makeRamp(grid, gx, 39, 1, 'N');
  setRect(grid, 29, 34, 30, 38, 'dirt', 2, true);
  setRect(grid, 44, 34, 45, 38, 'dirt', 2, true);

  // --- DISTRICT 4: Lookout Cliff, Waterfall & Cave Entrance (North-East, elevation 2 & 3) ---
  setRect(grid, 66, 16, 106, 38, 'grass', 2);
  for (let gx = 72; gx <= 74; gx++) makeRamp(grid, gx, 39, 1, 'N');
  // Tier 2 scenic overlook + Underground Cave Entrance (elevation 3)
  setRect(grid, 82, 18, 104, 32, 'grass', 3);
  for (let gz = 25; gz <= 27; gz++) makeRamp(grid, 81, gz, 2, 'E');
  setRect(grid, 82, 25, 97, 26, 'dirt', 3, true);
  setRect(grid, 95, 21, 96, 26, 'dirt', 3, true); // Clear 2-tile path right up to Cave Entrance

  // --- DISTRICT 1: Homestead Valley / Farm Plot (Center-West, 30x28 flat farmable grass) ---
  setRect(grid, FARM_PLOT_BOUNDS.x0, FARM_PLOT_BOUNDS.z0, FARM_PLOT_BOUNDS.x1, FARM_PLOT_BOUNDS.z1, 'grass', 1);
  // Small Farm Pond in SE corner of Farm Plot (fishable 'lake' biome)
  const farmPondRect = { x0: 42, z0: 68, x1: 44, z1: 69 };
  setRect(grid, farmPondRect.x0, farmPondRect.z0, farmPondRect.x1, farmPondRect.z1, 'water', 0);

  // --- DISTRICT 2: Sunlit Town (Aligned cobblestone base inside ZONES.TOWN) ---
  setRect(grid, ZONES.TOWN.x0, ZONES.TOWN.z0, ZONES.TOWN.x1, ZONES.TOWN.z1, 'grass', 1);
  // Main Town paved grid so every building & stall sits squarely on cobblestone
  setRect(grid, 53, 45, 78, 69, 'dirt', 1, true);
  // Paved Museum forecourt & West Gate Boulevard
  setRect(grid, 61, 43, 65, 45, 'dirt', 1, true);
  setRect(grid, 52, 55, 79, 57, 'dirt', 1, true); // 3-tile-wide main E-W Town Avenue
  setRect(grid, 62, 46, 64, 70, 'dirt', 1, true); // 3-tile-wide main N-S Town Avenue

  // --- DISTRICT 6: Wildflower Meadow & Koi Pond (East, elevation 1) ---
  setRect(grid, 89, 46, 112, 86, 'grass', 1);
  const koiPondRect = { x0: 98, z0: 62, x1: 104, z1: 67 };
  setRect(grid, koiPondRect.x0, koiPondRect.z0, koiPondRect.x1, koiPondRect.z1, 'water', 0);

  // --- MAIN RIVER flowing south from Waterfall straight into Southern Ocean ---
  const waterfallRect = { x0: 85, z0: 33, x1: 87, z1: 41 };
  setRect(grid, 85, 33, 87, 103, 'water', 0);
  // Ensure clean river bank grass on both sides
  setRect(grid, 82, 40, 84, 92, 'grass', 1);
  setRect(grid, 88, 40, 91, 92, 'grass', 1);

  // Two 3-tile-wide wooden bridges crossing the main river to Wildflower Meadow
  for (let gx = 85; gx <= 87; gx++) {
    for (let gz = 55; gz <= 57; gz++) makeBridge(grid, gx, gz, 1);
    for (let gz = 77; gz <= 79; gz++) makeBridge(grid, gx, gz, 1);
  }

  // --- DISTRICT 5: Golden Coast & 8-Tile Fishing Pier (South) ---
  setRect(grid, 18, 94, 84, 102, 'sand', 0);
  setRect(grid, 88, 94, 108, 102, 'sand', 0);
  setRect(grid, 14, 103, 114, 127, 'water', 0);
  // Keep river mouth open cleanly through the beach
  setRect(grid, 85, 94, 87, 103, 'water', 0);

  // Two 3-tile-wide beach ramps stepping down from elevation 1 -> elevation 0
  for (let gx = 36; gx <= 38; gx++) makeRamp(grid, gx, 93, 0, 'N');
  for (let gx = 62; gx <= 64; gx++) makeRamp(grid, gx, 93, 0, 'N');

  // Walkable 8-tile wooden Fishing Pier extending into the southern ocean!
  const pierRect = { x0: 62, z0: 103, x1: 64, z1: 110 };
  for (let gz = pierRect.z0; gz <= pierRect.z1; gz++) {
    for (let gx = pierRect.x0; gx <= pierRect.x1; gx++) {
      makeBridge(grid, gx, gz, 0);
    }
  }

  // --- CLEAN 2-TILE-WIDE COUNTRYSIDE FOOTPATHS (all marked noProp) ---
  setRect(grid, 25, 54, 33, 57, 'dirt', 1, true); // Homestead courtyard
  setRect(grid, 33, 55, 51, 56, 'dirt', 1, true); // Homestead -> Sunlit Town Gate (2 tiles wide)
  setRect(grid, 29, 40, 30, 54, 'dirt', 1, true); // Homestead -> Pine Woods West Ramp
  setRect(grid, 44, 40, 45, 54, 'dirt', 1, true); // Farm -> Pine Woods East Ramp (clear of [47,46] corner!)
  setRect(grid, 72, 40, 73, 45, 'dirt', 1, true); // Town -> Lookout Cliff Ramp & Cave
  setRect(grid, 79, 55, 84, 56, 'dirt', 1, true); // Town -> North River Bridge
  setRect(grid, 88, 55, 95, 56, 'dirt', 1, true); // North River Bridge -> Wildflower Meadow
  setRect(grid, 62, 70, 63, 92, 'dirt', 1, true); // Town -> Golden Coast East Beach Ramp & Fishing Pier
  setRect(grid, 37, 57, 38, 92, 'dirt', 1, true); // Homestead -> Golden Coast West Beach Ramp
  setRect(grid, 64, 77, 84, 78, 'dirt', 1, true); // South Avenue -> South River Bridge
  setRect(grid, 88, 77, 94, 78, 'dirt', 1, true); // South River Bridge -> Wildflower Meadow South

  // --- LANDMARKS ---
  const tentAnchor: GridCoord = { gx: 26, gz: 52 };
  const tentTiles: GridCoord[] = [
    { gx: 26, gz: 52 }, { gx: 27, gz: 52 },
    { gx: 26, gz: 53 }, { gx: 27, gz: 53 },
  ];
  const binTile: GridCoord = { gx: 31, gz: 53 };
  const spawnTile: GridCoord = { gx: 29, gz: 56 };

  // Reserved Chicken Coop & Cozy Barn spots inside Farm Plot
  const coopAnchor: GridCoord = { gx: 22, gz: 60 };
  const coopTiles: GridCoord[] = [
    { gx: 22, gz: 60 }, { gx: 23, gz: 60 },
    { gx: 22, gz: 61 }, { gx: 23, gz: 61 },
  ];
  const barnAnchor: GridCoord = { gx: 22, gz: 66 };
  const barnTiles: GridCoord[] = [
    { gx: 22, gz: 66 }, { gx: 23, gz: 66 }, { gx: 24, gz: 66 },
    { gx: 22, gz: 67 }, { gx: 23, gz: 67 }, { gx: 24, gz: 67 },
  ];

  // --- SUNLIT TOWN LANDMARKS (all squarely on paved cobblestone pads) ---
  // Market Row (North-West plaza pad, clear of main avenues)
  const shopAnchor: GridCoord = { gx: 54, gz: 49 };
  const shopTiles: GridCoord[] = [
    { gx: 54, gz: 49 }, { gx: 55, gz: 49 },
    { gx: 54, gz: 50 }, { gx: 55, gz: 50 },
  ];
  const cafeAnchor: GridCoord = { gx: 58, gz: 49 };
  const cafeTiles: GridCoord[] = [
    { gx: 58, gz: 49 }, { gx: 59, gz: 49 },
    { gx: 58, gz: 50 }, { gx: 59, gz: 50 },
  ];
  const noraTile: GridCoord = { gx: 58, gz: 51 };
  const cafeTableTiles: GridCoord[] = [{ gx: 57, gz: 52 }, { gx: 59, gz: 52 }];

  // Flora's Flower & Decor Stall (South-West Market pad)
  const floraAnchor: GridCoord = { gx: 54, gz: 60 };
  const floraTiles: GridCoord[] = [
    { gx: 54, gz: 60 }, { gx: 55, gz: 60 },
    { gx: 54, gz: 61 }, { gx: 55, gz: 61 },
  ];
  const floraNpcTile: GridCoord = { gx: 56, gz: 61 };

  // Village School & Cozy Public Library (North-East Education Quarter)
  const schoolAnchor: GridCoord = { gx: 68, gz: 47 };
  const schoolTiles: GridCoord[] = [
    { gx: 68, gz: 47 }, { gx: 69, gz: 47 }, { gx: 70, gz: 47 },
    { gx: 68, gz: 48 }, { gx: 69, gz: 48 }, { gx: 70, gz: 48 },
  ];
  const flagpoleTile: GridCoord = { gx: 67, gz: 49 };

  const libraryAnchor: GridCoord = { gx: 74, gz: 47 };
  const libraryTiles: GridCoord[] = [
    { gx: 74, gz: 47 }, { gx: 75, gz: 47 }, { gx: 76, gz: 47 },
    { gx: 74, gz: 48 }, { gx: 75, gz: 48 }, { gx: 76, gz: 48 },
  ];
  const libraryDoorTile: GridCoord = { gx: 75, gz: 49 };
  const readingBenchTile: GridCoord = { gx: 73, gz: 49 };

  // Town Square Fountain, Benches, Notice Board & Campfire
  const fountainTile: GridCoord = { gx: 63, gz: 60 };
  const fountainBenchTiles: GridCoord[] = [{ gx: 60, gz: 60 }, { gx: 66, gz: 60 }];
  const campfireTile: GridCoord = { gx: 58, gz: 63 };
  const bulletinTile: GridCoord = { gx: 60, gz: 54 };
  const plazaLogTiles: GridCoord[] = [{ gx: 57, gz: 64 }, { gx: 59, gz: 64 }];

  const blacksmithAnchor: GridCoord = { gx: 68, gz: 60 };
  const blacksmithTiles: GridCoord[] = [
    { gx: 68, gz: 60 }, { gx: 69, gz: 60 },
    { gx: 68, gz: 61 }, { gx: 69, gz: 61 },
  ];
  const bramTile: GridCoord = { gx: 70, gz: 61 };

  // Streetlamps neatly outside avenues and footpaths
  const streetlampTiles: GridCoord[] = [
    { gx: 53, gz: 54 },
    { gx: 61, gz: 54 },
    { gx: 65, gz: 54 },
    { gx: 78, gz: 54 },
    { gx: 53, gz: 58 },
    { gx: 61, gz: 58 },
    { gx: 65, gz: 58 },
    { gx: 78, gz: 58 },
    { gx: 61, gz: 68 },
    { gx: 65, gz: 68 },
  ];

  // 4 Cozy Villager Houses lining the east/south residential lane
  const villagerCottages: IslandLayout['villagerCottages'] = [
    { id: 'milo', anchor: { gx: 74, gz: 59 }, roofColor: 0x6ea86a },
    { id: 'luna', anchor: { gx: 74, gz: 64 }, roofColor: 0x4b9aa8 },
    { id: 'hana', anchor: { gx: 68, gz: 66 }, roofColor: 0xd46f55 },
    { id: 'idris', anchor: { gx: 54, gz: 66 }, roofColor: 0xb8824d },
  ];

  // Cave Entrance on NE Lookout Cliff (tier 2, elevation 3)
  const caveEntranceAnchor: GridCoord = { gx: 96, gz: 19 };
  const caveEntranceTiles: GridCoord[] = [
    { gx: 95, gz: 19 }, { gx: 96, gz: 19 }, { gx: 97, gz: 19 },
    { gx: 95, gz: 20 }, { gx: 96, gz: 20 }, { gx: 97, gz: 20 },
  ];
  const caveDoorTile: GridCoord = { gx: 96, gz: 21 };

  // Town Museum on north center paved forecourt
  const museumAnchor: GridCoord = { gx: 62, gz: 44 };
  const museumTiles: GridCoord[] = [
    { gx: 62, gz: 44 }, { gx: 63, gz: 44 }, { gx: 64, gz: 44 },
    { gx: 62, gz: 45 }, { gx: 63, gz: 45 }, { gx: 64, gz: 45 },
  ];
  const museumDoorTile: GridCoord = { gx: 63, gz: 46 };

  // Repairable rowboat at the south tip of the Golden Coast Fishing Pier
  const pierBoatTile: GridCoord = { gx: 63, gz: 111 };

  const overlookBenchTile: GridCoord = { gx: 92, gz: 24 };

  const fastTravelSignposts: FastTravelSignpost[] = [
    { id: 'homestead', label: 'Homestead Valley', tile: { gx: 34, gz: 53 }, spawnTile: { gx: 34, gz: 55 } },
    { id: 'plaza', label: 'Sunlit Town', tile: { gx: 52, gz: 59 }, spawnTile: { gx: 53, gz: 56 } },
    { id: 'pineWoods', label: 'Pine Woods', tile: { gx: 32, gz: 34 }, spawnTile: { gx: 30, gz: 36 } },
    { id: 'goldenCoast', label: 'Golden Coast', tile: { gx: 60, gz: 97 }, spawnTile: { gx: 60, gz: 99 } },
  ];

  const fruitTreePlacements: IslandLayout['fruitTreePlacements'] = [
    { gx: 20, gz: 50, fruit: 'apple' },
    { gx: 20, gz: 55, fruit: 'orange' },
    { gx: 20, gz: 66, fruit: 'apple' },
    { gx: 20, gz: 70, fruit: 'orange' },
    { gx: 24, gz: 28, fruit: 'apple' },
    { gx: 42, gz: 24, fruit: 'orange' },
  ];

  const pineStumps: GridCoord[] = [
    { gx: 22, gz: 22 }, { gx: 36, gz: 26 }, { gx: 48, gz: 21 },
  ];

  const districtLabels: DistrictLabel[] = [
    { name: 'Farm Plot', gx: 32, gz: 64 },
    { name: 'Cozy Town', gx: 64, gz: 54 },
    { name: 'Pine Woods', gx: 36, gz: 26 },
    { name: 'Lookout & Cave', gx: 94, gz: 24 },
    { name: 'Golden Coast', gx: 50, gz: 99 },
    { name: 'Wildflower Meadow', gx: 101, gz: 54 },
  ];

  const npcHomes: Record<NpcId, GridCoord> = {
    milo: { gx: 43, gz: 59 },
    pip: { gx: 54, gz: 50 },
    luna: { gx: 56, gz: 98 },
  };

  // Track all blocked tiles for BFS & tree-clearance
  const tempBlocked = new Set<string>();
  const blockRect = (x0: number, z0: number, x1: number, z1: number): void => {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) tempBlocked.add(`${x},${z}`);
  };
  for (const t of tentTiles) tempBlocked.add(`${t.gx},${t.gz}`);
  tempBlocked.add(`${binTile.gx},${binTile.gz}`);
  for (const s of shopTiles) tempBlocked.add(`${s.gx},${s.gz}`);
  tempBlocked.add(`${fountainTile.gx},${fountainTile.gz}`);
  for (const fb of fountainBenchTiles) tempBlocked.add(`${fb.gx},${fb.gz}`);
  for (const b of blacksmithTiles) tempBlocked.add(`${b.gx},${b.gz}`);
  tempBlocked.add(`${bramTile.gx},${bramTile.gz}`);
  for (const c of cafeTiles) tempBlocked.add(`${c.gx},${c.gz}`);
  tempBlocked.add(`${noraTile.gx},${noraTile.gz}`);
  for (const ct of cafeTableTiles) tempBlocked.add(`${ct.gx},${ct.gz}`);
  for (const fl of floraTiles) tempBlocked.add(`${fl.gx},${fl.gz}`);
  tempBlocked.add(`${floraNpcTile.gx},${floraNpcTile.gz}`);
  for (const sc of schoolTiles) tempBlocked.add(`${sc.gx},${sc.gz}`);
  tempBlocked.add(`${flagpoleTile.gx},${flagpoleTile.gz}`);
  for (const lb of libraryTiles) tempBlocked.add(`${lb.gx},${lb.gz}`);
  tempBlocked.add(`${readingBenchTile.gx},${readingBenchTile.gz}`);
  for (const sl of streetlampTiles) tempBlocked.add(`${sl.gx},${sl.gz}`);
  tempBlocked.add(`${campfireTile.gx},${campfireTile.gz}`);
  tempBlocked.add(`${bulletinTile.gx},${bulletinTile.gz}`);
  for (const l of plazaLogTiles) tempBlocked.add(`${l.gx},${l.gz}`);
  for (const vc of villagerCottages) blockRect(vc.anchor.gx, vc.anchor.gz, vc.anchor.gx + 1, vc.anchor.gz + 1);
  for (const ce of caveEntranceTiles) tempBlocked.add(`${ce.gx},${ce.gz}`);
  for (const mt of museumTiles) tempBlocked.add(`${mt.gx},${mt.gz}`);
  tempBlocked.add(`${overlookBenchTile.gx},${overlookBenchTile.gz}`);
  for (const sp of fastTravelSignposts) tempBlocked.add(`${sp.tile.gx},${sp.tile.gz}`);
  for (const ft of fruitTreePlacements) tempBlocked.add(`${ft.gx},${ft.gz}`);
  for (const st of pineStumps) tempBlocked.add(`${st.gx},${st.gz}`);
  // Keep reserved Coop & Barn spots clear of trees/flowers (blocked once built)
  const coopClearSet = new Set<string>([
    ...coopTiles.map((c) => `${c.gx},${c.gz}`),
    ...barnTiles.map((b) => `${b.gx},${b.gz}`),
  ]);

  // 3-tile clear buffer around paths, ramps, bridges, doors, stalls, farm meadow, and town
  const isReservedForTrees = (gx: number, gz: number): boolean => {
    if (isInsideFarmPlot(gx, gz)) return true; // Farm Plot meadow
    if (gx >= ZONES.TOWN.x0 && gx <= ZONES.TOWN.x1 && gz >= ZONES.TOWN.z0 && gz <= ZONES.TOWN.z1) return true; // Sunlit Town
    if (gx >= 95 && gx <= 107 && gz >= 59 && gz <= 70) return true; // Koi Pond bank
    if (gx >= 93 && gx <= 100 && gz >= 18 && gz <= 28) return true; // Cave Entrance clearing
    const curCell = grid[gz]?.[gx];
    if (!curCell || curCell.type === 'dirt' || curCell.noProp) return true;
    for (let dz = -3; dz <= 3; dz++) {
      for (let dx = -3; dx <= 3; dx++) {
        const nb = grid[gz + dz]?.[gx + dx];
        if (!nb) continue;
        if (nb.type === 'dirt' || nb.type === 'ramp' || nb.type === 'bridge' || nb.noProp) return true;
      }
    }
    if (gx >= 82 && gx <= 95 && gz >= 22 && gz <= 29) return true;
    return false;
  };

  const treeSet = new Set<string>();
  const treeTiles: IslandLayout['treeTiles'] = [];
  for (let gz = 14; gz <= 90; gz += 3) {
    for (let gx = 14; gx <= 112; gx += 3) {
      const cell = grid[gz]?.[gx];
      if (!cell || cell.type !== 'grass') continue;
      if (isReservedForTrees(gx, gz) || tempBlocked.has(`${gx},${gz}`) || coopClearSet.has(`${gx},${gz}`)) continue;
      const h = hash2(gx * 1.3, gz * 1.9);
      const inPineWoods = gx >= 18 && gx <= 54 && gz >= 16 && gz <= 38;
      const inMeadow = gx >= 89 && gz >= 46;
      const threshold = inPineWoods ? 0.25 : inMeadow ? 0.68 : 0.56;
      if (h > threshold) {
        const key = `${gx},${gz}`;
        treeSet.add(key);
        const variant: 'pine' | 'round' | 'blossom' = inPineWoods
          ? 'pine'
          : inMeadow
            ? (h > 0.8 ? 'blossom' : 'round')
            : (h > 0.82 ? 'blossom' : h > 0.68 ? 'pine' : 'round');
        treeTiles.push({ gx, gz, variant });
      }
    }
  }

  // Wildflower scatter (extra lush in Wildflower Meadow!)
  const flowerPalette = [0xffe066, 0xff9eb5, 0xffffff, 0xc3b1f0, 0xffb380];
  const flowerTiles: IslandLayout['flowerTiles'] = [];
  for (let gz = 14; gz <= 92; gz += 2) {
    for (let gx = 14; gx <= 112; gx += 2) {
      const cell = grid[gz]?.[gx];
      if (!cell || cell.type !== 'grass') continue;
      if (gx >= 21 && gx <= 45 && gz >= 49 && gz <= 71) continue; // keep core farm plot clear
      if (treeSet.has(`${gx},${gz}`) || tempBlocked.has(`${gx},${gz}`) || coopClearSet.has(`${gx},${gz}`)) continue;
      const inMeadow = gx >= 89 && gx <= 112 && gz >= 46 && gz <= 86;
      const h = hash2(gx * 2.3 + 5, gz * 1.7 + 11);
      if (h > (inMeadow ? 0.55 : 0.86)) {
        flowerTiles.push({ gx, gz, color: flowerPalette[Math.floor(hash2(gx + 13, gz + 7) * flowerPalette.length)] });
      }
    }
  }

  // Automated BFS flood-fill confirming 100% reachability across all districts!
  const walkability = runWalkabilityBFS(grid, spawnTile, tempBlocked, treeSet, {
    cottageDoor: { gx: 26, gz: 54 },
    shippingBinFront: { gx: 31, gz: 54 },
    coopFront: { gx: 22, gz: 62 },
    barnFront: { gx: 23, gz: 68 },
    farmPondBank: { gx: 41, gz: 68 },
    shopStallFront: { gx: 54, gz: 51 },
    fountainFront: { gx: 63, gz: 61 },
    blacksmithFront: { gx: 68, gz: 62 },
    cafeFront: { gx: 58, gz: 52 },
    floraFront: { gx: 55, gz: 62 },
    schoolYard: { gx: 69, gz: 49 },
    libraryDoor: libraryDoorTile,
    residentialLane: { gx: 72, gz: 63 },
    campfireFront: { gx: 58, gz: 64 },
    bulletinFront: { gx: 60, gz: 55 },
    pineWoodsCenter: { gx: 36, gz: 34 },
    pineWoodsRampW: { gx: 29, gz: 39 },
    pineWoodsRampE: { gx: 45, gz: 39 },
    lookoutCliffTier1: { gx: 73, gz: 34 },
    lookoutBenchFront: { gx: 92, gz: 25 },
    caveDoor: caveDoorTile,
    museumDoor: museumDoorTile,
    northBridge: { gx: 86, gz: 56 },
    southBridge: { gx: 86, gz: 78 },
    koiPondBank: { gx: 97, gz: 64 },
    goldenCoastWest: { gx: 37, gz: 96 },
    fishingPierTip: { gx: 63, gz: 109 },
    ...Object.fromEntries(fastTravelSignposts.map((sp) => [`sign_${sp.id}`, sp.spawnTile])),
  });

  if (!walkability.allZonesReachable) {
    console.warn('128x128 Island BFS walkability warning:', walkability.unreachableTargets);
  }

  return {
    grid,
    tentAnchor,
    tentTiles,
    binTile,
    coopAnchor,
    coopTiles,
    barnAnchor,
    barnTiles,
    farmPondRect,
    shopAnchor,
    shopTiles,
    fountainTile,
    blacksmithAnchor,
    blacksmithTiles,
    bramTile,
    cafeAnchor,
    cafeTiles,
    noraTile,
    cafeTableTiles,
    floraAnchor,
    floraTiles,
    floraNpcTile,
    schoolAnchor,
    schoolTiles,
    flagpoleTile,
    libraryAnchor,
    libraryTiles,
    libraryDoorTile,
    readingBenchTile,
    fountainBenchTiles,
    streetlampTiles,
    campfireTile,
    bulletinTile,
    plazaLogTiles,
    villagerCottages,
    caveEntranceAnchor,
    caveEntranceTiles,
    caveDoorTile,
    museumAnchor,
    museumTiles,
    museumDoorTile,
    pierBoatTile,
    overlookBenchTile,
    waterfallRect,
    koiPondRect,
    pierRect,
    fastTravelSignposts,
    fruitTreePlacements,
    pineStumps,
    districtLabels,
    npcHomes,
    spawnTile,
    treeTiles,
    flowerTiles,
    walkability,
  };
}

function runWalkabilityBFS(
  grid: TileCell[][],
  start: GridCoord,
  blockedProps: Set<string>,
  treeSet: Set<string>,
  targets: Record<string, GridCoord>,
): WalkabilityReport {
  const isBlocked = (gx: number, gz: number): boolean =>
    blockedProps.has(`${gx},${gz}`) || treeSet.has(`${gx},${gz}`);

  const visited = new Set<string>();
  const queue: GridCoord[] = [start];
  visited.add(`${start.gx},${start.gz}`);
  const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const fromCell = grid[cur.gz]?.[cur.gx];
    if (!fromCell) continue;
    for (const [dx, dz] of dirs) {
      const nx = cur.gx + dx;
      const nz = cur.gz + dz;
      const key = `${nx},${nz}`;
      if (visited.has(key) || isBlocked(nx, nz)) continue;
      const toCell = grid[nz]?.[nx];
      if (!toCell) continue;
      if (isStepValid(fromCell, toCell)) {
        visited.add(key);
        queue.push({ gx: nx, gz: nz });
      }
    }
  }

  const unreachableTargets: string[] = [];
  for (const [label, coord] of Object.entries(targets)) {
    if (!visited.has(`${coord.gx},${coord.gz}`)) {
      unreachableTargets.push(`${label}(${coord.gx},${coord.gz})`);
    }
  }
  return {
    reachableCount: visited.size,
    allZonesReachable: unreachableTargets.length === 0,
    unreachableTargets,
  };
}
