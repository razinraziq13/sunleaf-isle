import {
  GRID_SIZE,
  type FastTravelId,
  type GridCoord,
  type NpcId,
  type RampDir,
  type TileCell,
  type WaterBiome,
} from '../types';

export const FARM_PLOT_BOUNDS = { x0: 18, z0: 46, x1: 47, z1: 73 };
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
  streetlampTiles: GridCoord[];
  campfireTile: GridCoord;
  bulletinTile: GridCoord;
  plazaLogTiles: GridCoord[];
  villagerCottages: { id: 'milo' | 'luna'; anchor: GridCoord; roofColor: number }[];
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
): void {
  for (let gz = Math.max(0, z0); gz <= Math.min(GRID_SIZE - 1, z1); gz++) {
    for (let gx = Math.max(0, x0); gx <= Math.min(GRID_SIZE - 1, x1); gx++) {
      grid[gz][gx] = { gx, gz, type, elevation };
    }
  }
}

function makeRamp(grid: TileCell[][], gx: number, gz: number, lowElev: number, dir: RampDir): void {
  grid[gz][gx] = { gx, gz, type: 'ramp', elevation: lowElev, rampDir: dir };
}

function makeBridge(grid: TileCell[][], gx: number, gz: number, elevation = 1): void {
  grid[gz][gx] = { gx, gz, type: 'bridge', elevation };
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
  for (let gx = 46; gx <= 48; gx++) makeRamp(grid, gx, 39, 1, 'N');
  setRect(grid, 28, 34, 30, 38, 'dirt', 2);
  setRect(grid, 46, 34, 48, 38, 'dirt', 2);

  // --- DISTRICT 4: Lookout Cliff, Waterfall & Cave Entrance (North-East, elevation 2 & 3) ---
  setRect(grid, 66, 16, 106, 38, 'grass', 2);
  for (let gx = 72; gx <= 74; gx++) makeRamp(grid, gx, 39, 1, 'N');
  // Tier 2 scenic overlook + Underground Cave Entrance (elevation 3)
  setRect(grid, 82, 18, 104, 32, 'grass', 3);
  for (let gz = 25; gz <= 27; gz++) makeRamp(grid, 81, gz, 2, 'E');
  setRect(grid, 82, 25, 97, 27, 'dirt', 3);
  setRect(grid, 95, 21, 97, 27, 'dirt', 3); // Clear path right up to Cave Entrance

  // --- DISTRICT 1: Homestead Valley / Farm Plot (Center-West, 30x28 flat farmable grass) ---
  setRect(grid, FARM_PLOT_BOUNDS.x0, FARM_PLOT_BOUNDS.z0, FARM_PLOT_BOUNDS.x1, FARM_PLOT_BOUNDS.z1, 'grass', 1);
  // Small Farm Pond in SE corner of Farm Plot (fishable 'lake' biome)
  const farmPondRect = { x0: 42, z0: 68, x1: 44, z1: 69 };
  setRect(grid, farmPondRect.x0, farmPondRect.z0, farmPondRect.x1, farmPondRect.z1, 'water', 0);

  // --- DISTRICT 2: Full Cozy Town (Center, wide paved cobblestone/dirt square) ---
  setRect(grid, 52, 46, 76, 70, 'grass', 1);
  setRect(grid, 53, 49, 74, 65, 'dirt', 1);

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

  // --- CLEAN 3-TILE-WIDE CONNECTING PATHS ---
  setRect(grid, 25, 54, 33, 58, 'dirt', 1); // Homestead courtyard
  setRect(grid, 33, 55, 54, 57, 'dirt', 1); // Homestead -> Cozy Town boulevard
  setRect(grid, 28, 40, 30, 54, 'dirt', 1); // Homestead -> Pine Woods West Ramp
  setRect(grid, 46, 40, 48, 55, 'dirt', 1); // Plaza/Farm -> Pine Woods East Ramp
  setRect(grid, 72, 40, 74, 55, 'dirt', 1); // Town -> Lookout Cliff Ramp & Cave
  setRect(grid, 73, 55, 84, 57, 'dirt', 1); // Town -> North River Bridge
  setRect(grid, 88, 55, 95, 57, 'dirt', 1); // North River Bridge -> Wildflower Meadow
  setRect(grid, 62, 63, 64, 92, 'dirt', 1); // Town -> Golden Coast East Beach Ramp & Fishing Pier
  setRect(grid, 36, 58, 38, 92, 'dirt', 1); // Homestead -> Golden Coast West Beach Ramp
  setRect(grid, 64, 77, 84, 79, 'dirt', 1); // South Avenue -> South River Bridge
  setRect(grid, 88, 77, 94, 79, 'dirt', 1); // South River Bridge -> Wildflower Meadow South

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

  // Cozy Town landmarks
  const shopAnchor: GridCoord = { gx: 61, gz: 49 };
  const shopTiles: GridCoord[] = [
    { gx: 61, gz: 49 }, { gx: 62, gz: 49 },
    { gx: 61, gz: 50 }, { gx: 62, gz: 50 },
  ];
  const fountainTile: GridCoord = { gx: 63, gz: 54 };
  const campfireTile: GridCoord = { gx: 59, gz: 60 };
  const bulletinTile: GridCoord = { gx: 57, gz: 52 };
  const plazaLogTiles: GridCoord[] = [{ gx: 58, gz: 61 }, { gx: 60, gz: 61 }];

  const blacksmithAnchor: GridCoord = { gx: 69, gz: 58 };
  const blacksmithTiles: GridCoord[] = [
    { gx: 69, gz: 58 }, { gx: 70, gz: 58 },
    { gx: 69, gz: 59 }, { gx: 70, gz: 59 },
  ];
  const bramTile: GridCoord = { gx: 71, gz: 60 };

  const cafeAnchor: GridCoord = { gx: 54, gz: 58 };
  const cafeTiles: GridCoord[] = [
    { gx: 54, gz: 58 }, { gx: 55, gz: 58 },
    { gx: 54, gz: 59 }, { gx: 55, gz: 59 },
  ];
  const noraTile: GridCoord = { gx: 56, gz: 60 };

  const streetlampTiles: GridCoord[] = [
    { gx: 54, gz: 52 },
    { gx: 73, gz: 52 },
    { gx: 54, gz: 63 },
    { gx: 73, gz: 63 },
  ];

  const villagerCottages: IslandLayout['villagerCottages'] = [
    { id: 'milo', anchor: { gx: 54, gz: 48 }, roofColor: 0x6ea86a },
    { id: 'luna', anchor: { gx: 70, gz: 48 }, roofColor: 0x5c96c9 },
  ];

  // Cave Entrance on NE Lookout Cliff (tier 2, elevation 3)
  const caveEntranceAnchor: GridCoord = { gx: 96, gz: 19 };
  const caveEntranceTiles: GridCoord[] = [
    { gx: 95, gz: 19 }, { gx: 96, gz: 19 }, { gx: 97, gz: 19 },
    { gx: 95, gz: 20 }, { gx: 96, gz: 20 }, { gx: 97, gz: 20 },
  ];
  const caveDoorTile: GridCoord = { gx: 96, gz: 21 };

  // Town Museum on north side of Cozy Town
  const museumAnchor: GridCoord = { gx: 62, gz: 44 };
  const museumTiles: GridCoord[] = [
    { gx: 62, gz: 44 }, { gx: 63, gz: 44 }, { gx: 64, gz: 44 },
    { gx: 62, gz: 45 }, { gx: 63, gz: 45 }, { gx: 64, gz: 45 },
  ];
  const museumDoorTile: GridCoord = { gx: 63, gz: 46 };
  setRect(grid, 62, 46, 64, 49, 'dirt', 1);

  // Repairable rowboat at the south tip of the Golden Coast Fishing Pier
  const pierBoatTile: GridCoord = { gx: 63, gz: 111 };

  const overlookBenchTile: GridCoord = { gx: 92, gz: 24 };

  const fastTravelSignposts: FastTravelSignpost[] = [
    { id: 'homestead', label: 'Homestead Valley', tile: { gx: 34, gz: 54 }, spawnTile: { gx: 34, gz: 56 } },
    { id: 'plaza', label: 'Cozy Town', tile: { gx: 58, gz: 54 }, spawnTile: { gx: 58, gz: 56 } },
    { id: 'pineWoods', label: 'Pine Woods', tile: { gx: 32, gz: 34 }, spawnTile: { gx: 31, gz: 36 } },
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
    pip: { gx: 61, gz: 50 },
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
  for (const b of blacksmithTiles) tempBlocked.add(`${b.gx},${b.gz}`);
  tempBlocked.add(`${bramTile.gx},${bramTile.gz}`);
  for (const c of cafeTiles) tempBlocked.add(`${c.gx},${c.gz}`);
  tempBlocked.add(`${noraTile.gx},${noraTile.gz}`);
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
    if (gx >= 52 && gx <= 76 && gz >= 46 && gz <= 70) return true; // Cozy Town
    if (gx >= 95 && gx <= 107 && gz >= 59 && gz <= 70) return true; // Koi Pond bank
    if (gx >= 93 && gx <= 100 && gz >= 18 && gz <= 28) return true; // Cave Entrance clearing
    if (grid[gz]?.[gx]?.type === 'dirt') return true;
    for (let dz = -3; dz <= 3; dz++) {
      for (let dx = -3; dx <= 3; dx++) {
        const nb = grid[gz + dz]?.[gx + dx];
        if (!nb) continue;
        if (nb.type === 'dirt' || nb.type === 'ramp' || nb.type === 'bridge') return true;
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
    shopStallFront: { gx: 61, gz: 51 },
    fountainFront: { gx: 63, gz: 55 },
    blacksmithFront: { gx: 69, gz: 60 },
    cafeFront: { gx: 54, gz: 60 },
    campfireFront: { gx: 59, gz: 61 },
    bulletinFront: { gx: 57, gz: 53 },
    pineWoodsCenter: { gx: 36, gz: 34 },
    pineWoodsRampW: { gx: 29, gz: 39 },
    pineWoodsRampE: { gx: 47, gz: 39 },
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
