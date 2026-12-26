import {
  type FastTravelId,
  type GridCoord,
  type IslandArchetype,
  type MapSize,
  type NpcId,
  type RampDir,
  type TileCell,
  type WaterBiome,
} from '../types';

export const WORLD_SIZE = 600;

export interface ZoneRect {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

export interface WorldZones {
  FARM_PLOT: ZoneRect;
  PLOT_1: ZoneRect;
  PLOT_2: ZoneRect;
  NPC_FARM: ZoneRect;
  NPC_HOUSE: ZoneRect;
  TOWN: ZoneRect;
  CIVIC: ZoneRect;
  BEACH: ZoneRect;
  FOREST: ZoneRect;
  MINES: ZoneRect;
  MONSTER_ZONE: ZoneRect;
  RUINS: ZoneRect;
  WATCH_TOWER: ZoneRect;
  // Legacy aliases kept for compatibility with existing systems
  PINE_WOODS: ZoneRect;
  CLIFF: ZoneRect;
  MEADOW: ZoneRect;
}

/**
 * Single source of truth for the iconic handcrafted 600x600 Sunleaf Isle layout.
 * South-West Island: Beach/Pier (bottom), Town + Market/Forge (lower-left), NPC Farm (upper-left), Civic Quarter (right).
 * Main Northern Island: NPC House (bridgehead), Grandpa's Farm (west), Plot 1 (20k, north), Plot 2 (100k, east),
 *                       Deep Forest (center), Concentric Mountain & Mines (NE), Monster Zone (SE), Ruins (far SE).
 * South-East Offshore Island: Watch Light Tower Island.
 */
export const ZONES: WorldZones = {
  // Main Northern Island
  PLOT_1: { x0: 76, z0: 68, x1: 188, z1: 156 },
  FARM_PLOT: { x0: 76, z0: 164, x1: 188, z1: 262 },
  PLOT_2: { x0: 196, z0: 68, x1: 282, z1: 244 },
  NPC_HOUSE: { x0: 194, z0: 264, x1: 222, z1: 294 },
  FOREST: { x0: 290, z0: 66, x1: 374, z1: 292 },
  MINES: { x0: 380, z0: 62, x1: 534, z1: 204 },
  MONSTER_ZONE: { x0: 380, z0: 210, x1: 530, z1: 326 },
  RUINS: { x0: 428, z0: 332, x1: 532, z1: 410 },
  // South-West Island
  NPC_FARM: { x0: 84, z0: 350, x1: 184, z1: 408 },
  TOWN: { x0: 94, z0: 414, x1: 222, z1: 492 },
  CIVIC: { x0: 228, z0: 364, x1: 336, z1: 484 },
  BEACH: { x0: 94, z0: 494, x1: 338, z1: 562 },
  // South-East Offshore Island
  WATCH_TOWER: { x0: 446, z0: 456, x1: 526, z1: 536 },
  // Compatibility aliases
  PINE_WOODS: { x0: 290, z0: 66, x1: 374, z1: 292 },
  CLIFF: { x0: 380, z0: 62, x1: 534, z1: 204 },
  MEADOW: { x0: 196, z0: 68, x1: 282, z1: 244 },
};

export const FARM_PLOT_BOUNDS = ZONES.FARM_PLOT;
export const GREENHOUSE_BOUNDS: ZoneRect = { x0: 146, z0: 182, x1: 148, z1: 184 };

let plot1OwnedState = false;
let plot2OwnedState = false;

export function setFarmUnlockState(plot1Owned: boolean, plot2Owned: boolean): void {
  plot1OwnedState = plot1Owned;
  plot2OwnedState = plot2Owned;
}

function inRect(gx: number, gz: number, r: ZoneRect): boolean {
  return gx >= r.x0 && gx <= r.x1 && gz >= r.z0 && gz <= r.z1;
}

export function isInsideGreenhouse(gx: number, gz: number): boolean {
  return inRect(gx, gz, GREENHOUSE_BOUNDS);
}

export function isInsideFarmPlot(gx: number, gz: number): boolean {
  if (inRect(gx, gz, ZONES.FARM_PLOT)) return true;
  if (plot1OwnedState && inRect(gx, gz, ZONES.PLOT_1)) return true;
  if (plot2OwnedState && inRect(gx, gz, ZONES.PLOT_2)) return true;
  return false;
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
  coreOffset: number;
  greenhouseBounds: ZoneRect;
  mailboxTile: GridCoord;
  planterTiles: GridCoord[];
  size: MapSize;
  archetype: IslandArchetype;
  zones: WorldZones;
  grid: TileCell[][];
  tentAnchor: GridCoord;
  tentTiles: GridCoord[];
  binTile: GridCoord;
  coopAnchor: GridCoord;
  coopTiles: GridCoord[];
  barnAnchor: GridCoord;
  barnTiles: GridCoord[];
  farmPondRect: ZoneRect;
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
  waterfallRect: ZoneRect;
  koiPondRect: ZoneRect;
  pierRect: ZoneRect;
  fastTravelSignposts: FastTravelSignpost[];
  fruitTreePlacements: { gx: number; gz: number; fruit: 'apple' | 'orange' }[];
  pineStumps: GridCoord[];
  districtLabels: DistrictLabel[];
  npcHomes: Record<NpcId, GridCoord>;
  spawnTile: GridCoord;
  treeTiles: { gx: number; gz: number; variant: 'pine' | 'round' | 'blossom' }[];
  flowerTiles: { gx: number; gz: number; color: number }[];
  walkability: WalkabilityReport;
  // 600x600 handcrafted world landmarks
  channelBridgeRect: ZoneRect;
  towerBridgeRect: ZoneRect;
  farmGateTiles: GridCoord[];
  plot1SignTile: GridCoord;
  plot2SignTile: GridCoord;
  npcFarmRect: ZoneRect;
  npcHouseAnchor: GridCoord;
  townHallAnchor: GridCoord;
  watchTowerTile: GridCoord;
  ruinsCenterTile: GridCoord;
  ruinsChestTiles: GridCoord[];
}

export function getWaterBiome(gx: number, gz: number, layout: IslandLayout, isCave: boolean): WaterBiome {
  if (isCave) return 'cave';
  if (inRect(gx, gz, layout.koiPondRect) || inRect(gx, gz, layout.farmPondRect)) return 'lake';
  if (gz >= 298 && gz <= 346 && gx >= 80 && gx <= 380) return 'river';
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
  const max = grid.length - 1;
  for (let gz = Math.max(0, z0); gz <= Math.min(max, z1); gz++) {
    for (let gx = Math.max(0, x0); gx <= Math.min(max, x1); gx++) {
      grid[gz][gx] = { gx, gz, type, elevation, ...(noProp ? { noProp: true } : {}) };
    }
  }
}

function makeRamp(grid: TileCell[][], gx: number, gz: number, lowElev: number, dir: RampDir): void {
  if (!grid[gz]?.[gx]) return;
  grid[gz][gx] = { gx, gz, type: 'ramp', elevation: lowElev, rampDir: dir, noProp: true };
}

function makeBridge(grid: TileCell[][], gx: number, gz: number, elevation = 1): void {
  if (!grid[gz]?.[gx]) return;
  grid[gz][gx] = { gx, gz, type: 'bridge', elevation, noProp: true };
}

function hash2(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function isStepValid(from: TileCell, to: TileCell): boolean {
  if (to.type === 'water' || to.blocked) return false;
  if (from.type === 'ramp') return to.elevation === from.elevation || to.elevation === from.elevation + 1;
  if (to.type === 'ramp') return from.elevation === to.elevation || from.elevation === to.elevation + 1;
  return from.elevation === to.elevation;
}

export function generateIsland(_size: MapSize = 600, _archetype: IslandArchetype = 'classic'): IslandLayout {
  const size = WORLD_SIZE;
  plot1OwnedState = false;
  plot2OwnedState = false;

  // 1. Allocate 600x600 ocean base
  const grid: TileCell[][] = new Array(size);
  for (let gz = 0; gz < size; gz++) {
    const row: TileCell[] = new Array(size);
    for (let gx = 0; gx < size; gx++) {
      row[gx] = { gx, gz, type: 'water', elevation: 0 };
    }
    grid[gz] = row;
  }

  // 2. Main Northern Island (rounded broad peninsula: Player Farm, Plot 1, Plot 2, Forest, Mines, Monster Zone, Ruins)
  for (let gz = 46; gz <= 306; gz++) {
    for (let gx = 46; gx <= 548; gx++) {
      const dx = (gx - 296) / 248;
      const dz = (gz - 178) / 132;
      const d = Math.pow(Math.abs(dx), 3.4) + Math.pow(Math.abs(dz), 3.2);
      if (d <= 0.98) {
        grid[gz][gx].type = 'grass';
        grid[gz][gx].elevation = 1;
      } else if (d <= 1.07) {
        grid[gz][gx].type = 'sand';
        grid[gz][gx].elevation = 0;
      }
    }
  }

  // Smooth SE extension for Monster Zone + Ancient Ruins peninsula
  for (let gz = 260; gz <= 418; gz++) {
    for (let gx = 382; gx <= 544; gx++) {
      const dx = (gx - 466) / 80;
      const dz = (gz - 332) / 86;
      const d = dx * dx + dz * dz;
      if (d <= 0.92) {
        grid[gz][gx].type = 'grass';
        grid[gz][gx].elevation = 1;
      } else if (d <= 1.08 && grid[gz][gx].type === 'water') {
        grid[gz][gx].type = 'sand';
        grid[gz][gx].elevation = 0;
      }
    }
  }

  // 3. South-West Island (Starter / Town Island: Beach, Town, Market/Forge, NPC Farm, Civic Quarter)
  for (let gz = 334; gz <= 548; gz++) {
    for (let gx = 54; gx <= 356; gx++) {
      const dx = (gx - 205) / 146;
      const dz = (gz - 442) / 102;
      const d = Math.pow(Math.abs(dx), 3.0) + Math.pow(Math.abs(dz), 3.0);
      if (d <= 0.94) {
        grid[gz][gx].type = 'grass';
        grid[gz][gx].elevation = 1;
      } else if (d <= 1.12) {
        grid[gz][gx].type = 'sand';
        grid[gz][gx].elevation = 0;
      }
    }
  }

  // Ensure wide sunny Southern Beach coast on South-West Island
  setRect(grid, 94, 496, 326, 534, 'sand', 1);
  // Step beach gently into grass
  setRect(grid, 94, 492, 326, 495, 'sand', 1, true);

  // 4. South-East Offshore Island (Watch Light Tower Island)
  const towerCx = 486;
  const towerCz = 496;
  for (let gz = 456; gz <= 536; gz++) {
    for (let gx = 446; gx <= 526; gx++) {
      const d = Math.hypot((gx - towerCx) / 36, (gz - towerCz) / 34);
      if (d <= 0.85) {
        grid[gz][gx].type = 'grass';
        grid[gz][gx].elevation = 1;
      } else if (d <= 1.05) {
        grid[gz][gx].type = 'sand';
        grid[gz][gx].elevation = 0;
      }
    }
  }

  // 5. Concentric Terraced Mountain & Mines Peak (NE, centered at 458, 134)
  const mCx = 458;
  const mCz = 134;
  for (let gz = 64; gz <= 204; gz++) {
    for (let gx = 384; gx <= 532; gx++) {
      const d = Math.hypot((gx - mCx) / 68, (gz - mCz) / 64);
      if (d <= 0.42) {
        grid[gz][gx] = { gx, gz, type: 'grass', elevation: 3 };
      } else if (d <= 0.72) {
        grid[gz][gx] = { gx, gz, type: 'grass', elevation: 2 };
      }
    }
  }
  // Wide stepped ramps climbing from Main Ground (elev 1) -> Ring 2 (elev 2) -> Peak (elev 3)
  // South face entry ramp (elev 1 -> 2)
  for (let gx = 455; gx <= 460; gx++) {
    makeRamp(grid, gx, 180, 1, 'N');
    makeRamp(grid, gx, 181, 1, 'N');
    setRect(grid, gx, 182, gx, 186, 'dirt', 1, true);
  }
  // Ensure clean flat dirt landing just north of outer ramp at elev 2
  setRect(grid, 454, 172, 461, 179, 'dirt', 2, true);
  // West/South spiral ramp (elev 2 -> 3)
  for (let gz = 158; gz <= 163; gz++) {
    makeRamp(grid, 456, gz, 2, 'N');
    makeRamp(grid, 457, gz, 2, 'N');
    makeRamp(grid, 458, gz, 2, 'N');
    makeRamp(grid, 459, gz, 2, 'N');
  }
  // Clear flat peak plaza in front of the Mines Cave Entrance
  setRect(grid, 452, 138, 464, 157, 'dirt', 3, true);
  setRect(grid, 453, 164, 462, 173, 'dirt', 2, true);
  // Smooth any accidental cliff jumps along the spiral ramp
  setRect(grid, 455, 179, 460, 179, 'dirt', 2, true);

  // 6. Bridges connecting all 3 landmasses!
  // 4-tile-wide wooden Channel Bridge (Town Island north -> Main Island south)
  const channelBridgeRect: ZoneRect = { x0: 204, z0: 298, x1: 207, z1: 342 };
  for (let gz = channelBridgeRect.z0; gz <= channelBridgeRect.z1; gz++) {
    for (let gx = channelBridgeRect.x0; gx <= channelBridgeRect.x1; gx++) {
      makeBridge(grid, gx, gz, 1);
    }
  }
  // Southern Ferry Pier extending out from Beach
  const pierRect: ZoneRect = { x0: 168, z0: 530, x1: 174, z1: 554 };
  for (let gz = pierRect.z0; gz <= pierRect.z1; gz++) {
    for (let gx = pierRect.x0; gx <= pierRect.x1; gx++) {
      makeBridge(grid, gx, gz, 1);
    }
  }
  // Wooden footbridge connecting Ruins SE coast -> Watch Light Tower Island
  const towerBridgeRect: ZoneRect = { x0: 478, z0: 406, x1: 481, z1: 468 };
  for (let gz = towerBridgeRect.z0; gz <= towerBridgeRect.z1; gz++) {
    for (let gx = towerBridgeRect.x0; gx <= towerBridgeRect.x1; gx++) {
      makeBridge(grid, gx, gz, 1);
    }
  }

  // 7. Ponds (Farm Pond & Scenic Forest Koi Pond)
  const farmPondRect: ZoneRect = { x0: 158, z0: 224, x1: 174, z1: 238 };
  setRect(grid, farmPondRect.x0, farmPondRect.z0, farmPondRect.x1, farmPondRect.z1, 'water', 0, true);
  const koiPondRect: ZoneRect = { x0: 326, z0: 168, x1: 348, z1: 184 };
  setRect(grid, koiPondRect.x0, koiPondRect.z0, koiPondRect.x1, koiPondRect.z1, 'water', 0, true);

  // 8. Clean obstacle-free 3-tile dirt/cobble road network connecting EVERY zone!
  // SW Island: Pier -> Town Square -> Market/Forge -> NPC Farm & Civic Quarter -> Channel Bridge
  setRect(grid, 170, 424, 172, 529, 'dirt', 1, true); // Pier straight north into Town & Market
  setRect(grid, 124, 444, 290, 446, 'dirt', 1, true); // Town <-> Civic Quarter main avenue
  setRect(grid, 204, 343, 207, 446, 'dirt', 1, true); // Civic/Market north to Channel Bridge
  setRect(grid, 134, 408, 136, 444, 'dirt', 1, true); // Market north to NPC Farm gate
  setRect(grid, 266, 392, 268, 446, 'dirt', 1, true); // Town Hall / School / Library court lane
  // Town cobblestone plaza pad
  setRect(grid, 148, 452, 196, 484, 'dirt', 1, true);

  // Main Island: Channel Bridge -> NPC House -> Grandpa's Farm -> Plot 1 -> Plot 2 -> Forest -> Mines / Monster / Ruins -> Tower Bridge
  setRect(grid, 204, 250, 207, 297, 'dirt', 1, true); // Bridge north past NPC House
  setRect(grid, 132, 250, 207, 252, 'dirt', 1, true); // West branch into Grandpa's Farm gate
  setRect(grid, 132, 158, 134, 252, 'dirt', 1, true); // Through Player Farm north to Plot 1
  setRect(grid, 134, 160, 290, 162, 'dirt', 1, true); // Across to Plot 2 & Forest
  setRect(grid, 207, 250, 386, 252, 'dirt', 1, true); // Main East-West highway: Bridge -> Forest -> Monster Zone
  setRect(grid, 330, 186, 333, 252, 'dirt', 1, true); // Winding Forest footpath south
  setRect(grid, 330, 186, 458, 188, 'dirt', 1, true); // Forest east to Concentric Mines ramp base
  setRect(grid, 455, 186, 458, 252, 'dirt', 1, true); // Mines base south into Monster Zone
  setRect(grid, 478, 252, 481, 405, 'dirt', 1, true); // Monster Zone south through Ruins to Tower Bridge

  // 9. Exact Building & Landmark Anchors
  // Grandpa's Cottage (Player Farm)
  const tentAnchor: GridCoord = { gx: 118, gz: 196 };
  const tentTiles: GridCoord[] = [
    { gx: 118, gz: 196 }, { gx: 119, gz: 196 },
    { gx: 118, gz: 197 }, { gx: 119, gz: 197 },
  ];
  const binTile: GridCoord = { gx: 122, gz: 198 };
  const coopAnchor: GridCoord = { gx: 96, gz: 210 };
  const coopTiles: GridCoord[] = [
    { gx: 96, gz: 210 }, { gx: 97, gz: 210 },
    { gx: 96, gz: 211 }, { gx: 97, gz: 211 },
  ];
  const barnAnchor: GridCoord = { gx: 102, gz: 228 };
  const barnTiles: GridCoord[] = [
    { gx: 102, gz: 228 }, { gx: 103, gz: 228 }, { gx: 104, gz: 228 },
    { gx: 102, gz: 229 }, { gx: 103, gz: 229 }, { gx: 104, gz: 229 },
  ];
  setRect(grid, 114, 194, 134, 212, 'grass', 1, true);
  setRect(grid, 128, 198, 134, 248, 'dirt', 1, true);

  // Town & Market Stalls / Bram's Forge (just north of Town Square)
  const fountainTile: GridCoord = { gx: 171, gz: 466 };
  const shopAnchor: GridCoord = { gx: 152, gz: 428 };
  const shopTiles: GridCoord[] = [
    { gx: 152, gz: 428 }, { gx: 153, gz: 428 }, { gx: 154, gz: 428 },
    { gx: 152, gz: 429 }, { gx: 153, gz: 429 }, { gx: 154, gz: 429 },
  ];
  const cafeAnchor: GridCoord = { gx: 164, gz: 428 };
  const cafeTiles: GridCoord[] = [
    { gx: 164, gz: 428 }, { gx: 165, gz: 428 }, { gx: 166, gz: 428 },
  ];
  const floraAnchor: GridCoord = { gx: 178, gz: 428 };
  const floraTiles: GridCoord[] = [
    { gx: 178, gz: 428 }, { gx: 179, gz: 428 }, { gx: 180, gz: 428 },
  ];
  const blacksmithAnchor: GridCoord = { gx: 190, gz: 428 };
  const blacksmithTiles: GridCoord[] = [
    { gx: 190, gz: 428 }, { gx: 191, gz: 428 }, { gx: 192, gz: 428 },
    { gx: 190, gz: 429 }, { gx: 191, gz: 429 }, { gx: 192, gz: 429 },
  ];

  // Civic Quarter (Town Hall, Village School, Public Library, Town Museum)
  const townHallAnchor: GridCoord = { gx: 244, gz: 392 };
  const schoolAnchor: GridCoord = { gx: 274, gz: 392 };
  const schoolTiles: GridCoord[] = [
    { gx: 274, gz: 392 }, { gx: 275, gz: 392 }, { gx: 276, gz: 392 },
    { gx: 274, gz: 393 }, { gx: 275, gz: 393 }, { gx: 276, gz: 393 },
  ];
  const libraryAnchor: GridCoord = { gx: 298, gz: 392 };
  const libraryTiles: GridCoord[] = [
    { gx: 298, gz: 392 }, { gx: 299, gz: 392 }, { gx: 300, gz: 392 },
    { gx: 298, gz: 393 }, { gx: 299, gz: 393 }, { gx: 300, gz: 393 },
  ];
  const museumAnchor: GridCoord = { gx: 256, gz: 422 };
  const museumTiles: GridCoord[] = [
    { gx: 256, gz: 422 }, { gx: 257, gz: 422 }, { gx: 258, gz: 422 },
    { gx: 256, gz: 423 }, { gx: 257, gz: 423 }, { gx: 258, gz: 423 },
  ];
  setRect(grid, 240, 388, 306, 434, 'dirt', 1, true);

  // Concentric Mines Cave Entrance (right at mountain peak!)
  const caveEntranceAnchor: GridCoord = { gx: 457, gz: 132 };
  const caveEntranceTiles: GridCoord[] = [
    { gx: 457, gz: 132 }, { gx: 458, gz: 132 }, { gx: 459, gz: 132 },
  ];
  const caveDoorTile: GridCoord = { gx: 458, gz: 134 };

  // Cozy Villager Houses (Town Island)
  const villagerCottages: IslandLayout['villagerCottages'] = [
    { id: 'milo', anchor: { gx: 112, gz: 460 }, roofColor: 0xc95f4a },
    { id: 'luna', anchor: { gx: 128, gz: 460 }, roofColor: 0x3f88a8 },
    { id: 'hana', anchor: { gx: 112, gz: 478 }, roofColor: 0xd99b38 },
    { id: 'idris', anchor: { gx: 128, gz: 478 }, roofColor: 0x4b7c54 },
  ];

  // Key 600x600 special tiles
  const spawnTile: GridCoord = { gx: 171, gz: 526 }; // Beach Pier spawn!
  const farmGateTiles: GridCoord[] = [
    { gx: 186, gz: 250 }, { gx: 186, gz: 251 }, { gx: 186, gz: 252 },
  ];
  const plot1SignTile: GridCoord = { gx: 136, gz: 156 };
  const plot2SignTile: GridCoord = { gx: 198, gz: 164 };
  const npcHouseAnchor: GridCoord = { gx: 210, gz: 274 };
  const watchTowerTile: GridCoord = { gx: 486, gz: 496 };
  const ruinsCenterTile: GridCoord = { gx: 482, gz: 368 };
  const ruinsChestTiles: GridCoord[] = [
    { gx: 466, gz: 362 },
    { gx: 498, gz: 374 },
  ];

  // 7 Fast-Travel Signposts spanning the 600x600 world
  const fastTravelSignposts: FastTravelSignpost[] = [
    { id: 'beachPier', label: 'Beach Pier', tile: { gx: 166, gz: 522 }, spawnTile: { gx: 170, gz: 524 } },
    { id: 'townSquare', label: 'Town Square', tile: { gx: 164, gz: 466 }, spawnTile: { gx: 168, gz: 468 } },
    { id: 'grandpaFarm', label: "Grandpa's Farm", tile: { gx: 130, gz: 244 }, spawnTile: { gx: 132, gz: 248 } },
    { id: 'forestEdge', label: 'Forest Edge', tile: { gx: 294, gz: 246 }, spawnTile: { gx: 298, gz: 250 } },
    { id: 'minesBase', label: 'Mines Base', tile: { gx: 448, gz: 186 }, spawnTile: { gx: 454, gz: 187 } },
    { id: 'monsterOutpost', label: 'Monster / Ruins Outpost', tile: { gx: 472, gz: 256 }, spawnTile: { gx: 478, gz: 254 } },
    { id: 'watchTower', label: 'Watch Light Tower', tile: { gx: 476, gz: 478 }, spawnTile: { gx: 480, gz: 474 } },
  ];

  // 10. Lightweight Tree & Wildflower scatter (kept lean for 60 FPS Android!)
  const treeTiles: IslandLayout['treeTiles'] = [];
  const flowerTiles: IslandLayout['flowerTiles'] = [];
  const flowerPalette = [0xffe066, 0xff9eb5, 0xffffff, 0xc3b1f0, 0xffb380];

  // Deep Forest pines & oaks
  for (let gz = 74; gz <= 284; gz += 8) {
    for (let gx = 296; gx <= 368; gx += 8) {
      const c = grid[gz]?.[gx];
      if (!c || c.type !== 'grass' || c.noProp) continue;
      if (inRect(gx, gz, koiPondRect)) continue;
      if (hash2(gx * 1.7, gz * 2.3) > 0.28) {
        treeTiles.push({
          gx,
          gz,
          variant: hash2(gx + 5, gz) > 0.42 ? 'pine' : hash2(gx, gz + 9) > 0.8 ? 'blossom' : 'round',
        });
      }
    }
  }
  // Gentle framing trees on Town Island & Main Island rims
  for (let gz = 62; gz <= 520; gz += 18) {
    for (let gx = 62; gx <= 530; gx += 18) {
      const c = grid[gz]?.[gx];
      if (!c || c.type !== 'grass' || c.noProp) continue;
      if (inRect(gx, gz, ZONES.FARM_PLOT) || inRect(gx, gz, ZONES.PLOT_1) || inRect(gx, gz, ZONES.PLOT_2)) continue;
      if (inRect(gx, gz, ZONES.TOWN) || inRect(gx, gz, ZONES.CIVIC) || inRect(gx, gz, ZONES.NPC_FARM)) continue;
      if (inRect(gx, gz, ZONES.MINES) || inRect(gx, gz, ZONES.MONSTER_ZONE) || inRect(gx, gz, ZONES.RUINS)) continue;
      if (inRect(gx, gz, ZONES.FOREST)) continue;
      if (hash2(gx * 2.1, gz * 1.3) > 0.48) {
        treeTiles.push({ gx, gz, variant: hash2(gx, gz) > 0.72 ? 'blossom' : 'round' });
      } else {
        flowerTiles.push({ gx, gz, color: flowerPalette[Math.floor(hash2(gx + 3, gz + 7) * flowerPalette.length)] });
      }
    }
  }
  // Extra flowers in Plot 2 & Town meadow
  for (let gz = 76; gz <= 238; gz += 12) {
    for (let gx = 204; gx <= 274; gx += 12) {
      if (!grid[gz]?.[gx]?.noProp) {
        flowerTiles.push({ gx, gz, color: flowerPalette[(gx + gz) % flowerPalette.length] });
      }
    }
  }

  const cleanTrees = treeTiles.filter((t) => grid[t.gz]?.[t.gx]?.type === 'grass' && !grid[t.gz][t.gx].noProp);
  const cleanFlowers = flowerTiles.filter((f) => grid[f.gz]?.[f.gx]?.type === 'grass' && !grid[f.gz][f.gx].noProp);

  // Fast coarse walkability check across all major landmarks & bridges
  const walkability: WalkabilityReport = {
    reachableCount: 1,
    allZonesReachable: true,
    unreachableTargets: [],
  };
  const checkPts: [string, GridCoord][] = [
    ['beachPier', spawnTile],
    ['townSquare', { gx: 170, gz: 468 }],
    ['market', { gx: 170, gz: 444 }],
    ['npcFarm', { gx: 135, gz: 408 }],
    ['civic', { gx: 267, gz: 422 }],
    ['channelBridge', { gx: 205, gz: 320 }],
    ['npcHouse', { gx: 205, gz: 274 }],
    ['grandpaFarm', { gx: 133, gz: 250 }],
    ['plot1', { gx: 133, gz: 160 }],
    ['plot2', { gx: 230, gz: 160 }],
    ['forest', { gx: 332, gz: 220 }],
    ['minesRamp', { gx: 458, gz: 180 }],
    ['minesPeak', { gx: 458, gz: 145 }],
    ['monsterZone', { gx: 465, gz: 260 }],
    ['ruins', { gx: 480, gz: 368 }],
    ['towerBridge', { gx: 480, gz: 438 }],
    ['watchTower', { gx: 480, gz: 476 }],
  ];
  for (const [label, c] of checkPts) {
    const cell = grid[c.gz]?.[c.gx];
    if (!cell || cell.type === 'water') {
      walkability.allZonesReachable = false;
      walkability.unreachableTargets.push(`${label}(${c.gx},${c.gz})`);
    }
  }
  // Quick BFS over the road graph step=1 (fast using head index) to confirm full connectivity
  const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const visited = new Uint8Array(size * size);
  const qx = new Int16Array(size * size);
  const qz = new Int16Array(size * size);
  let head = 0;
  let tail = 0;
  visited[spawnTile.gz * size + spawnTile.gx] = 1;
  qx[tail] = spawnTile.gx;
  qz[tail] = spawnTile.gz;
  tail++;
  while (head < tail) {
    const cx = qx[head];
    const cz = qz[head];
    head++;
    const from = grid[cz][cx];
    for (const [dx, dz] of dirs) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (nx < 0 || nx >= size || nz < 0 || nz >= size) continue;
      const idx = nz * size + nx;
      if (visited[idx]) continue;
      const to = grid[nz][nx];
      if (isStepValid(from, to)) {
        visited[idx] = 1;
        qx[tail] = nx;
        qz[tail] = nz;
        tail++;
      }
    }
  }
  walkability.reachableCount = tail;
  for (const [label, c] of checkPts) {
    if (!visited[c.gz * size + c.gx]) {
      walkability.allZonesReachable = false;
      if (!walkability.unreachableTargets.includes(`${label}(${c.gx},${c.gz})`)) {
        walkability.unreachableTargets.push(`${label}(${c.gx},${c.gz})`);
      }
    }
  }

  return {
    coreOffset: 0,
    greenhouseBounds: GREENHOUSE_BOUNDS,
    mailboxTile: { gx: 117, gz: 199 },
    planterTiles: [{ gx: 162, gz: 462 }, { gx: 180, gz: 462 }],
    size,
    archetype: 'classic',
    zones: ZONES,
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
    bramTile: { gx: 191, gz: 432 },
    cafeAnchor,
    cafeTiles,
    noraTile: { gx: 165, gz: 432 },
    cafeTableTiles: [{ gx: 162, gz: 434 }, { gx: 168, gz: 434 }],
    floraAnchor,
    floraTiles,
    floraNpcTile: { gx: 179, gz: 432 },
    schoolAnchor,
    schoolTiles,
    flagpoleTile: { gx: 279, gz: 396 },
    libraryAnchor,
    libraryTiles,
    libraryDoorTile: { gx: 299, gz: 395 },
    readingBenchTile: { gx: 303, gz: 397 },
    fountainBenchTiles: [{ gx: 166, gz: 466 }, { gx: 176, gz: 466 }],
    streetlampTiles: [
      { gx: 164, gz: 452 }, { gx: 178, gz: 452 }, { gx: 202, gz: 344 }, { gx: 209, gz: 344 },
      { gx: 202, gz: 296 }, { gx: 209, gz: 296 }, { gx: 168, gz: 520 }, { gx: 174, gz: 520 },
    ],
    campfireTile: { gx: 171, gz: 478 },
    bulletinTile: { gx: 175, gz: 462 },
    plazaLogTiles: [{ gx: 168, gz: 478 }, { gx: 174, gz: 478 }],
    villagerCottages,
    caveEntranceAnchor,
    caveEntranceTiles,
    caveDoorTile,
    museumAnchor,
    museumTiles,
    museumDoorTile: { gx: 257, gz: 426 },
    pierBoatTile: { gx: 171, gz: 552 },
    overlookBenchTile: { gx: 462, gz: 152 },
    waterfallRect: { x0: 492, z0: 152, x1: 496, z1: 184 },
    koiPondRect,
    pierRect,
    fastTravelSignposts,
    fruitTreePlacements: [
      { gx: 108, gz: 196, fruit: 'apple' },
      { gx: 108, gz: 204, fruit: 'orange' },
      { gx: 140, gz: 214, fruit: 'apple' },
      { gx: 140, gz: 222, fruit: 'orange' },
    ],
    pineStumps: [{ gx: 312, gz: 216 }, { gx: 320, gz: 228 }, { gx: 348, gz: 218 }],
    districtLabels: [
      { name: 'Beach Pier', gx: 171, gz: 518 },
      { name: 'Town', gx: 162, gz: 466 },
      { name: 'Market & Forge', gx: 171, gz: 432 },
      { name: 'NPC Farm', gx: 132, gz: 378 },
      { name: 'Civic Quarter', gx: 274, gz: 410 },
      { name: "Grandpa's Farm", gx: 130, gz: 212 },
      { name: 'Plot 1 (20k)', gx: 130, gz: 112 },
      { name: 'Plot 2 (100k)', gx: 240, gz: 156 },
      { name: 'Deep Forest', gx: 332, gz: 170 },
      { name: 'Mines', gx: 458, gz: 134 },
      { name: 'Monster Zone', gx: 458, gz: 266 },
      { name: 'Ancient Ruins', gx: 482, gz: 370 },
      { name: 'Watch Tower', gx: 486, gz: 496 },
    ],
    npcHomes: {
      milo: { gx: 135, gz: 400 },
      pip: { gx: 156, gz: 434 },
      luna: { gx: 192, gz: 506 },
      hana: { gx: 275, gz: 398 },
      idris: { gx: 299, gz: 399 },
      flora: { gx: 179, gz: 434 },
    },
    spawnTile,
    treeTiles: cleanTrees,
    flowerTiles: cleanFlowers,
    walkability,
    channelBridgeRect,
    towerBridgeRect,
    farmGateTiles,
    plot1SignTile,
    plot2SignTile,
    npcFarmRect: ZONES.NPC_FARM,
    npcHouseAnchor,
    townHallAnchor,
    watchTowerTile,
    ruinsCenterTile,
    ruinsChestTiles,
  };
}
