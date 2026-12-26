import { isInsideFarmPlot, ZONES } from '../world/IslandGenerator';

export type ZoneId =
  | 'farm'
  | 'town'
  | 'pineWoods'
  | 'lookoutCliff'
  | 'goldenCoast'
  | 'meadow'
  | 'cottage'
  | 'museum'
  | 'cave'
  | 'reef';

export type SceneMode = 'outdoor' | 'interior' | 'cave' | 'museum' | 'reef';

export interface ZoneMeta {
  id: ZoneId;
  icon: string;
  name: string;
  subtitle: string;
  accent: string;
}

const ZONE_META: Record<ZoneId, ZoneMeta> = {
  farm: {
    id: 'farm',
    icon: '🌾',
    name: 'Homestead Farm',
    subtitle: 'Farm & Build Zone',
    accent: '#7ab36e',
  },
  town: {
    id: 'town',
    icon: '🏘️',
    name: 'Sunlit Town',
    subtitle: 'Shops, Villagers & Plaza',
    accent: '#e59d4c',
  },
  pineWoods: {
    id: 'pineWoods',
    icon: '🌲',
    name: 'Whispering Pine Woods',
    subtitle: 'Foraging & Timber',
    accent: '#4a8553',
  },
  lookoutCliff: {
    id: 'lookoutCliff',
    icon: '⛰️',
    name: 'Lookout Cliff',
    subtitle: 'Scenic Overlook & Waterfall',
    accent: '#6b94b8',
  },
  goldenCoast: {
    id: 'goldenCoast',
    icon: '🏖️',
    name: 'Golden Coast',
    subtitle: 'Beach & Fishing Pier',
    accent: '#e0b34c',
  },
  meadow: {
    id: 'meadow',
    icon: '🌼',
    name: 'Wildflower Meadow',
    subtitle: 'Open Valley & Koi Pond',
    accent: '#d97fa4',
  },
  cottage: {
    id: 'cottage',
    icon: '🏠',
    name: 'Cozy Cottage',
    subtitle: 'Rest, Decorate & Wardrobe',
    accent: '#c97c5d',
  },
  museum: {
    id: 'museum',
    icon: '🏛️',
    name: 'Town Museum',
    subtitle: 'Aquarium, Fossils & Bugs',
    accent: '#4ba3a8',
  },
  cave: {
    id: 'cave',
    icon: '⛏️',
    name: 'Whispering Cave',
    subtitle: 'Mining & Cave Pool',
    accent: '#7a7fa3',
  },
  reef: {
    id: 'reef',
    icon: '🏝️',
    name: 'Secret Reef Island',
    subtitle: 'Tropical Lagoon & Shrine',
    accent: '#2ec4d4',
  },
};

export function resolveZone(sceneMode: SceneMode, gx: number, gz: number, caveFloor = 1): ZoneMeta {
  if (sceneMode === 'interior') return ZONE_META.cottage;
  if (sceneMode === 'museum') return ZONE_META.museum;
  if (sceneMode === 'reef') return ZONE_META.reef;
  if (sceneMode === 'cave') {
    return {
      ...ZONE_META.cave,
      name: `Whispering Cave (Floor ${caveFloor})`,
      subtitle: 'Mining & Cave Pool',
    };
  }
  if (isInsideFarmPlot(gx, gz)) return ZONE_META.farm;
  const inRect = (r: { x0: number; z0: number; x1: number; z1: number }) =>
    gx >= r.x0 && gx <= r.x1 && gz >= r.z0 && gz <= r.z1;
  if (inRect(ZONES.TOWN)) return ZONE_META.town;
  if (inRect(ZONES.BEACH)) return ZONE_META.goldenCoast;
  if (inRect(ZONES.PINE_WOODS)) return ZONE_META.pineWoods;
  if (inRect(ZONES.CLIFF)) return ZONE_META.lookoutCliff;
  if (inRect(ZONES.MEADOW)) return ZONE_META.meadow;
  return ZONE_META.farm;
}

export class ZoneSystem {
  public currentZone: ZoneMeta = ZONE_META.farm;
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
