import { isInsideFarmPlot, ZONES, type WorldZones } from '../world/IslandGenerator';

export type ZoneId =
  | 'farm'
  | 'plot1'
  | 'plot2'
  | 'npcFarm'
  | 'npcHouse'
  | 'town'
  | 'civic'
  | 'pineWoods'
  | 'lookoutCliff'
  | 'monsterZone'
  | 'ruins'
  | 'watchTower'
  | 'goldenCoast'
  | 'meadow'
  | 'cottage'
  | 'museum'
  | 'cave'
  | 'reef'
  | 'library'
  | 'school'
  | 'bakery'
  | 'skyIslet';

export type SceneMode = 'outdoor' | 'interior' | 'cave' | 'museum' | 'reef' | 'library' | 'school' | 'bakery' | 'skyIslet';

export interface ZoneMeta {
  id: ZoneId;
  icon: string;
  name: string;
  subtitle: string;
  accent: string;
}

const ZONE_META: Record<ZoneId, ZoneMeta> = {
  farm: { id: 'farm', icon: '🌾', name: "Grandpa's Farm", subtitle: 'Farm & Build Zone', accent: '#7ab36e' },
  plot1: { id: 'plot1', icon: '🏷️', name: 'Plot 1 (20,000g)', subtitle: 'Buyable North Expansion', accent: '#c9a34a' },
  plot2: { id: 'plot2', icon: '🏷️', name: 'Plot 2 (100,000g)', subtitle: 'Buyable East Expansion', accent: '#d98f3a' },
  npcFarm: { id: 'npcFarm', icon: '🌻', name: "Neighbor's Farm", subtitle: 'Milo’s Homestead', accent: '#8fb86e' },
  npcHouse: { id: 'npcHouse', icon: '🏡', name: 'Bridge Cottage', subtitle: 'Channel Overlook', accent: '#b88f64' },
  town: { id: 'town', icon: '🏘️', name: 'Sunlit Town', subtitle: 'Market, Stalls & Forge', accent: '#e59d4c' },
  civic: { id: 'civic', icon: '🏛️', name: 'Civic Quarter', subtitle: 'Town Hall, School & Library', accent: '#5a8fb8' },
  pineWoods: { id: 'pineWoods', icon: '🌲', name: 'Deep Forest', subtitle: 'Timber, Deer & Foraging', accent: '#4a8553' },
  lookoutCliff: { id: 'lookoutCliff', icon: '⛰️', name: 'Mines Mountain', subtitle: 'Terraced Peak & Cave Entry', accent: '#7d8a96' },
  monsterZone: { id: 'monsterZone', icon: '⚔️', name: 'Monster Zone', subtitle: 'Wild Valley & Loot Drops', accent: '#8e5da8' },
  ruins: { id: 'ruins', icon: '🏚️', name: 'Ancient Ruins', subtitle: 'Mossy Pillars & Chests', accent: '#6d9b85' },
  watchTower: { id: 'watchTower', icon: '🚨', name: 'Watch Light Tower', subtitle: 'Offshore Beacon Island', accent: '#d94b43' },
  goldenCoast: { id: 'goldenCoast', icon: '🏖️', name: 'Beach & Ferry Pier', subtitle: 'Southern Shore & Boats', accent: '#e0b34c' },
  meadow: { id: 'meadow', icon: '🌼', name: 'Wildflower Meadow', subtitle: 'Open Valley', accent: '#d97fa4' },
  cottage: { id: 'cottage', icon: '🏠', name: 'Cozy Cottage', subtitle: 'Rest, Decorate & Wardrobe', accent: '#c97c5d' },
  museum: { id: 'museum', icon: '🏛️', name: 'Town Museum', subtitle: 'Aquarium, Fossils & Bugs', accent: '#4ba3a8' },
  cave: { id: 'cave', icon: '⛏️', name: 'Whispering Cave', subtitle: 'Mining & Cave Pool', accent: '#7a7fa3' },
  reef: { id: 'reef', icon: '🏝️', name: 'Secret Reef Island', subtitle: 'Tropical Lagoon & Shrine', accent: '#2ec4d4' },
  library: { id: 'library', icon: '📚', name: 'Public Library', subtitle: 'Island Lore & Reading Rug', accent: '#3b6e6d' },
  school: { id: 'school', icon: '🏫', name: 'Village School', subtitle: 'Ms. Hana’s Classroom', accent: '#c94e43' },
  bakery: { id: 'bakery', icon: '🥐', name: 'Nora’s Bakery', subtitle: 'Warm Bread & Cozy Coffee', accent: '#e5836b' },
  skyIslet: { id: 'skyIslet', icon: '🎈', name: 'Sky Cloud Islet', subtitle: 'Starflowers Above the Clouds', accent: '#f4b942' },
};

let activeZones: WorldZones = ZONES;
export function setActiveZones(zones: WorldZones): void {
  activeZones = zones;
}

const inR = (gx: number, gz: number, r: { x0: number; z0: number; x1: number; z1: number }) =>
  gx >= r.x0 && gx <= r.x1 && gz >= r.z0 && gz <= r.z1;

export function resolveZone(sceneMode: SceneMode, gx: number, gz: number, caveFloor = 1): ZoneMeta {
  if (sceneMode === 'interior') return ZONE_META.cottage;
  if (sceneMode === 'museum') return ZONE_META.museum;
  if (sceneMode === 'reef') return ZONE_META.reef;
  if (sceneMode === 'library') return ZONE_META.library;
  if (sceneMode === 'school') return ZONE_META.school;
  if (sceneMode === 'bakery') return ZONE_META.bakery;
  if (sceneMode === 'skyIslet') return ZONE_META.skyIslet;
  if (sceneMode === 'cave') {
    return { ...ZONE_META.cave, name: `Whispering Cave (Floor ${caveFloor})`, subtitle: 'Mining & Cave Pool' };
  }
  if (inR(gx, gz, activeZones.FARM_PLOT)) return ZONE_META.farm;
  if (inR(gx, gz, activeZones.PLOT_1)) return isInsideFarmPlot(gx, gz) ? ZONE_META.farm : ZONE_META.plot1;
  if (inR(gx, gz, activeZones.PLOT_2)) return isInsideFarmPlot(gx, gz) ? ZONE_META.farm : ZONE_META.plot2;
  if (inR(gx, gz, activeZones.WATCH_TOWER)) return ZONE_META.watchTower;
  if (inR(gx, gz, activeZones.RUINS)) return ZONE_META.ruins;
  if (inR(gx, gz, activeZones.MONSTER_ZONE)) return ZONE_META.monsterZone;
  if (inR(gx, gz, activeZones.MINES)) return ZONE_META.lookoutCliff;
  if (inR(gx, gz, activeZones.FOREST)) return ZONE_META.pineWoods;
  if (inR(gx, gz, activeZones.NPC_HOUSE)) return ZONE_META.npcHouse;
  if (inR(gx, gz, activeZones.NPC_FARM)) return ZONE_META.npcFarm;
  if (inR(gx, gz, activeZones.CIVIC)) return ZONE_META.civic;
  if (inR(gx, gz, activeZones.TOWN)) return ZONE_META.town;
  if (inR(gx, gz, activeZones.BEACH)) return ZONE_META.goldenCoast;
  return ZONE_META.meadow;
}

export class ZoneSystem {
  public currentZone: ZoneMeta = ZONE_META.goldenCoast;
  private lastSceneMode: SceneMode = 'outdoor';
  private lastCaveFloor = 1;
  private lastBannerTime = -10000;
  private initialized = false;
  private readonly debounceMs = 1500;

  public update(
    sceneMode: SceneMode,
    gx: number,
    gz: number,
    caveFloor: number,
    nowMs: number,
    forceBanner = false,
  ): { changed: boolean; showBanner: boolean; zone: ZoneMeta } {
    const next = resolveZone(sceneMode, gx, gz, caveFloor);
    const sceneChanged = sceneMode !== this.lastSceneMode || (sceneMode === 'cave' && caveFloor !== this.lastCaveFloor);
    this.lastSceneMode = sceneMode;
    this.lastCaveFloor = caveFloor;

    if (!this.initialized) {
      this.initialized = true;
      this.currentZone = next;
      if (forceBanner) this.lastBannerTime = nowMs;
      return { changed: true, showBanner: forceBanner, zone: next };
    }

    if (next.id === this.currentZone.id && next.name === this.currentZone.name && !forceBanner) {
      return { changed: false, showBanner: false, zone: this.currentZone };
    }

    this.currentZone = next;
    const canShow = forceBanner || sceneChanged || nowMs - this.lastBannerTime >= this.debounceMs;
    if (canShow) this.lastBannerTime = nowMs;
    return { changed: true, showBanner: canShow, zone: next };
  }
}
