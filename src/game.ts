/// <reference types="vite/client" />
import * as THREE from 'three';
import type { Settings } from './systems/SettingsSystem';
import { QUALITY_PRESETS } from './core/Platform';
import type { NewFarm } from './ui/SaveSlotsModal';
import {
  CHICKEN_COOP_COST,
  COTTAGE_UPGRADE_COST,
  COZY_BARN_COST,
  createDefaultAppearance,
  createDefaultInventory,
  createDefaultToolTiers,
  createDefaultV3State,
  createEmptyArtisanCounts,
  createEmptyBugCounts,
  createEmptyCropCounts,
  createEmptyCuriosityCounts,
  createEmptyDishCounts,
  createEmptyFishCounts,
  createEmptyOreCounts,
  MAX_ENERGY,
  STARTER_HATS,
  type ArtisanProductId,
  type BugId,
  type CropType,
  type DecorKind,
  type FastTravelId,
  type HatId,
  type HybridFlowerKind,
  type InventoryState,
  type IslandArchetype,
  type MachineKind,
  type MapSize,
  type NpcId,
  type PlayerAppearance,
  type SeasonId,
  type ToolId,
  type ToolTiers,
  type WeatherType,
} from './types';
import { generateIsland, getWaterBiome, isInsideFarmPlot, setFarmUnlockState } from './world/IslandGenerator';
import { WorldLandmarks600 } from './world/WorldLandmarks600';
import { MonsterSystem } from './world/MonsterSystem';
import { TerrainGrid } from './world/TerrainGrid';
import { PropsManager } from './world/Props';
import { InteriorRoom } from './world/InteriorRoom';
import { CaveScene } from './world/CaveScene';
import { MuseumScene } from './world/MuseumScene';
import { ReefIslandScene } from './world/ReefIslandScene';
import { ChickenCoop } from './world/ChickenCoop';
import { CozyBarn } from './world/CozyBarn';
import { WildlifeSystem } from './world/WildlifeSystem';
import { PlayerModel } from './player/PlayerModel';
import { PlayerController } from './player/PlayerController';
import { TileSelector, type SelectorTone } from './player/TileSelector';
import { getToolLockLabel, isToolAllowedInZone } from './player/ToolVisibility';
import { NpcManager } from './npc/NpcManager';
import { PetCompanion } from './npc/PetCompanion';
import { FarmingSystem } from './systems/FarmingSystem';
import { AutomationSystem } from './systems/AutomationSystem';
import { MiningSystem } from './systems/MiningSystem';
import { MailboxSystem } from './systems/MailboxSystem';
import { FestivalSystem } from './systems/FestivalSystem';
import type { CharacterPreview } from './player/CharacterPreview';
import { setActiveZones, ZoneSystem } from './systems/ZoneSystem';
import { IntroSystem } from './systems/IntroSystem';
import { StarterChecklist } from './ui/StarterChecklist';
import { MerchantBoat } from './world/MerchantBoat';
import { MerchantModal } from './ui/MerchantModal';
import { InstrumentSystem } from './systems/InstrumentSystem';
import { KalimbaBar } from './ui/KalimbaBar';
import { CafeGameModal } from './ui/CafeGameModal';
import { AchievementSystem } from './systems/AchievementSystem';
import { GamepadController } from './core/GamepadController';
import type { V3SaveState } from './types';
import { DayCycleSystem } from './systems/DayCycleSystem';
import { ParticleSystem } from './systems/ParticleSystem';
import { FishingSystem } from './systems/FishingSystem';
import { QuestSystem } from './systems/QuestSystem';
import { SeasonSystem, getNextSeason, getSeasonDay, getSeasonForDay } from './systems/SeasonSystem';
import { WeatherSystem } from './systems/WeatherSystem';
import { InteriorDecorSystem } from './systems/InteriorDecorSystem';
import { AudioSystem, type FootstepSurface } from './systems/AudioSystem';
import { ForageSystem } from './systems/ForageSystem';
import {
  ARTISAN_DEFS,
  BUG_DEFS,
  computeShippingPayout,
  depositInventory,
  cookRecipe,
  CROP_DEFS,
  CROP_ORDER,
  CURIOSITY_DEFS,
  DECOR_DEFS,
  DECOR_ORDER,
  DISH_DEFS,
  DISH_ORDER,
  FISH_DEFS,
  getTotalCount,
  INDOOR_DEFS,
  MACHINE_DEFS,
  MACHINE_ORDER,
  ORE_DEFS,
  RECIPES,
  SNACK_DEFS,
} from './systems/ShopSystem';
import { writeSlot, type FarmSave, type SlotFile } from './systems/SaveSystem';
import { HUD } from './ui/HUD';
import { Hotbar } from './ui/Hotbar';
import { SleepModal } from './ui/SleepModal';
import { DialogueModal } from './ui/DialogueModal';
import { ShopModal } from './ui/ShopModal';
import { InteriorDecorBar } from './ui/InteriorDecorBar';
import { Minimap } from './ui/Minimap';
import { BackpackModal } from './ui/BackpackModal';
import { CookingModal } from './ui/CookingModal';
import { NoteModal } from './ui/NoteModal';
import { JournalModal } from './ui/JournalModal';
import { FastTravelModal } from './ui/FastTravelModal';
import { BlacksmithModal } from './ui/BlacksmithModal';
import { CafeModal } from './ui/CafeModal';
import { MuseumModal } from './ui/MuseumModal';
import { BOAT_COIN_COST, BOAT_IRON_COST, BOAT_WOOD_COST, BoatModal } from './ui/BoatModal';
import { WardrobeModal } from './ui/WardrobeModal';
import { MailboxModal } from './ui/MailboxModal';
import { FestivalModal } from './ui/FestivalModal';
import { LibraryModal } from './ui/LibraryModal';
import { CommunityBoardModal } from './ui/CommunityBoardModal';
import { PetModal } from './ui/PetModal';
import { PhotoMode } from './ui/PhotoMode';
import { CommunityProjectSystem, COMMUNITY_BUNDLES, LIGHTHOUSE_COST, WINDMILL_COST } from './systems/CommunityProjectSystem';
import { SkyIsletScene } from './world/SkyIsletScene';
import { TownInteriorScene, type TownInteriorKind } from './world/TownInteriorScene';
import { ALL_NPC_IDS, HEART_EVENT_REWARDS } from './systems/QuestSystem';
import { ZoneBanner } from './ui/ZoneBanner';
import { TouchControls, type SmartContextMode } from './ui/TouchControls';

export function createGame(
  renderer: THREE.WebGLRenderer, audio: AudioSystem, file: SlotFile, setup: NewFarm | undefined,
  settings: Settings, change: (next: Settings) => boolean, pause: () => void, lifetime: AbortController,
  characterPreview?: CharacterPreview,
) {
  const signal = lifetime.signal;
  let paused = false;
  const canvas = renderer.domElement;
  const uiRoot = document.getElementById('ui-root')!;
  const floatingLayer = document.getElementById('floating-text-layer')!;
  const sceneFadeEl = document.getElementById('scene-fade')!;
  const saved = setup ? undefined : file.data;
  let playtime = saved?.playtime ?? 0;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.2, 120);
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();

  // Scene-group switching inside the SAME renderer (no extra WebGL contexts!)
  const outdoorGroup = new THREE.Group();
  outdoorGroup.name = 'OutdoorGroup';
  scene.add(outdoorGroup);

  const interiorRoom = new InteriorRoom();
  const interiorGroup = interiorRoom.group;
  interiorGroup.visible = false;
  scene.add(interiorGroup);

  const interiorDecor = new InteriorDecorSystem(interiorRoom);
  interiorGroup.add(interiorDecor.group);

  const caveScene = new CaveScene();
  const caveGroup = caveScene.group;
  caveGroup.visible = false;
  scene.add(caveGroup);

  const mining = new MiningSystem(caveScene);

  const museumScene = new MuseumScene();
  const museumGroup = museumScene.group;
  museumGroup.visible = false;
  scene.add(museumGroup);

  const reefScene = new ReefIslandScene();
  const reefGroup = reefScene.group;
  reefGroup.visible = false;
  scene.add(reefGroup);

  const skyIsletScene = new SkyIsletScene();
  const skyIsletGroup = skyIsletScene.group;
  skyIsletGroup.visible = false;
  scene.add(skyIsletGroup);

  const townInteriorScene = new TownInteriorScene();
  const townInteriorGroup = townInteriorScene.group;
  townInteriorGroup.visible = false;
  scene.add(townInteriorGroup);

  // --- Build Outdoor World (Single iconic handcrafted 600x600 island!) ---
  const worldSize: MapSize = 600;
  const worldArchetype: IslandArchetype = 'classic';
  const layout = generateIsland(worldSize, worldArchetype);
  setActiveZones(layout.zones);
  const terrain = new TerrainGrid(layout.grid, layout.zones.TOWN);
  outdoorGroup.add(terrain.group);

  const landmarks600 = new WorldLandmarks600(terrain, layout);
  outdoorGroup.add(landmarks600.group);

  const monsters = new MonsterSystem(terrain, layout.zones.MONSTER_ZONE, layout.ruinsChestTiles);
  outdoorGroup.add(monsters.group);

  const props = new PropsManager(terrain, layout);
  outdoorGroup.add(props.group);

  const chickenCoop = new ChickenCoop(terrain, layout.coopAnchor, layout.coopTiles);
  outdoorGroup.add(chickenCoop.group);

  const cozyBarn = new CozyBarn(terrain, layout.barnAnchor, layout.barnTiles);
  outdoorGroup.add(cozyBarn.group);

  const automation = new AutomationSystem(terrain, camera, floatingLayer);
  outdoorGroup.add(automation.group);

  const mailbox = new MailboxSystem();

  const festival = new FestivalSystem(terrain, layout.coreOffset);
  outdoorGroup.add(festival.group);

  const communityProjects = new CommunityProjectSystem(terrain);
  outdoorGroup.add(communityProjects.group);

  const merchantBoat = new MerchantBoat(terrain, layout.pierRect);
  outdoorGroup.add(merchantBoat.group);

  const introSystem = new IntroSystem(uiRoot);
  outdoorGroup.add(introSystem.group);

  const instrument = new InstrumentSystem(audio);
  const gamepad = new GamepadController();

  const zoneSystem = new ZoneSystem();
  const zoneBanner = new ZoneBanner(uiRoot);

  const farming = new FarmingSystem(terrain);
  outdoorGroup.add(farming.group);

  const quests = new QuestSystem();

  const seasonSystem = new SeasonSystem();
  outdoorGroup.add(seasonSystem.group);

  const weatherSystem = new WeatherSystem();
  outdoorGroup.add(weatherSystem.group);

  const wildlife = new WildlifeSystem(terrain);
  outdoorGroup.add(wildlife.group);

  const forage = new ForageSystem(terrain, layout);
  outdoorGroup.add(forage.group);

  const pet = new PetCompanion(terrain, camera, floatingLayer, { gx: layout.tentAnchor.gx + 1, gz: layout.tentAnchor.gz + 2 });
  outdoorGroup.add(pet.group);

  const dayCycle = new DayCycleSystem(scene, (factor) => props.setLanternGlow(factor));

  const particles = new ParticleSystem(camera, floatingLayer);
  scene.add(particles.group);

  const npcs = new NpcManager(terrain, props, farming, camera, floatingLayer, layout.npcHomes);
  npcs.spawnExtraTownsfolk(floatingLayer, [
    {
      id: 'tobi',
      label: 'Tobi',
      homeTile: { gx: 65 + layout.coreOffset, gz: 56 + layout.coreOffset },
      wanderRadius: 5,
      emotes: ['♪', '✨', '☕'],
      palette: { skin: 0xf6d3b6, hair: 0x2f2926, shirt: 0xe8f4ff, outfit: 0x5d8fc9, shoe: 0x4d3a2c, hatMain: 0xe06a4f, hatAccent: 0xffffff },
    },
    {
      id: 'mei',
      label: 'Mei',
      homeTile: { gx: 60 + layout.coreOffset, gz: 56 + layout.coreOffset },
      wanderRadius: 5,
      emotes: ['♥', '♪', '🌸'],
      palette: { skin: 0xffe3ce, hair: 0x443045, shirt: 0xfff0f5, outfit: 0x9b7cc4, shoe: 0x624536, hatMain: 0xffe066, hatAccent: 0xffffff },
    },
  ]);
  outdoorGroup.add(npcs.group);

  const minimap = new Minimap(uiRoot, () => audio.playUiClick());
  minimap.setMetadata(layout.districtLabels, layout.fastTravelSignposts);

  const fishing = new FishingSystem(
    camera,
    floatingLayer,
    () => {
      hud.showToast('The fish got away... try again!', 2000);
    },
    () => {
      audio.playBite();
    },
  );
  scene.add(fishing.group);

  const playerModel = new PlayerModel();
  scene.add(playerModel.group);

  const controller = new PlayerController(terrain, playerModel, camera, canvas, layout.spawnTile, signal);
  const selector = new TileSelector(terrain);
  scene.add(selector.group);

  // --- Game State ---
  let day = 1;
  let coins = 100;
  let energy = MAX_ENERGY;
  let toolTiers: ToolTiers = createDefaultToolTiers();
  let deepestCaveFloor = 0;
  let coopBuilt = false;
  let barnBuilt = false;
  const museumDonations = new Set<string>();
  let greenhouseUnlocked = false;
  let boatRepaired = false;
  let shrineBlessedDay = 0;
  let appearance: PlayerAppearance = setup?.appearance ?? createDefaultAppearance();
  const unlockedHats = new Set<HatId>(STARTER_HATS);
  const completedFestivals = new Set<string>();
  let forceFestivalPreview = false;
  let inventory: InventoryState = createDefaultInventory();
  let activeTool: ToolId = 'hoe';
  let activeSeedType: CropType = 'turnip';
  let activeDecorKind: DecorKind = 'fence';
  let activeMachineKind: MachineKind = 'copperSprinkler';
  let cottageUpgraded = false;
  let season: SeasonId = 'spring';
  let weather: WeatherType = 'sunny';
  let tomorrowWeather: WeatherType = weatherSystem.rollMorningWeather();
  const discoveredJournal = new Set<string>();
  let sceneMode: 'outdoor' | 'interior' | 'cave' | 'museum' | 'reef' | 'library' | 'school' | 'bakery' | 'skyIslet' = 'outdoor';
  const heartEventsClaimed = new Set<string>(saved?.v2?.heartEventsClaimed ?? []);
  let puppyName = saved?.v2?.puppyName ?? 'Mochi';
  let catAdopted = saved?.v2?.catAdopted ?? false;
  let catName = saved?.v2?.catName ?? 'Pippin';
  let petHearts = saved?.v2?.petHearts ?? 0;
  let starCropBonusCoins = saved?.v2?.starCropBonusCoins ?? 0;
  let ducksOwned = saved?.v2?.ducksOwned ?? 0;
  let bunniesOwned = saved?.v2?.bunniesOwned ?? 0;
  let goatsOwned = saved?.v2?.goatsOwned ?? 0;
  let pigsOwned = saved?.v2?.pigsOwned ?? 0;
  let treasureDetectorOwned = saved?.v2?.treasureDetectorOwned ?? false;
  const photoAlbum = new Set<string>(saved?.v2?.photoAlbum ?? []);
  const hybridFlowers: { gx: number; gz: number; kind: HybridFlowerKind }[] = saved?.v2?.hybridFlowers ? [...saved.v2.hybridFlowers] : [];
  let marshmallowBuff = saved?.v2?.marshmallowBuff ?? false;
  let stoneSkippedDay = saved?.v2?.stoneSkippedDay ?? 0;
  const v3: V3SaveState = saved?.v3
    ? {
        ...saved.v3,
        checklist: { ...saved.v3.checklist },
        cottagePaint: { ...saved.v3.cottagePaint },
        stats: { ...saved.v3.stats },
        scrapbookPhotos: [...saved.v3.scrapbookPhotos],
      }
    : createDefaultV3State(Boolean(setup));
  const achievements = new AchievementSystem(v3.achievements);
  props.setCottageTier(v3.cottageTier);
  props.setCottagePaint(v3.cottagePaint.roofColor, v3.cottagePaint.wallColor);
  interiorRoom.setTier(v3.cottageTier);
  setFarmUnlockState(Boolean(v3.plot1Owned), Boolean(v3.plot2Owned));
  landmarks600.setFarmKeyUnlocked(v3.farmKeyUnlocked !== false);
  landmarks600.setPlotOwned(1, Boolean(v3.plot1Owned));
  landmarks600.setPlotOwned(2, Boolean(v3.plot2Owned));
  monsters.syncDailyChests(v3.ruinsChestDay === day);
  let scooterActive = false;
  let detectorPingTimer = 0;
  const buriedTreasures: { gx: number; gz: number; found: boolean }[] = [];
  const spawnDailyTreasures = () => {
    buriedTreasures.length = 0;
    const off = Math.floor((worldSize - 128) / 2);
    const spots: [number, number][] = [
      [33 + off, 95 + off], [71 + off, 97 + off], [31 + off, 27 + off], [45 + off, 25 + off], [98 + off, 62 + off],
    ];
    for (let i = 0; i < 3; i++) {
      const [gx, gz] = spots[(day + i * 2) % spots.length];
      buriedTreasures.push({ gx, gz, found: false });
    }
  };
  spawnDailyTreasures();
  if (saved?.v2) {
    communityProjects.lighthouseBuilt = saved.v2.lighthouseBuilt;
    communityProjects.windmillBuilt = saved.v2.windmillBuilt;
    communityProjects.windmillCrop = saved.v2.windmillCrop;
    communityProjects.windmillReady = saved.v2.windmillReady;
    for (const b of saved.v2.completedBundles) communityProjects.completedBundles.add(b);
  }
  communityProjects.applyVisibility();
  const updateMoveMultiplier = () => {
    const base = communityProjects.hasSwiftBoots() ? 1.92 : 1.6;
    controller.sprintMultiplier = scooterActive && worldSize > 128 && sceneMode === 'outdoor' ? base * 1.35 : base;
  };
  updateMoveMultiplier();
  pet.setCatAdopted(catAdopted);
  let isTransitioning = false;
  let outdoorSavedPos = { wx: controller.position.x, wz: controller.position.z };
  let outdoorSavedYaw = 0;
  let savedFog: THREE.Fog | THREE.FogExp2 | null = null;
  let savedBg: THREE.Color | THREE.Texture | THREE.CubeTexture | null = null;

  function discoverItem(key: string, displayName: string): void {
    if (discoveredJournal.has(key)) return;
    discoveredJournal.add(key);
    hud.showToast(`✨ New Discovery: ${displayName}! [J]`, 3200);
  }

  function applyEnvironment(): void {
    const palette = seasonSystem.setSeason(season);
    terrain.applySeasonPalette(palette);
    props.applySeasonPalette(palette);
    weatherSystem.setWeather(weather);
    dayCycle.setEnvironmentModifiers(palette, weatherSystem.getLightingModifiers());
    minimap.rebuildTerrain(terrain, palette);
    playerModel.applyAppearance(appearance);
    mailbox.deliverMilestones({ day, season, friendship: quests.friendship, museumCount: museumDonations.size });
    props.setMailboxUnread(mailbox.hasUnread());
    festival.syncFestival(season, day, completedFestivals, forceFestivalPreview);
  }

  function persistState(): boolean {
    if (signal.aborted) return false;
    const posToSave = sceneMode !== 'outdoor' ? outdoorSavedPos : { wx: controller.position.x, wz: controller.position.z };
    const state: FarmSave = {
      playerName: setup?.playerName ?? saved!.playerName,
      farmName: setup?.farmName ?? saved!.farmName,
      playtime, lastSaved: Date.now(), lastPlayed: Date.now(),
      version: 11,
      dayProgress: dayCycle.progress,
      reefHarvest: reefScene.serializeHarvest(),
      day,
      coins,
      energy,
      toolTiers,
      deepestCaveFloor,
      coopBuilt,
      coopEggs: chickenCoop.serializeEggs(),
      barnBuilt,
      livestockCollectedToday: cozyBarn.collectedToday,
      placedMachines: automation.serialize(),
      museumDonations: Array.from(museumDonations),
      greenhouseUnlocked,
      boatRepaired,
      shrineBlessedDay,
      appearance,
      unlockedHats: Array.from(unlockedHats),
      mailLetters: mailbox.serialize(),
      completedFestivals: Array.from(completedFestivals),
      inventory,
      tilledTiles: terrain.getTilesOfType('tilled'),
      wateredTiles: terrain.getTilesOfType('watered'),
      crops: farming.serialize(),
      placedDecors: props.serializeDecors(),
      friendship: quests.friendship,
      dailyQuests: quests.dailyQuests,
      cottageUpgraded,
      placedFurniture: interiorDecor.serialize(),
      season,
      weather,
      tomorrowWeather,
      petState: { wx: pet.pos.x, wz: pet.pos.z, petsCount: pet.petsCount },
      discoveredJournal: Array.from(discoveredJournal),
      forageState: forage.serialize(),
      playerPos: posToSave,
      v2: {
        lighthouseBuilt: communityProjects.lighthouseBuilt,
        windmillBuilt: communityProjects.windmillBuilt,
        windmillCrop: communityProjects.windmillCrop,
        windmillReady: communityProjects.windmillReady,
        completedBundles: Array.from(communityProjects.completedBundles),
        heartEventsClaimed: Array.from(heartEventsClaimed),
        puppyName,
        catAdopted,
        catName,
        petHearts,
        starCropBonusCoins,
        mapSize: worldSize,
        archetype: worldArchetype,
        ducksOwned,
        bunniesOwned,
        goatsOwned,
        pigsOwned,
        treasureDetectorOwned,
        photoAlbum: Array.from(photoAlbum),
        hybridFlowers,
        marshmallowBuff,
        stoneSkippedDay,
      },
      v3: {
        ...v3,
        achievements: achievements.serialize(),
      },
    };
    saveWarning.hidden = writeSlot(file, state);
    return saveWarning.hidden;
  }

  const saveWarning = document.createElement('div');
  saveWarning.className = 'save-warning';
  saveWarning.setAttribute('role', 'alert');
  saveWarning.textContent = 'Progress is not saving. Check browser storage or another open game tab.';
  saveWarning.hidden = true;
  uiRoot.appendChild(saveWarning);
  if (saved) {
    dayCycle.setProgress(saved.dayProgress);
    reefScene.resetDailySpawns(saved.reefHarvest);
    day = saved.day;
    coins = saved.coins;
    energy = saved.energy;
    toolTiers = saved.toolTiers;
    deepestCaveFloor = saved.deepestCaveFloor;
    coopBuilt = saved.coopBuilt;
    barnBuilt = saved.barnBuilt;
    greenhouseUnlocked = saved.greenhouseUnlocked;
    boatRepaired = saved.boatRepaired;
    shrineBlessedDay = saved.shrineBlessedDay;
    appearance = saved.appearance;
    for (const h of saved.unlockedHats) unlockedHats.add(h);
    for (const f of saved.completedFestivals) completedFestivals.add(f);
    mailbox.load(saved.mailLetters);
    for (const d of saved.museumDonations) museumDonations.add(d);
    inventory = saved.inventory;
    cottageUpgraded = saved.cottageUpgraded;
    season = saved.season;
    weather = saved.weather;
    tomorrowWeather = saved.tomorrowWeather;
    for (const k of saved.discoveredJournal) discoveredJournal.add(k);
    if (saved.petState) {
      pet.setPosition(saved.petState.wx, saved.petState.wz);
      pet.petsCount = saved.petState.petsCount;
    }
    if (coopBuilt) {
      chickenCoop.build(saved.coopEggs);
      chickenCoop.addExtraSpecies(ducksOwned, bunniesOwned);
    }
    if (barnBuilt) {
      cozyBarn.build(saved.livestockCollectedToday);
      cozyBarn.addExtraLivestock(goatsOwned, pigsOwned);
    }
    for (const k of photoAlbum) discoveredJournal.add(`photo:${k}`);
    automation.loadFromSave(saved.placedMachines);
    forage.loadFromSave(saved.forageState, day);

    for (const t of saved.tilledTiles) {
      const cell = terrain.getCell(t.gx, t.gz);
      if (cell && (cell.type === 'grass' || cell.type === 'dirt')) {
        cell.type = 'tilled';
      }
    }
    for (const w of saved.wateredTiles) {
      const cell = terrain.getCell(w.gx, w.gz);
      if (cell && (cell.type === 'grass' || cell.type === 'dirt' || cell.type === 'tilled')) {
        cell.type = 'watered';
      }
    }
    terrain.rebuildAll();
    farming.loadFromSave(saved.crops);
    for (const d of saved.placedDecors) {
      props.placeDecor(d.gx, d.gz, d.kind, false);
    }
    props.setCottageUpgraded(cottageUpgraded);
    props.setGreenhouseUnlocked(greenhouseUnlocked);
    props.setBoatRepaired(boatRepaired);
    museumScene.syncDonations(museumDonations);
    interiorDecor.loadFromSave(saved.placedFurniture);
    quests.loadFromSave(saved.friendship, saved.dailyQuests, day);
    const savedPos = saved.playerPos;
    if (savedPos) {
      const pg = terrain.worldToGrid(savedPos.wx, savedPos.wz);
      const savedCell = terrain.getCell(pg.gx, pg.gz);
      if (savedCell && savedCell.type !== 'water' && !savedCell.blocked) {
        controller.setPosition(savedPos.wx, savedPos.wz, true);
        outdoorSavedPos = { wx: savedPos.wx, wz: savedPos.wz };
      } else {
        const safe = terrain.findNearestWalkableTile(layout.spawnTile.gx, layout.spawnTile.gz);
        const sw = terrain.gridToWorld(safe.gx, safe.gz);
        controller.setPosition(sw.wx, sw.wz, true);
        outdoorSavedPos = { wx: sw.wx, wz: sw.wz };
      }
    } else {
      outdoorSavedPos = { wx: controller.position.x, wz: controller.position.z };
    }
  } else {
    quests.ensureQuestsForDay(day);
    season = getSeasonForDay(day);
    forage.ensureForDay(day);
  }

  applyEnvironment();

  // --- Scene Switching (Outdoor <-> Cottage Interior) ---
  function wait(ms: number): Promise<void> {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  async function enterCottage(): Promise<void> {
    if (sceneMode !== 'outdoor' || isTransitioning || !cottageUpgraded) return;
    isTransitioning = true;
    audio.playDoor();
    controller.clearKeys();
    fishing.cancel();
    outdoorSavedPos = { wx: controller.position.x, wz: controller.position.z };
    outdoorSavedYaw = controller.getCameraYaw();

    sceneFadeEl.classList.add('active');
    await wait(360);

    sceneMode = 'interior';
    outdoorGroup.visible = false;
    caveGroup.visible = false;
    interiorGroup.visible = true;
    selector.group.visible = false;
    npcs.hideAllBubbles();
    pet.hideBubble();
    dayCycle.setOutdoorLightsEnabled(false);

    controller.customWalkableCheck = (wx, wz) => {
      const { gx, gz } = interiorRoom.worldToGrid(wx, wz);
      return !interiorDecor.isBlocked(gx, gz);
    };
    controller.customWorldToGrid = (wx, wz) => interiorRoom.worldToGrid(wx, wz);

    const spawn = interiorRoom.getDoorSpawnPos();
    controller.setPosition(spawn.wx, spawn.wz, true);
    controller.facingAngle = Math.PI; // face north into the room
    refreshUI();

    await wait(120);
    sceneFadeEl.classList.remove('active');
    await wait(360);
    isTransitioning = false;
  }

  async function exitCottage(): Promise<void> {
    if (sceneMode !== 'interior' || isTransitioning) return;
    isTransitioning = true;
    audio.playDoor();
    controller.clearKeys();
    interiorDecor.isDecorMode = false;

    sceneFadeEl.classList.add('active');
    await wait(360);

    sceneMode = 'outdoor';
    interiorGroup.visible = false;
    outdoorGroup.visible = true;
    selector.group.visible = true;
    dayCycle.setOutdoorLightsEnabled(true);

    controller.customWalkableCheck = null;
    controller.customWorldToGrid = null;
    controller.setPosition(outdoorSavedPos.wx, outdoorSavedPos.wz, true);
    controller.setCameraYaw(outdoorSavedYaw);
    controller.facingAngle = 0; // face south toward the yard
    refreshUI();

    await wait(120);
    sceneFadeEl.classList.remove('active');
    await wait(360);
    isTransitioning = false;
  }

  async function enterCave(floor = 1): Promise<void> {
    if (sceneMode === 'interior' || isTransitioning) return;
    isTransitioning = true;
    audio.playDoor();
    controller.clearKeys();
    fishing.cancel();
    if (sceneMode === 'outdoor') {
      outdoorSavedPos = { wx: controller.position.x, wz: controller.position.z };
      outdoorSavedYaw = controller.getCameraYaw();
      savedFog = scene.fog as THREE.Fog | THREE.FogExp2 | null;
      savedBg = scene.background;
    }

    sceneFadeEl.classList.add('active');
    await wait(350);

    sceneMode = 'cave';
    outdoorGroup.visible = false;
    interiorGroup.visible = false;
    caveGroup.visible = true;
    selector.group.visible = true;
    npcs.hideAllBubbles();
    pet.hideBubble();
    dayCycle.setOutdoorLightsEnabled(false);
    scene.fog = new THREE.FogExp2(0x181a24, 0.025);
    scene.background = new THREE.Color(0x181a24);

    mining.generateFloor(floor);
    if (floor > deepestCaveFloor) deepestCaveFloor = floor;

    controller.customWalkableCheck = (wx, wz) => caveScene.isWalkable(wx, wz);
    controller.customWorldToGrid = (wx, wz) => caveScene.worldToGrid(wx, wz);

    const sp = caveScene.gridToWorld(caveScene.spawnTile.gx, caveScene.spawnTile.gz);
    controller.setPosition(sp.wx, sp.wz, true);
    controller.facingAngle = Math.PI;
    refreshUI();
    persistState();
    hud.showToast(`Underground Cave • Floor ${floor}`, 2200);

    await wait(120);
    sceneFadeEl.classList.remove('active');
    await wait(350);
    isTransitioning = false;
  }

  async function exitCave(): Promise<void> {
    if (sceneMode !== 'cave' || isTransitioning) return;
    isTransitioning = true;
    audio.playDoor();
    controller.clearKeys();
    fishing.cancel();

    sceneFadeEl.classList.add('active');
    await wait(350);

    sceneMode = 'outdoor';
    caveGroup.visible = false;
    outdoorGroup.visible = true;
    selector.group.visible = true;
    dayCycle.setOutdoorLightsEnabled(true);
    scene.fog = savedFog;
    scene.background = savedBg;

    controller.customWalkableCheck = null;
    controller.customWorldToGrid = null;
    controller.setPosition(outdoorSavedPos.wx, outdoorSavedPos.wz, true);
    controller.setCameraYaw(outdoorSavedYaw);
    controller.facingAngle = 0;
    refreshUI();

    await wait(120);
    sceneFadeEl.classList.remove('active');
    await wait(350);
    isTransitioning = false;
  }

  async function enterTownInterior(kind: TownInteriorKind): Promise<void> {
    if (sceneMode !== 'outdoor' || isTransitioning) return;
    isTransitioning = true;
    audio.playDoor();
    controller.clearKeys();
    fishing.cancel();
    outdoorSavedPos = { wx: controller.position.x, wz: controller.position.z };
    outdoorSavedYaw = controller.getCameraYaw();
    savedFog = scene.fog as THREE.Fog | THREE.FogExp2 | null;
    savedBg = scene.background;
    sceneFadeEl.classList.add('active');
    await wait(300);

    sceneMode = kind;
    outdoorGroup.visible = false;
    caveGroup.visible = false;
    interiorGroup.visible = false;
    museumGroup.visible = false;
    reefGroup.visible = false;
    skyIsletGroup.visible = false;
    townInteriorScene.setKind(kind);
    townInteriorGroup.visible = true;
    selector.group.visible = false;
    npcs.hideAllBubbles();
    pet.hideBubble();
    automation.hideAllBubbles();
    dayCycle.setOutdoorLightsEnabled(false);
    scene.fog = null;
    scene.background = new THREE.Color(kind === 'library' ? 0x2c241d : kind === 'school' ? 0x3b3025 : 0x3a2626);
    controller.customWalkableCheck = (wx, wz) => townInteriorScene.isWalkable(wx, wz);
    controller.customWorldToGrid = (wx, wz) => ({ gx: Math.round(wx + 5), gz: Math.round(wz + 5) });
    controller.setPosition(0, 3.2, true);
    controller.facingAngle = Math.PI;
    refreshUI();
    await wait(100);
    sceneFadeEl.classList.remove('active');
    await wait(250);
    isTransitioning = false;
  }

  async function exitTownInterior(): Promise<void> {
    if ((sceneMode !== 'library' && sceneMode !== 'school' && sceneMode !== 'bakery') || isTransitioning) return;
    isTransitioning = true;
    audio.playDoor();
    controller.clearKeys();
    sceneFadeEl.classList.add('active');
    await wait(300);

    sceneMode = 'outdoor';
    townInteriorGroup.visible = false;
    outdoorGroup.visible = true;
    dayCycle.setOutdoorLightsEnabled(true);
    scene.fog = savedFog;
    scene.background = savedBg;
    controller.customWalkableCheck = null;
    controller.customWorldToGrid = null;
    controller.setPosition(outdoorSavedPos.wx, outdoorSavedPos.wz, true);
    controller.setCameraYaw(outdoorSavedYaw);
    controller.facingAngle = 0;
    refreshUI();
    await wait(100);
    sceneFadeEl.classList.remove('active');
    await wait(250);
    isTransitioning = false;
  }

  async function enterSkyIslet(): Promise<void> {
    if (sceneMode !== 'outdoor' || isTransitioning) return;
    isTransitioning = true;
    audio.playZoneChime();
    controller.clearKeys();
    fishing.cancel();
    outdoorSavedPos = { wx: controller.position.x, wz: controller.position.z };
    outdoorSavedYaw = controller.getCameraYaw();
    savedFog = scene.fog as THREE.Fog | THREE.FogExp2 | null;
    savedBg = scene.background;
    sceneFadeEl.classList.add('active');
    await wait(350);

    sceneMode = 'skyIslet';
    outdoorGroup.visible = false;
    skyIsletGroup.visible = true;
    selector.group.visible = false;
    npcs.hideAllBubbles();
    pet.hideBubble();
    automation.hideAllBubbles();
    dayCycle.setOutdoorLightsEnabled(false);
    scene.fog = null;
    scene.background = new THREE.Color(0x93d4fa);
    controller.customWalkableCheck = (wx, wz) => skyIsletScene.isWalkable(wx, wz);
    controller.customWorldToGrid = (wx, wz) => ({ gx: Math.round(wx + 6), gz: Math.round(wz + 6) });
    controller.setPosition(0, 3.6, true);
    controller.facingAngle = Math.PI;
    refreshUI();
    hud.showToast('Welcome to Sky Cloud Islet! Gather glowing Starflowers!', 2800);
    await wait(120);
    sceneFadeEl.classList.remove('active');
    await wait(300);
    isTransitioning = false;
  }

  async function exitSkyIslet(): Promise<void> {
    if (sceneMode !== 'skyIslet' || isTransitioning) return;
    isTransitioning = true;
    audio.playZoneChime();
    controller.clearKeys();
    sceneFadeEl.classList.add('active');
    await wait(350);

    sceneMode = 'outdoor';
    skyIsletGroup.visible = false;
    outdoorGroup.visible = true;
    dayCycle.setOutdoorLightsEnabled(true);
    scene.fog = savedFog;
    scene.background = savedBg;
    controller.customWalkableCheck = null;
    controller.customWorldToGrid = null;
    controller.setPosition(outdoorSavedPos.wx, outdoorSavedPos.wz, true);
    controller.setCameraYaw(outdoorSavedYaw);
    refreshUI();
    await wait(120);
    sceneFadeEl.classList.remove('active');
    await wait(300);
    isTransitioning = false;
  }

  async function enterMuseum(): Promise<void> {
    if (sceneMode !== 'outdoor' || isTransitioning) return;
    isTransitioning = true;
    audio.playDoor();
    controller.clearKeys();
    fishing.cancel();
    outdoorSavedPos = { wx: controller.position.x, wz: controller.position.z };
    outdoorSavedYaw = controller.getCameraYaw();
    savedFog = scene.fog as THREE.Fog | THREE.FogExp2 | null;
    savedBg = scene.background;

    sceneFadeEl.classList.add('active');
    await wait(350);

    sceneMode = 'museum';
    outdoorGroup.visible = false;
    caveGroup.visible = false;
    interiorGroup.visible = false;
    reefGroup.visible = false;
    museumGroup.visible = true;
    selector.group.visible = false;
    npcs.hideAllBubbles();
    pet.hideBubble();
    automation.hideAllBubbles();
    dayCycle.setOutdoorLightsEnabled(false);
    scene.fog = null;
    scene.background = new THREE.Color(0xefe9dc);

    museumScene.syncDonations(museumDonations);
    controller.customWalkableCheck = (wx, wz) => museumScene.isWalkable(wx, wz);
    controller.customWorldToGrid = (wx, wz) => museumScene.worldToGrid(wx, wz);
    const sp = museumScene.gridToWorld(museumScene.spawnTile.gx, museumScene.spawnTile.gz);
    controller.setPosition(sp.wx, sp.wz, true);
    controller.facingAngle = Math.PI;
    refreshUI();
    hud.showToast('Town Museum — Aquarium, Fossils & Bugs!', 2400);

    await wait(120);
    sceneFadeEl.classList.remove('active');
    await wait(350);
    isTransitioning = false;
  }

  async function exitMuseum(): Promise<void> {
    if (sceneMode !== 'museum' || isTransitioning) return;
    isTransitioning = true;
    audio.playDoor();
    controller.clearKeys();

    sceneFadeEl.classList.add('active');
    await wait(350);

    sceneMode = 'outdoor';
    museumGroup.visible = false;
    outdoorGroup.visible = true;
    selector.group.visible = true;
    dayCycle.setOutdoorLightsEnabled(true);
    scene.fog = savedFog;
    scene.background = savedBg;
    controller.customWalkableCheck = null;
    controller.customWorldToGrid = null;
    controller.setPosition(outdoorSavedPos.wx, outdoorSavedPos.wz, true);
    controller.setCameraYaw(outdoorSavedYaw);
    controller.facingAngle = 0;
    refreshUI();

    await wait(120);
    sceneFadeEl.classList.remove('active');
    await wait(350);
    isTransitioning = false;
  }

  async function sailToReef(): Promise<void> {
    if (sceneMode !== 'outdoor' || isTransitioning || !boatRepaired) return;
    isTransitioning = true;
    audio.playOceanWaves();
    controller.clearKeys();
    fishing.cancel();
    outdoorSavedPos = { wx: controller.position.x, wz: controller.position.z };
    outdoorSavedYaw = controller.getCameraYaw();
    savedFog = scene.fog as THREE.Fog | THREE.FogExp2 | null;
    savedBg = scene.background;

    sceneFadeEl.classList.add('active');
    await wait(380);

    sceneMode = 'reef';
    outdoorGroup.visible = false;
    caveGroup.visible = false;
    museumGroup.visible = false;
    interiorGroup.visible = false;
    reefGroup.visible = true;
    selector.group.visible = true;
    npcs.hideAllBubbles();
    pet.hideBubble();
    automation.hideAllBubbles();
    dayCycle.setOutdoorLightsEnabled(false);
    scene.fog = new THREE.FogExp2(0x88e6f2, 0.011);
    scene.background = new THREE.Color(0x88e6f2);

    controller.sceneGroundY = (x,z) => reefScene.groundY(x,z);
    controller.customWalkableCheck = (wx, wz) => reefScene.isWalkable(wx, wz);
    controller.customWorldToGrid = (wx, wz) => reefScene.worldToGrid(wx, wz);
    const sp = reefScene.gridToWorld(reefScene.spawnTile.gx, reefScene.spawnTile.gz);
    controller.setPosition(sp.wx, sp.wz, true);
    controller.facingAngle = 0;
    refreshUI();
    hud.showToast('Arrived at Secret Tropical Reef Island!', 2800);

    await wait(120);
    sceneFadeEl.classList.remove('active');
    await wait(360);
    isTransitioning = false;
  }

  async function returnFromReef(): Promise<void> {
    if (sceneMode !== 'reef' || isTransitioning) return;
    isTransitioning = true;
    audio.playOceanWaves();
    controller.clearKeys();
    fishing.cancel();

    sceneFadeEl.classList.add('active');
    await wait(360);

    sceneMode = 'outdoor';
    reefGroup.visible = false;
    controller.sceneGroundY = undefined;
    outdoorGroup.visible = true;
    selector.group.visible = true;
    dayCycle.setOutdoorLightsEnabled(true);
    scene.fog = savedFog;
    scene.background = savedBg;
    controller.customWalkableCheck = null;
    controller.customWorldToGrid = null;
    controller.setPosition(outdoorSavedPos.wx, outdoorSavedPos.wz, true);
    controller.setCameraYaw(outdoorSavedYaw);
    controller.facingAngle = Math.PI;
    refreshUI();

    await wait(120);
    sceneFadeEl.classList.remove('active');
    await wait(350);
    isTransitioning = false;
  }

  function consumeEnergy(cost: number): boolean {
    if (energy <= 0) {
      hud.showToast("You're out of energy! Eat a snack or rest in your cottage.", 2800);
      return false;
    }
    energy = Math.max(0, energy - cost);
    refreshUI();
    return true;
  }

  function restoreEnergy(amount: number, label: string): void {
    energy = Math.min(MAX_ENERGY, energy + amount);
    audio.playEat();
    particles.spawnSparkles(playerModel.group.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 0x8df0a8);
    particles.spawnFloatingText(
      playerModel.group.position.clone().add(new THREE.Vector3(0, 1.55, 0)),
      `+${amount}⚡ ${label}`,
      '#3e8f35',
    );
    refreshUI();
    persistState();
  }

  function getLineTiles(start: { gx: number; gz: number }, count: number): { gx: number; gz: number }[] {
    if (count <= 1) return [start];
    const fx = Math.sin(controller.facingAngle);
    const fz = Math.cos(controller.facingAngle);
    const dx = Math.abs(fx) >= Math.abs(fz) ? Math.sign(fx || 1) : 0;
    const dz = Math.abs(fx) < Math.abs(fz) ? Math.sign(fz || 1) : 0;
    const out: { gx: number; gz: number }[] = [];
    for (let i = 0; i < count; i++) {
      out.push({ gx: start.gx + dx * i, gz: start.gz + dz * i });
    }
    return out;
  }

  function performBuyCoop(): void {
    if (coopBuilt) return;
    if (coins < CHICKEN_COOP_COST) {
      hud.showToast(`Need ${CHICKEN_COOP_COST}g to build the Chicken Coop!`);
      return;
    }
    coins -= CHICKEN_COOP_COST;
    coopBuilt = true;
    chickenCoop.build();
    chickenCoop.spawnMorningEggs();
    audio.playUpgrade();
    const cw = terrain.gridToWorld(layout.coopAnchor.gx, layout.coopAnchor.gz);
    particles.spawnSparkles(new THREE.Vector3(cw.wx + 0.5, 1.3, cw.wz + 0.5), 0xffe46b);
    refreshUI();
    if (shopModal.isOpen) shopModal.render(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt);
    persistState();
    hud.showToast('Chicken Coop built on your Farm Plot! 3 Chickens moved in!', 3800);
  }

  function performBuyBarn(): void {
    if (barnBuilt) return;
    if (coins < COZY_BARN_COST) {
      hud.showToast(`Need ${COZY_BARN_COST}g to build the Cozy Barn!`);
      return;
    }
    coins -= COZY_BARN_COST;
    barnBuilt = true;
    cozyBarn.build();
    audio.playUpgrade();
    const bw = terrain.gridToWorld(layout.barnAnchor.gx, layout.barnAnchor.gz);
    particles.spawnSparkles(new THREE.Vector3(bw.wx + 1.0, 1.6, bw.wz + 0.5), 0xffe46b);
    refreshUI();
    if (shopModal.isOpen) shopModal.render(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt);
    persistState();
    hud.showToast('Cozy Barn built on your Farm Plot! 2 Cows & 2 Sheep moved in!', 3800);
  }

  function performCottageUpgrade(): void {
    if (cottageUpgraded) return;
    if (coins < COTTAGE_UPGRADE_COST) {
      hud.showToast(`Need ${COTTAGE_UPGRADE_COST}g to upgrade to a Cottage!`);
      return;
    }
    coins -= COTTAGE_UPGRADE_COST;
    cottageUpgraded = true;
    props.setCottageUpgraded(true);
    const w0 = terrain.gridToWorld(layout.tentAnchor.gx, layout.tentAnchor.gz);
    particles.spawnSparkles(new THREE.Vector3(w0.wx + 0.5, 1.4, w0.wz + 0.5), 0xffe46b);
    refreshUI();
    if (shopModal.isOpen) shopModal.render(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt);
    if (sleepModal.isOpen) sleepModal.close();
    persistState();
    hud.showToast('Cottage built! Interact with the door to step inside.', 3600);
  }

  // --- Modals & UI (single registry replaces duplicated 14-modal chains) ---
  function getOpenModalEntry(): { id: string; close: () => void } | null {
    const entries: { id: string; open: boolean; close: () => void }[] = [
      { id: 'shop', open: shopModal.isOpen, close: () => shopModal.close() },
      { id: 'backpack', open: backpackModal.isOpen, close: () => backpackModal.close() },
      { id: 'cooking', open: cookingModal.isOpen, close: () => cookingModal.close() },
      { id: 'note', open: noteModal.isOpen, close: () => noteModal.close() },
      { id: 'journal', open: journalModal.isOpen, close: () => journalModal.close() },
      { id: 'fastTravel', open: fastTravelModal.isOpen, close: () => fastTravelModal.close() },
      { id: 'blacksmith', open: blacksmithModal.isOpen, close: () => blacksmithModal.close() },
      { id: 'cafe', open: cafeModal.isOpen, close: () => cafeModal.close() },
      { id: 'museum', open: museumModal.isOpen, close: () => museumModal.close() },
      { id: 'boat', open: boatModal.isOpen, close: () => boatModal.close() },
      { id: 'wardrobe', open: wardrobeModal.isOpen, close: () => wardrobeModal.close() },
      {
        id: 'mailbox',
        open: mailboxModal.isOpen,
        close: () => {
          mailbox.markAllRead();
          props.setMailboxUnread(mailbox.hasUnread());
          persistState();
          mailboxModal.close();
        },
      },
      { id: 'festival', open: festivalModal.isOpen, close: () => festivalModal.close() },
      { id: 'library', open: libraryModal.isOpen, close: () => libraryModal.close() },
      { id: 'community', open: communityBoardModal.isOpen, close: () => communityBoardModal.close() },
      { id: 'pet', open: petModal.isOpen, close: () => petModal.close() },
      { id: 'minimap', open: minimap.isExpandedOverlay, close: () => minimap.toggleOverlay() },
      { id: 'dialogue', open: dialogueModal.isOpen, close: () => { dialogueModal.close(); npcs.stopTalking(); } },
      { id: 'sleep', open: sleepModal.isOpen, close: () => sleepModal.close() },
    ];
    return entries.find((e) => e.open) ?? null;
  }

  function isAnyModalOpen(): boolean {
    return introSystem.isActive || !!getOpenModalEntry() || sleepModal.isSleeping || isTransitioning;
  }

  async function warpToSignpost(id: FastTravelId): Promise<void> {
    if (isTransitioning || sceneMode !== 'outdoor') return;
    const dest = props.getFastTravelSpawnWorld(id);
    if (!dest) return;
    isTransitioning = true;
    controller.clearKeys();
    fishing.cancel();
    audio.playDoor();

    sceneFadeEl.classList.add('active');
    await wait(340);

    controller.setPosition(dest.x, dest.z, true);
    pet.setPosition(dest.x - 1.2, dest.z + 1.0);
    persistState();
    const label = props.fastTravelSignposts.find((s) => s.id === id)?.label ?? id;
    hud.showToast(`Arrived at ${label}!`, 2200);

    await wait(120);
    sceneFadeEl.classList.remove('active');
    await wait(340);
    isTransitioning = false;
  }

  function openJournal(): void {
    controller.clearKeys();
    fishing.cancel();
    dialogueModal.close();
    shopModal.close();
    backpackModal.close();
    cookingModal.close();
    noteModal.close();
    npcs.stopTalking();
    audio.playUiClick();
    const closestFriend = (() => {
      let bestName = 'None';
      let bestVal = 0;
      for (const id of ALL_NPC_IDS) {
        const v = quests.friendship[id] ?? 0;
        if (v > bestVal) { bestVal = v; bestName = id.charAt(0).toUpperCase() + id.slice(1); }
      }
      return bestName;
    })();
    journalModal.open(discoveredJournal, {
      unlocked: achievements.unlocked,
      unlockedTitles: achievements.getUnlockedTitles(),
      activeTitle: v3.activeTitle,
      day,
      cropsHarvested: v3.stats.cropsHarvested,
      fishCaught: v3.stats.fishCaught,
      dishesCooked: v3.stats.dishesCooked,
      bugsCaught: v3.stats.bugsCaught,
      closestFriend,
      photos: v3.scrapbookPhotos,
      onSelectTitle: (title) => {
        v3.activeTitle = title;
        audio.playUiClick();
        persistState();
      },
    });
  }

  function openBackpack(): void {
    controller.clearKeys();
    fishing.cancel();
    dialogueModal.close();
    shopModal.close();
    npcs.stopTalking();
    audio.playUiClick();
    backpackModal.open(inventory);
  }

  function openDialogue(npcId: NpcId, justCompleted = false): void {
    controller.clearKeys();
    fishing.cancel();
    if (!justCompleted) audio.playDialogueBlip();
    npcs.startTalking(npcId, controller.position);
    if (npcId === 'pip' && v3.farmKeyUnlocked === false) {
      v3.farmKeyUnlocked = true;
      landmarks600.setFarmKeyUnlocked(true);
      introSystem.setQuestHint(null);
      audio.playQuestComplete();
      hud.showToast("🔑 Pip handed you Grandpa's Farm Key! Cross the North Bridge past the NPC House to enter your farm.", 5200);
      persistState();
    }
    const q = quests.dailyQuests[npcId];
    dialogueModal.open({
      npcId,
      hearts: quests.friendship[npcId],
      quest: q,
      itemLabel: quests.getItemLabel(q),
      progress: quests.getProgress(q, inventory),
      canGive: quests.canComplete(npcId, inventory),
      justCompleted,
    });
  }

  function openShop(tab?: 'seeds' | 'decor' | 'farm' | 'indoor'): void {
    controller.clearKeys();
    fishing.cancel();
    dialogueModal.close();
    npcs.stopTalking();
    shopModal.open(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt, tab);
  }

  function canCastFishingAtTarget(): boolean {
    if (sceneMode === 'cave') {
      const pGrid = caveScene.worldToGrid(controller.position.x, controller.position.z);
      if (!caveScene.isWalkable(controller.position.x, controller.position.z)) return false;
      const t = controller.getTargetTile();
      return caveScene.isCavePoolTile(t.gx, t.gz) && !(pGrid.gx === t.gx && pGrid.gz === t.gz);
    }
    if (sceneMode === 'reef') {
      const t = controller.getTargetTile();
      return reefScene.isWaterTile(t.gx, t.gz);
    }
    const pGrid = terrain.worldToGrid(controller.position.x, controller.position.z);
    const pCell = terrain.getCell(pGrid.gx, pGrid.gz);
    if (!pCell || pCell.type === 'water' || pCell.blocked) return false;
    const target = controller.getTargetTile();
    return fishing.canCastAt(terrain, target.gx, target.gz);
  }

  const hud = new HUD(uiRoot, {
    onCycleTimeOfDay: () => {
      audio.playUiClick();
      const phase = dayCycle.advanceTimePhase();
      persistState();
      refreshUI();
      hud.showToast(`Time shifted to ${phase === 'golden' ? 'Golden Hour' : phase.charAt(0).toUpperCase() + phase.slice(1)}`, 1800);
    },
    onOpenShop: () => {
      if (!sleepModal.isOpen && !sleepModal.isSleeping) {
        audio.playUiClick();
        openShop(sceneMode === 'interior' ? 'indoor' : 'seeds');
      }
    },
    onOpenBackpack: () => {
      if (!sleepModal.isOpen && !sleepModal.isSleeping) {
        openBackpack();
      }
    },
    onOpenJournal: () => {
      if (!sleepModal.isOpen && !sleepModal.isSleeping) {
        openJournal();
      }
    },
    onToggleMap: () => {
      if (!settings.minimap || isTransitioning) return;
      const openModal = getOpenModalEntry();
      if (!openModal || openModal.id === 'minimap') {
        minimap.toggleOverlay();
        audio.playUiClick();
      }
    },
    onTogglePhoto: () => {
      if (isAnyModalOpen() || isTransitioning) return;
      photoMode.toggle();
    },
    onToggleMute: () => {
      const muted = !settings.muted;
      if (!change({ ...settings, muted })) {
        hud.showToast('Audio changed for this session only.');
        return;
      }
      hud.showToast(muted ? 'Audio muted' : 'Audio on', 1400);
    },
    onToggleDecorMode: () => {
      if (sceneMode !== 'interior') return;
      audio.playUiClick();
      interiorDecor.isDecorMode = !interiorDecor.isDecorMode;
      refreshUI();
    },
    onExitInterior: () => {
      if (isTransitioning) return;
      if (sceneMode === 'interior') void exitCottage();
      else if (sceneMode === 'museum') void exitMuseum();
      else if (sceneMode === 'cave') void exitCave();
      else if (sceneMode === 'reef') void returnFromReef();
      else if (sceneMode === 'skyIslet') void exitSkyIslet();
      else if (sceneMode === 'library' || sceneMode === 'school' || sceneMode === 'bakery') void exitTownInterior();
    },
    onPause: () => { if (!isAnyModalOpen()) pause(); },
  });

  // The HUD can wrap as the viewport, language and inventory change.
  const hudTop = uiRoot.querySelector<HTMLElement>('.hud-top')!;
  const hudSize = new ResizeObserver(() => {
    uiRoot.style.setProperty('--hud-bottom', Math.ceil(hudTop.getBoundingClientRect().bottom) + 'px');
  });
  hudSize.observe(hudTop);
  signal.addEventListener('abort', () => hudSize.disconnect());

  const starterChecklist = new StarterChecklist(uiRoot, () => {
    v3.checklist.dismissed = true;
    persistState();
  });
  const unlockAchievement = (id: string) => {
    const def = achievements.unlock(id);
    if (def) {
      v3.achievements = achievements.serialize();
      audio.playQuestComplete();
      hud.showToast(`🏆 Achievement: ${def.name} (Title: ${def.titleReward})`, 3800);
    }
  };
  const checkStarterStep = (step: 'tilled' | 'plantedWatered' | 'talkedNpc' | 'caughtFish' | 'slept') => {
    if (v3.checklist[step]) return;
    v3.checklist[step] = true;
    coins += 25;
    audio.playCoin();
    const cl = v3.checklist;
    if (cl.tilled && cl.plantedWatered && cl.talkedNpc && cl.caughtFish && cl.slept && !cl.wreathRewarded) {
      cl.wreathRewarded = true;
      inventory.indoor.welcomeWreath = (inventory.indoor.welcomeWreath ?? 0) + 1;
      unlockAchievement('checklist_done');
      hud.showToast('🎉 Starter Goals complete! Received Welcome Wreath decor!', 4200);
    }
    starterChecklist.render(v3.checklist);
    refreshUI();
    persistState();
  };
  const kalimbaBar = new KalimbaBar(
    uiRoot,
    (noteIdx) => {
      const played = instrument.playNote(noteIdx);
      if (!played) return;
      unlockAchievement('kalimba_player');
      particles.spawnFloatingText(controller.position.clone().add(new THREE.Vector3(0, 1.5, 0)), '♪', '#e59d4c');
      if (v3.kalimbaGiftedDay !== day) {
        const nearNpc = npcs.getNearestInteractableNpc(controller.position);
        if (nearNpc) {
          v3.kalimbaGiftedDay = day;
          quests.friendship[nearNpc] = Math.min(5, (quests.friendship[nearNpc] ?? 0) + 1);
          particles.spawnHearts(controller.position.clone().add(new THREE.Vector3(0, 1.2, 0)));
          hud.showToast(`🎶 ${nearNpc.charAt(0).toUpperCase() + nearNpc.slice(1)} loved your kalimba tune! +1 ♥`, 2800);
          persistState();
        }
      }
    },
    () => audio.playUiClick(),
  );
  const merchantModal = new MerchantModal(uiRoot, {
    onBuy: (item) => {
      if (coins < item.price) return;
      coins -= item.price;
      unlockAchievement('merchant_fan');
      if (item.kind === 'seed' && item.refId) {
        const cid = item.refId as CropType;
        inventory.seeds[cid] = (inventory.seeds[cid] ?? 0) + (item.qty ?? 1);
      } else if (item.kind === 'indoor' && item.refId) {
        const fid = item.refId as keyof typeof inventory.indoor;
        inventory.indoor[fid] = (inventory.indoor[fid] ?? 0) + (item.qty ?? 1);
      } else if (item.kind === 'hat' && item.refId) {
        unlockedHats.add(item.refId as HatId);
      } else if (item.kind === 'treat') {
        inventory.snacks.petTreat = (inventory.snacks.petTreat ?? 0) + (item.qty ?? 3);
      } else if (item.kind === 'crate') {
        const roll = Math.random();
        if (roll < 0.35) {
          inventory.indoor.starryRug = (inventory.indoor.starryRug ?? 0) + 1;
          hud.showToast('🎁 Mystery Crate: Starry Velvet Rug!', 3200);
        } else if (roll < 0.7) {
          inventory.curiosities.ancientRelic = (inventory.curiosities.ancientRelic ?? 0) + 1;
          hud.showToast('🎁 Mystery Crate: Ancient Relic!', 3200);
        } else {
          inventory.ores.emerald = (inventory.ores.emerald ?? 0) + 2;
          hud.showToast('🎁 Mystery Crate: 2× Emerald!', 3200);
        }
      }
      audio.playCoin();
      merchantModal.render(day, coins, unlockedHats);
      refreshUI();
      persistState();
    },
    onClose: () => audio.playUiClick(),
  });
  const cafeGameModal = new CafeGameModal(
    uiRoot,
    (earned) => {
      coins += earned;
      unlockAchievement('cafe_champ');
      if (v3.cafeMatchDay !== day) {
        v3.cafeMatchDay = day;
        quests.friendship.pip = Math.min(5, (quests.friendship.pip ?? 0) + 1);
      }
      audio.playQuestComplete();
      hud.showToast(`☕ Cozy Match cleared! Won +${earned}g!`, 3000);
      refreshUI();
      persistState();
    },
    () => audio.playUiClick(),
  );
  merchantBoat.syncDay(day);
  starterChecklist.render(v3.checklist);
  if (!v3.introSeen) {
    const pierW = terrain.gridToWorld((layout.pierRect.x0 + layout.pierRect.x1) / 2, layout.pierRect.z1 - 1);
    const cotW = terrain.gridToWorld(layout.tentAnchor.gx + 1, layout.tentAnchor.gz + 1);
    controller.inputBlocked = true;
    introSystem.start(
      new THREE.Vector3(pierW.wx, 0, pierW.wz),
      new THREE.Vector3(cotW.wx, 1.0, cotW.wz),
      () => {
        v3.introSeen = true;
        controller.inputBlocked = false;
        starterChecklist.render(v3.checklist);
        if (v3.farmKeyUnlocked === false) {
          introSystem.setQuestHint("🔑 Find Pip in Town for the Key to Late Grandpa's Farm");
        }
        persistState();
      },
    );
  } else if (v3.farmKeyUnlocked === false) {
    introSystem.setQuestHint("🔑 Find Pip in Town for the Key to Late Grandpa's Farm");
  }

  const libraryModal = new LibraryModal(uiRoot, () => audio.playUiClick());
  const photoMode = new PhotoMode(uiRoot, renderer.domElement, {
    onToggle: (active) => {
      audio.playUiClick();
      touchControls.setModalHidden(active || isAnyModalOpen());
    },
    onBeforeSnap: () => {
      renderer.render(scene, camera);
    },
    onSnap: () => {
      if (sceneMode !== 'outdoor') return null;
      const proj = new THREE.Vector3();
      const candidates = [...wildlife.getPhotoSubjects()];
      if (communityProjects.lighthouseBuilt) {
        const lw = terrain.gridToWorld(communityProjects.lighthouseTile.gx, communityProjects.lighthouseTile.gz);
        candidates.push({ id: 'landmark_lighthouse', label: 'Cliffside Lighthouse', reward: 80, pos: new THREE.Vector3(lw.wx, 3, lw.wz) });
      }
      const wf = layout.waterfallRect;
      const ww = terrain.gridToWorld((wf.x0 + wf.x1) / 2, (wf.z0 + wf.z1) / 2);
      candidates.push({ id: 'landmark_waterfall', label: 'Island Waterfall', reward: 65, pos: new THREE.Vector3(ww.wx, 1.5, ww.wz) });

      let best: { id: string; label: string; reward: number; d: number } | null = null;
      for (const s of candidates) {
        const d = s.pos.distanceTo(controller.position);
        if (d > 28) continue;
        proj.copy(s.pos).project(camera);
        if (proj.z >= -1 && proj.z <= 1 && Math.abs(proj.x) <= 0.85 && Math.abs(proj.y) <= 0.85) {
          if (!best || d < best.d) best = { id: s.id, label: s.label, reward: s.reward, d };
        }
      }
      if (!best) return null;
      const isNew = !photoAlbum.has(best.id);
      if (isNew) {
        photoAlbum.add(best.id);
        discoveredJournal.add(`photo:${best.id}`);
        coins += best.reward;
      } else {
        coins += Math.round(best.reward * 0.4);
      }
      audio.playQuestComplete();
      refreshUI();
      persistState();
      return { subjectLabel: best.label, reward: best.reward, isNew };
    },
  });
  const communityBoardModal = new CommunityBoardModal(uiRoot, {
    onBuildLighthouse: () => {
      if (communityProjects.lighthouseBuilt) return;
      if (inventory.wood < LIGHTHOUSE_COST.wood || (inventory.ores.iron ?? 0) < LIGHTHOUSE_COST.iron || coins < LIGHTHOUSE_COST.coins) return;
      inventory.wood -= LIGHTHOUSE_COST.wood;
      inventory.ores.iron -= LIGHTHOUSE_COST.iron;
      coins -= LIGHTHOUSE_COST.coins;
      communityProjects.lighthouseBuilt = true;
      communityProjects.applyVisibility();
      audio.playUpgrade();
      communityBoardModal.render(communityProjects, inventory, coins);
      refreshUI();
      persistState();
      hud.showToast('🗼 Cliffside Lighthouse repaired! Rare nocturnal fish unlocked!', 4000);
    },
    onBuildWindmill: () => {
      if (communityProjects.windmillBuilt) return;
      if (inventory.wood < WINDMILL_COST.wood || (inventory.ores.copper ?? 0) < WINDMILL_COST.copper || coins < WINDMILL_COST.coins) return;
      inventory.wood -= WINDMILL_COST.wood;
      inventory.ores.copper -= WINDMILL_COST.copper;
      coins -= WINDMILL_COST.coins;
      communityProjects.windmillBuilt = true;
      communityProjects.applyVisibility();
      audio.playUpgrade();
      communityBoardModal.render(communityProjects, inventory, coins);
      refreshUI();
      persistState();
      hud.showToast('🌾 Farm Windmill built! Bring crops to mill Artisan Flour overnight.', 4000);
    },
    onDonateBundle: (bundleId) => {
      const bundle = COMMUNITY_BUNDLES.find((b) => b.id === bundleId);
      if (!bundle || communityProjects.completedBundles.has(bundleId) || !bundle.canDonate(inventory)) return;
      bundle.consume(inventory);
      communityProjects.completedBundles.add(bundleId);
      communityProjects.applyVisibility();
      controller.sprintMultiplier = communityProjects.hasSwiftBoots() ? 1.92 : 1.6;
      if (bundleId === 'winter') coins += 300;
      audio.playQuestComplete();
      communityBoardModal.render(communityProjects, inventory, coins);
      refreshUI();
      persistState();
      hud.showToast(`Bundle complete! Unlocked: ${bundle.rewardLabel}`, 4200);
    },
    onClose: () => audio.playUiClick(),
  });
  const petModal = new PetModal(uiRoot, {
    onRenamePuppy: (name) => {
      puppyName = name;
      persistState();
      petModal.close();
      hud.showToast(`Puppy renamed to ${puppyName}!`, 2000);
    },
    onFeedTreat: () => {
      if ((inventory.snacks.petTreat ?? 0) <= 0) return;
      inventory.snacks.petTreat -= 1;
      petHearts = Math.min(5, petHearts + 1);
      audio.playPetBark();
      particles.spawnHearts(pet.pet());
      persistState();
      petModal.open({ puppyName, catAdopted, catName, petHearts, treatCount: inventory.snacks.petTreat ?? 0, coins });
    },
    onAdoptCat: (name) => {
      if (catAdopted || coins < 120 || petHearts < 2) return;
      coins -= 120;
      catAdopted = true;
      catName = name;
      pet.setCatAdopted(true);
      audio.playQuestComplete();
      particles.spawnHearts(pet.pet());
      refreshUI();
      persistState();
      petModal.close();
      hud.showToast(`🐱 Adopted ${catName}! Welcome to the farm!`, 3200);
    },
    onClose: () => audio.playUiClick(),
  });

  const backpackModal = new BackpackModal(uiRoot, {
    onSelectSeed: (type) => {
      activeSeedType = type;
      activeTool = 'seeds';
      playerModel.setTool('seeds');
      audio.playUiClick();
      refreshUI();
    },
    onSelectDecor: (kind) => {
      activeDecorKind = kind;
      activeTool = 'decor';
      playerModel.setTool('decor');
      audio.playUiClick();
      refreshUI();
    },
    onSelectMachine: (kind) => {
      activeMachineKind = kind;
      activeTool = 'machine';
      playerModel.setTool('decor');
      audio.playUiClick();
      refreshUI();
    },
    onSelectIndoor: (id) => {
      interiorDecor.activeId = id;
      if (sceneMode === 'interior') interiorDecor.isDecorMode = true;
      audio.playUiClick();
      refreshUI();
    },
    onEatSnack: (id) => {
      if ((inventory.snacks[id] ?? 0) <= 0) return;
      inventory.snacks[id] -= 1;
      const def = SNACK_DEFS[id];
      restoreEnergy(def.energyRestore, def.name);
      backpackModal.render(inventory);
    },
    onEatDish: (id) => {
      if ((inventory.dishes[id] ?? 0) <= 0) return;
      inventory.dishes[id] -= 1;
      const def = DISH_DEFS[id];
      restoreEnergy(def.energyRestore, def.name);
      backpackModal.render(inventory);
    },
    onEatFruit: (id) => {
      const def = CURIOSITY_DEFS[id];
      if (!def.energyRestore || (inventory.curiosities[id] ?? 0) <= 0) return;
      inventory.curiosities[id] -= 1;
      restoreEnergy(def.energyRestore, def.name);
      backpackModal.render(inventory);
    },
    onEatArtisan: (id) => {
      const def = ARTISAN_DEFS[id];
      if (!def.energyRestore || (inventory.artisan[id] ?? 0) <= 0) return;
      inventory.artisan[id] -= 1;
      restoreEnergy(def.energyRestore, def.name);
      backpackModal.render(inventory);
    },
    onClose: () => backpackModal.close(),
  });

  const blacksmithModal = new BlacksmithModal(uiRoot, {
    onUpgrade: (recipe) => {
      if (toolTiers[recipe.tool] === recipe.targetTier) return;
      if (coins < recipe.coinCost || (inventory.ores[recipe.oreId] ?? 0) < recipe.oreQty) return;
      coins -= recipe.coinCost;
      inventory.ores[recipe.oreId] -= recipe.oreQty;
      toolTiers[recipe.tool] = recipe.targetTier as never;
      audio.playUpgrade();
      particles.spawnSparkles(playerModel.group.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xf7c948);
      blacksmithModal.render(coins, inventory, toolTiers, treasureDetectorOwned);
      refreshUI();
      persistState();
      hud.showToast(`Forged ${recipe.name}! ${recipe.benefit}`, 3400);
    },
    onBuyDetector: () => {
      if (treasureDetectorOwned || coins < 150) return;
      coins -= 150;
      treasureDetectorOwned = true;
      audio.playUpgrade();
      blacksmithModal.render(coins, inventory, toolTiers, treasureDetectorOwned);
      refreshUI();
      persistState();
      hud.showToast('📡 Treasure Detector unlocked! Listen for faster beeps in Beach & Woods.', 4000);
    },
    onClose: () => blacksmithModal.close(),
  });

  const cafeModal = new CafeModal(uiRoot, {
    onBuySnack: (id, eatNow) => {
      const def = SNACK_DEFS[id];
      if (coins < def.price) return;
      coins -= def.price;
      if (eatNow) {
        restoreEnergy(def.energyRestore, def.name);
        hud.showToast(`Enjoyed ${def.name}! +${def.energyRestore} Energy`, 2200);
      } else {
        inventory.snacks[id] = (inventory.snacks[id] ?? 0) + 1;
        audio.playCoin();
        hud.showToast(`Packed ${def.name} in your Backpack!`, 2000);
      }
      cafeModal.render(coins, energy);
      refreshUI();
      persistState();
    },
    onPlayMatch: () => {
      cafeModal.close();
      cafeGameModal.open();
    },
    onClose: () => cafeModal.close(),
  });

  const museumModal = new MuseumModal(uiRoot, {
    onDonate: (key, label) => {
      if (museumDonations.has(key)) return;
      const [kind, id] = key.split(':');
      if (kind === 'fish' && (inventory.fish[id as keyof typeof inventory.fish] ?? 0) > 0) {
        inventory.fish[id as keyof typeof inventory.fish] -= 1;
      } else if (kind === 'bug' && (inventory.bugs[id as BugId] ?? 0) > 0) {
        inventory.bugs[id as BugId] -= 1;
      } else if (kind === 'curiosity' && (inventory.curiosities[id as keyof typeof inventory.curiosities] ?? 0) > 0) {
        inventory.curiosities[id as keyof typeof inventory.curiosities] -= 1;
      } else if (kind === 'ore' && (inventory.ores[id as keyof typeof inventory.ores] ?? 0) > 0) {
        inventory.ores[id as keyof typeof inventory.ores] -= 1;
      } else if (kind === 'crop' && (inventory.crops[id as keyof typeof inventory.crops] ?? 0) > 0) {
        inventory.crops[id as keyof typeof inventory.crops] -= 1;
      } else {
        return;
      }
      museumDonations.add(key);
      museumScene.syncDonations(museumDonations);
      audio.playQuestComplete();
      particles.spawnSparkles(playerModel.group.position.clone().add(new THREE.Vector3(0, 1.3, 0)), 0xffe46b);
      if (!greenhouseUnlocked && museumDonations.size >= 10) {
        greenhouseUnlocked = true;
        props.setGreenhouseUnlocked(true);
        hud.showToast('🎉 10 Museum Donations! Farm Greenhouse UNLOCKED!', 4800);
      } else {
        hud.showToast(`Donated ${label}! (${museumDonations.size}/10)`, 2400);
      }
      museumModal.render(inventory, museumDonations, greenhouseUnlocked);
      refreshUI();
      persistState();
    },
    onClose: () => museumModal.close(),
  });

  const boatModal = new BoatModal(uiRoot, {
    onRepair: () => {
      if (boatRepaired) return;
      if ((inventory.wood ?? 0) < BOAT_WOOD_COST || (inventory.ores.iron ?? 0) < BOAT_IRON_COST || coins < BOAT_COIN_COST) return;
      inventory.wood -= BOAT_WOOD_COST;
      inventory.ores.iron -= BOAT_IRON_COST;
      coins -= BOAT_COIN_COST;
      boatRepaired = true;
      props.setBoatRepaired(true);
      audio.playUpgrade();
      particles.spawnSparkles(props.pierBoatWorld.clone().add(new THREE.Vector3(0, 1.0, 0)), 0x62f5eb);
      boatModal.render(coins, inventory, boatRepaired);
      refreshUI();
      persistState();
      hud.showToast('Boat repaired! Set sail for the Secret Reef Island!', 3200);
    },
    onSail: () => {
      boatModal.close();
      void sailToReef();
    },
    onClose: () => boatModal.close(),
  });

  const wardrobeModal = new WardrobeModal(
    uiRoot,
    characterPreview!,
    {
      onChange: (next) => {
        appearance = next;
        playerModel.applyAppearance(appearance);
        audio.playUiClick();
        persistState();
      },
      onPaintChange: (roof, wall) => {
        v3.cottagePaint = { roofColor: roof, wallColor: wall };
        props.setCottagePaint(roof, wall);
        audio.playUiClick();
        persistState();
      },
      onClose: () => wardrobeModal.close(),
    },
  );

  const mailboxModal = new MailboxModal(uiRoot, {
    onClaim: (id) => {
      const claimed = mailbox.claim(id);
      if (!claimed || !claimed.reward) return;
      if (claimed.reward.kind === 'coins') {
        coins += claimed.reward.qty;
      } else if (claimed.reward.kind === 'seeds' && claimed.reward.id) {
        const cid = claimed.reward.id as CropType;
        inventory.seeds[cid] = (inventory.seeds[cid] ?? 0) + claimed.reward.qty;
      } else if (claimed.reward.kind === 'snack' && claimed.reward.id) {
        const sid = claimed.reward.id as 'bread' | 'coffee' | 'berryTart';
        inventory.snacks[sid] = (inventory.snacks[sid] ?? 0) + claimed.reward.qty;
      }
      audio.playCoin();
      props.setMailboxUnread(mailbox.hasUnread());
      mailboxModal.render(mailbox.letters);
      refreshUI();
      persistState();
      hud.showToast(`Claimed ${claimed.reward.label}!`, 2200);
    },
    onClose: () => {
      mailbox.markAllRead();
      props.setMailboxUnread(mailbox.hasUnread());
      persistState();
      mailboxModal.close();
    },
  });

  const festivalModal = new FestivalModal(uiRoot, {
    onStartSummerContest: () => {
      festival.startFishingContest();
      festivalModal.close();
      audio.playUiClick();
      hud.showToast('60s Fishing Contest started! Catch 3 fish!', 3200);
      refreshUI();
    },
    onSubmitAutumnEntry: () => {
      const key = festival.getFestivalKey('autumn');
      if (completedFestivals.has(key)) return;
      const hasDish = getTotalCount(inventory.dishes) > 0;
      const hasCrop = getTotalCount(inventory.crops) > 0;
      if (!hasDish && !hasCrop) return;
      if (hasDish) {
        const id = DISH_ORDER.find((d) => (inventory.dishes[d] ?? 0) > 0)!;
        inventory.dishes[id] -= 1;
      } else {
        const id = CROP_ORDER.find((c) => (inventory.crops[c] ?? 0) > 0)!;
        inventory.crops[id] -= 1;
      }
      completedFestivals.add(key);
      unlockedHats.add('pumpkinBeret');
      coins += 250;
      audio.playQuestComplete();
      particles.spawnSparkles(playerModel.group.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 0xf28c38);
      festivalModal.render('autumn', true, 0, false, false);
      refreshUI();
      persistState();
      hud.showToast('🎃 Blue Ribbon! +250g & Pumpkin Beret unlocked!', 4200);
    },
    onOpenWinterGift: () => {
      const key = festival.getFestivalKey('winter');
      if (completedFestivals.has(key)) return;
      completedFestivals.add(key);
      unlockedHats.add('cozyBeanie');
      const rare = Math.random() < 0.5 ? 'fireplace' : 'bookshelf';
      inventory.indoor[rare] = (inventory.indoor[rare] ?? 0) + 1;
      audio.playQuestComplete();
      particles.spawnSparkles(playerModel.group.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 0xffe46b);
      festivalModal.render('winter', true, 0, false, false);
      refreshUI();
      persistState();
      hud.showToast(`🎁 Secret Gift! +1 ${INDOOR_DEFS[rare].name} & Cozy Beanie unlocked!`, 4200);
    },
    onClose: () => festivalModal.close(),
  });

  const cookingModal = new CookingModal(uiRoot, {
    onCook: (dishId) => {
      const recipe = RECIPES.find((r) => r.dishId === dishId);
      if (!recipe || !cookRecipe(recipe, inventory)) return;
      audio.playCook();
      const def = DISH_DEFS[dishId];
      discoverItem(`dish:${dishId}`, def.name);
      particles.spawnSparkles(props.getCampfireWorldPos().add(new THREE.Vector3(0, 1.0, 0)), 0xffcf70);
      cookingModal.render(inventory);
      refreshUI();
      persistState();
      hud.showToast(`Cooked ${def.icon} ${def.name}!`, 2400);
    },
    onClose: () => cookingModal.close(),
  });

  const noteModal = new NoteModal(uiRoot, () => audio.playUiClick());
  const journalModal = new JournalModal(uiRoot, () => audio.playUiClick());
  const fastTravelModal = new FastTravelModal(uiRoot, {
    onWarp: (id) => {
      void warpToSignpost(id);
    },
    onClose: () => audio.playUiClick(),
  });

  function selectTool(tool: ToolId): void {
    if (!isToolAllowedInZone(tool, zoneSystem.currentZone.id)) {
      hud.showToast(`${getToolLockLabel(tool)}!`, 1700);
      return;
    }
    if (tool !== 'rod') fishing.cancel();
    if (tool === 'seeds' && activeTool === 'seeds') cycleSeedType();
    else if (tool === 'decor' && activeTool === 'decor') cycleDecorKind();
    else if (tool === 'machine' && activeTool === 'machine') cycleMachineKind();
    else activeTool = tool;
    playerModel.setTool(activeTool === 'machine' ? 'decor' : activeTool === 'pickaxe' ? 'hoe' : activeTool);
    refreshUI();
  }

  function syncZone(forceBanner = false): void {
    const g = sceneMode === 'outdoor'
      ? terrain.worldToGrid(controller.position.x, controller.position.z)
      : { gx: 0, gz: 0 };
    const res = zoneSystem.update(sceneMode, g.gx, g.gz, mining.currentFloor, performance.now(), forceBanner);
    if (!res.changed) return;

    // Auto-stow any tool not allowed in the new zone -> empty Hand (Interact)
    if (!isToolAllowedInZone(activeTool, res.zone.id)) {
      activeTool = 'hand';
      fishing.cancel();
      playerModel.setTool('hand');
    }
    if (res.showBanner) {
      zoneBanner.show(res.zone);
      audio.playZoneChime();
    }
    refreshUI();
  }

  const hotbar = new Hotbar(uiRoot, {
    onSelectTool: (tool) => selectTool(tool),
    onCycleSeedType: () => {
      if (!isToolAllowedInZone('seeds', zoneSystem.currentZone.id)) return;
      cycleSeedType();
      activeTool = 'seeds';
      playerModel.setTool('seeds');
      refreshUI();
    },
    onCycleDecorKind: () => {
      if (!isToolAllowedInZone('decor', zoneSystem.currentZone.id)) return;
      cycleDecorKind();
      activeTool = 'decor';
      playerModel.setTool('decor');
      refreshUI();
    },
    onCycleMachineKind: () => {
      if (!isToolAllowedInZone('machine', zoneSystem.currentZone.id)) return;
      cycleMachineKind();
      activeTool = 'machine';
      playerModel.setTool('decor');
      refreshUI();
    },
  });
  const hotbarEl = document.getElementById('hotbar')!;

  const interiorDecorBar = new InteriorDecorBar(uiRoot, {
    onSelectFurniture: (id) => {
      interiorDecor.activeId = id;
      refreshUI();
    },
    onPlace: () => {
      if (sceneMode !== 'interior' || !interiorDecor.isDecorMode) return;
      const target = controller.getTargetTile();
      placeIndoorAt(target.gx, target.gz);
    },
    onRotate: () => {
      interiorDecor.rotatePreview();
    },
    onPickup: () => {
      const target = controller.getTargetTile();
      pickupIndoorAt(target.gx, target.gz);
    },
    onDone: () => {
      interiorDecor.isDecorMode = false;
      refreshUI();
    },
  });

  const dialogueModal = new DialogueModal(uiRoot, {
    onGiveItems: (npcId) => {
      const result = quests.completeQuest(npcId, inventory);
      if (!result) return;
      coins += result.rewardCoins;
      audio.playQuestComplete();
      const npcPos = npcs.getNpcWorldPos(npcId);
      if (npcPos) {
        particles.spawnHearts(npcPos.add(new THREE.Vector3(0, 1.4, 0)));
        particles.spawnFloatingText(npcPos.clone().add(new THREE.Vector3(0, 0.45, 0)), `+${result.rewardCoins}g`, '#a86716');
      }
      openDialogue(npcId, true);
      // Trigger 3-heart & 5-heart friendship gift events once each!
      const h3Key = `${npcId}:3`;
      const h5Key = `${npcId}:5`;
      if (result.hearts >= 3 && !heartEventsClaimed.has(h3Key)) {
        heartEventsClaimed.add(h3Key);
        coins += 100;
        hud.showToast(`♥ 3-Heart Event with ${npcId}! ${HEART_EVENT_REWARDS[npcId].heart3}`, 4200);
      } else if (result.hearts >= 5 && !heartEventsClaimed.has(h5Key)) {
        heartEventsClaimed.add(h5Key);
        if (npcId === 'luna') unlockedHats.add('explorerHat');
        else if (npcId === 'hana') unlockedHats.add('flowerCrown');
        else inventory.indoor.rug = (inventory.indoor.rug ?? 0) + 1;
        hud.showToast(`♥ 5-Heart Event with ${npcId}! ${HEART_EVENT_REWARDS[npcId].heart5}`, 4400);
      } else {
        hud.showToast(`Quest complete! +${result.rewardCoins} Coins & +1 Heart`, 3000);
      }
      refreshUI();
      persistState();
    },
    onOpenShop: () => openShop('seeds'),
    onClose: () => {
      dialogueModal.close();
      npcs.stopTalking();
    },
  });

  const shopModal = new ShopModal(uiRoot, {
    onBuySeed: (cropType) => {
      const def = CROP_DEFS[cropType];
      if (coins < def.seedPrice) {
        hud.showToast(`Need ${def.seedPrice}g for ${def.name} Seeds!`);
        return;
      }
      coins -= def.seedPrice;
      inventory.seeds[cropType] = (inventory.seeds[cropType] ?? 0) + 1;
      activeSeedType = cropType;
      audio.playCoin();
      shopModal.render(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt);
      refreshUI();
      persistState();
      hud.showToast(`Bought 1 ${def.name} Seed`, 1600);
    },
    onBuyDecor: (decorKind) => {
      const def = DECOR_DEFS[decorKind];
      if (coins < def.price) {
        hud.showToast(`Need ${def.price}g for ${def.name}!`);
        return;
      }
      coins -= def.price;
      inventory.decors[decorKind] = (inventory.decors[decorKind] ?? 0) + 1;
      activeDecorKind = decorKind;
      audio.playCoin();
      shopModal.render(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt);
      refreshUI();
      persistState();
      hud.showToast(`Bought 1 ${def.name}`, 1600);
    },
    onBuyIndoor: (id) => {
      const def = INDOOR_DEFS[id];
      if (coins < def.price) {
        hud.showToast(`Need ${def.price}g for ${def.name}!`);
        return;
      }
      coins -= def.price;
      inventory.indoor[id] = (inventory.indoor[id] ?? 0) + 1;
      interiorDecor.activeId = id;
      audio.playCoin();
      shopModal.render(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt);
      refreshUI();
      persistState();
      hud.showToast(`Bought 1 ${def.name}`, 1600);
    },
    onBuyMachine: (kind) => {
      const def = MACHINE_DEFS[kind];
      const oreNeed = def.oreId && def.oreQty ? def.oreQty : 0;
      if (coins < def.price) {
        hud.showToast(`Need ${def.price}g for ${def.name}!`);
        return;
      }
      if (def.oreId && (inventory.ores[def.oreId] ?? 0) < oreNeed) {
        hud.showToast(`Need ${oreNeed} ${ORE_DEFS[def.oreId].name}!`);
        return;
      }
      coins -= def.price;
      if (def.oreId && oreNeed > 0) inventory.ores[def.oreId] -= oreNeed;
      inventory.machines[kind] = (inventory.machines[kind] ?? 0) + 1;
      activeMachineKind = kind;
      audio.playCoin();
      shopModal.render(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt);
      refreshUI();
      persistState();
      hud.showToast(`Crafted 1 ${def.name}! Equip [8] on Farm Plot.`, 2400);
    },
    onSellCrop: (cropType, qty) => {
      const have = inventory.crops[cropType] ?? 0;
      const actual = Math.min(have, qty);
      if (actual <= 0) return;
      const earned = actual * CROP_DEFS[cropType].sellPrice;
      inventory.crops[cropType] = have - actual;
      coins += earned;
      audio.playCoin();
      shopModal.render(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt);
      refreshUI();
      persistState();
      hud.showToast(`Sold ${actual} ${CROP_DEFS[cropType].name}${actual === 1 ? '' : 's'} (+${earned}g)`, 1800);
    },
    onSellFish: (fishType, qty) => {
      const have = inventory.fish[fishType] ?? 0;
      const actual = Math.min(have, qty);
      if (actual <= 0) return;
      const earned = actual * FISH_DEFS[fishType].sellPrice;
      inventory.fish[fishType] = have - actual;
      coins += earned;
      audio.playCoin();
      shopModal.render(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt);
      refreshUI();
      persistState();
      hud.showToast(`Sold ${actual} ${FISH_DEFS[fishType].name} (+${earned}g)`, 1800);
    },
    onSellCuriosity: (id, qty) => {
      const have = inventory.curiosities[id] ?? 0;
      const actual = Math.min(have, qty);
      if (actual <= 0) return;
      const earned = actual * CURIOSITY_DEFS[id].sellPrice;
      inventory.curiosities[id] = have - actual;
      coins += earned;
      audio.playCoin();
      shopModal.render(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt);
      refreshUI();
      persistState();
      hud.showToast(`Sold ${actual} ${CURIOSITY_DEFS[id].name} (+${earned}g)`, 1800);
    },
    onSellDish: (id, qty) => {
      const have = inventory.dishes[id] ?? 0;
      const actual = Math.min(have, qty);
      if (actual <= 0) return;
      const earned = actual * DISH_DEFS[id].sellPrice;
      inventory.dishes[id] = have - actual;
      coins += earned;
      audio.playCoin();
      shopModal.render(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt);
      refreshUI();
      persistState();
      hud.showToast(`Sold ${actual} ${DISH_DEFS[id].name} (+${earned}g)`, 1800);
    },
    onSellOre: (id, qty) => {
      const have = inventory.ores[id] ?? 0;
      const actual = Math.min(have, qty);
      if (actual <= 0) return;
      const earned = actual * ORE_DEFS[id].sellPrice;
      inventory.ores[id] = have - actual;
      coins += earned;
      audio.playCoin();
      shopModal.render(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt);
      refreshUI();
      persistState();
      hud.showToast(`Sold ${actual} ${ORE_DEFS[id].name} (+${earned}g)`, 1800);
    },
    onSellArtisan: (id, qty) => {
      const have = inventory.artisan[id] ?? 0;
      const actual = Math.min(have, qty);
      if (actual <= 0) return;
      const earned = actual * ARTISAN_DEFS[id].sellPrice;
      inventory.artisan[id] = have - actual;
      coins += earned;
      audio.playCoin();
      shopModal.render(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt);
      refreshUI();
      persistState();
      hud.showToast(`Sold ${actual} ${ARTISAN_DEFS[id].name} (+${earned}g)`, 1800);
    },
    onSellBug: (id, qty) => {
      const have = inventory.bugs[id] ?? 0;
      const actual = Math.min(have, qty);
      if (actual <= 0) return;
      const earned = actual * BUG_DEFS[id].sellPrice;
      inventory.bugs[id] = have - actual;
      coins += earned;
      audio.playCoin();
      shopModal.render(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt);
      refreshUI();
      persistState();
      hud.showToast(`Sold ${actual} ${BUG_DEFS[id].name} (+${earned}g)`, 1800);
    },
    onBuyWood: () => {
      if (coins < 25) return;
      coins -= 25;
      inventory.wood = (inventory.wood ?? 0) + 5;
      audio.playCoin();
      shopModal.render(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt);
      refreshUI();
      persistState();
      hud.showToast('Bought 5 Timber Wood!', 1800);
    },
    onUpgradeCottage: () => performCottageUpgrade(),
    onBuyCoop: () => performBuyCoop(),
    onBuyBarn: () => performBuyBarn(),
    onBuyAnimal: (kind, cost) => {
      if (coins < cost) return;
      coins -= cost;
      if (kind === 'duck') { ducksOwned++; chickenCoop.addExtraSpecies(ducksOwned, bunniesOwned); }
      else if (kind === 'bunny') { bunniesOwned++; chickenCoop.addExtraSpecies(ducksOwned, bunniesOwned); }
      else if (kind === 'goat') { goatsOwned++; cozyBarn.addExtraLivestock(goatsOwned, pigsOwned); }
      else { pigsOwned++; cozyBarn.addExtraLivestock(goatsOwned, pigsOwned); }
      audio.playCoin();
      shopModal.render(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt);
      refreshUI();
      persistState();
      hud.showToast(`Welcome your new ${kind} to the farm!`, 2600);
    },
    onBuyKalimba: () => {
      if (v3.kalimbaOwned || coins < 100) return;
      coins -= 100;
      v3.kalimbaOwned = true;
      audio.playUpgrade();
      hud.showToast('🎶 Pocket Kalimba unlocked! Press [K] anytime to play.', 3200);
      shopModal.render(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt);
      refreshUI();
      persistState();
    },
    onUpgradeCottageTier: (tier) => {
      if (tier === 2 && v3.cottageTier < 2) {
        if (coins < 600 || inventory.wood < 20) return;
        coins -= 600;
        inventory.wood -= 20;
        v3.cottageTier = 2;
        props.setCottageTier(2);
        interiorRoom.setTier(2);
        unlockAchievement('cottage_t2');
        hud.showToast('🏡 Cottage expanded to Tier 2! Kitchen Nook & Exterior Paint unlocked.', 3800);
      } else if (tier === 3 && v3.cottageTier === 2) {
        if (coins < 1500 || inventory.wood < 35 || (inventory.ores.iron ?? 0) < 10) return;
        coins -= 1500;
        inventory.wood -= 35;
        inventory.ores.iron -= 10;
        v3.cottageTier = 3;
        props.setCottageTier(3);
        interiorRoom.setTier(3);
        unlockAchievement('cottage_t3');
        hud.showToast('🏰 Grand Island Villa built! Enjoy your raised loft & flower porch.', 4000);
      }
      audio.playUpgrade();
      shopModal.render(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt);
      refreshUI();
      persistState();
    },
    onClose: () => shopModal.close(),
  });
  shopModal.onRefreshNeeded = () => shopModal.render(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt);

  const sleepModal = new SleepModal(uiRoot, {
    onConfirmSleep: async () => {
      const nextDay = day + 1;
      await sleepModal.playNightTransition(nextDay, () => {
        const grown = farming.advanceWateredCrops(season, greenhouseUnlocked);
        terrain.dryAllWateredTiles();
        const { totalItems, totalCoins } = computeShippingPayout(inventory.shippingBin);
        const backpackBonus = communityProjects.hasBackpackBonus() ? Math.round(totalCoins * 0.25) : 0;
        const payoutCoins = totalCoins + backpackBonus;
        coins += payoutCoins;
        inventory.shippingBin = {
          crops: createEmptyCropCounts(),
          fish: createEmptyFishCounts(),
          curiosities: createEmptyCuriosityCounts(),
          dishes: createEmptyDishCounts(),
          ores: createEmptyOreCounts(),
          artisan: createEmptyArtisanCounts(),
          bugs: createEmptyBugCounts(),
        };
        energy = MAX_ENERGY + (marshmallowBuff ? 25 : 0);
        marshmallowBuff = false;
        spawnDailyTreasures();
        if (coopBuilt) {
          chickenCoop.spawnMorningEggs();
          if (ducksOwned > 0 && Math.random() < 0.75) {
            inventory.artisan.duckEgg = (inventory.artisan.duckEgg ?? 0) + ducksOwned;
            if (Math.random() < 0.35) inventory.artisan.duckFeather = (inventory.artisan.duckFeather ?? 0) + 1;
          }
          if (bunniesOwned > 0 && Math.random() < 0.65) {
            inventory.artisan.angoraWool = (inventory.artisan.angoraWool ?? 0) + bunniesOwned;
          }
        }
        if (barnBuilt) cozyBarn.resetDailyCollection();
        let hybridNote = '';
        if (Math.random() < 0.28) {
          const kinds: HybridFlowerKind[] = ['blueRose', 'goldTulip', 'sunsetLily'];
          const picked = kinds[Math.floor(Math.random() * kinds.length)];
          inventory.curiosities[picked] = (inventory.curiosities[picked] ?? 0) + 1;
          discoverItem(`curiosity:${picked}`, CURIOSITY_DEFS[picked].name);
          hybridFlowers.push({ gx: layout.tentAnchor.gx + 2, gz: layout.tentAnchor.gz + 4, kind: picked });
          hybridNote = `Rare ${CURIOSITY_DEFS[picked].name} bloomed!`;
        }
        reefScene.resetDailySpawns();
        skyIsletScene.resetDaily();
        const windmillFinished = communityProjects.advanceMorning();
        const autoRes = automation.advanceMorning(terrain, props, particles);
        day = nextDay;
        const nextSeason = getSeasonForDay(day);
        const seasonChanged = nextSeason !== season;
        season = nextSeason;
        weather = tomorrowWeather;
        tomorrowWeather = weatherSystem.rollMorningWeather();
        forage.advanceMorning(day);
        applyEnvironment();

        let autoWatered = 0;
        if (weather === 'rainy') {
          autoWatered = terrain.waterAllTilledTiles();
        }

        quests.ensureQuestsForDay(day);
        dayCycle.setProgress(0);
        persistState();
        refreshUI();

        const parts = [`${seasonSystem.getPalette().label} • Day ${day}`];
        if (seasonChanged) parts.push(`Welcome to ${seasonSystem.getPalette().label}!`);
        if (totalItems > 0) parts.push(`Earned +${payoutCoins}g`);
        if (windmillFinished) parts.push('Artisan Flour ready at Windmill!');
        if (hybridNote) parts.push(hybridNote);
        if (merchantBoat.syncDay(day)) parts.push("⚓ Captain Koko's Merchant Boat docked at Golden Coast!");
        monsters.syncDailyChests(false);
        checkStarterStep('slept');
        if (grown > 0) parts.push(`${grown} crop${grown === 1 ? '' : 's'} grew`);
        if (autoRes.wateredCount > 0) parts.push(`Sprinklers watered ${autoRes.wateredCount}`);
        if (autoRes.readyCount > 0) parts.push(`${autoRes.readyCount} artisan item${autoRes.readyCount === 1 ? '' : 's'} ready`);
        if (weather === 'rainy') {
          parts.push(
            season === 'winter'
              ? 'Snowy morning! Crops watered.'
              : autoWatered > 0
                ? 'Rainy day! Your crops are watered.'
                : 'Rainy day!',
          );
        }
        hud.showToast(parts.join(' • '), 4200);
      });
    },
    onUpgradeCottage: () => performCottageUpgrade(),
    onCancel: () => sleepModal.close(),
  });

  function tryInteractWithMachine(gx: number, gz: number): boolean {
    const m = automation.getMachine(gx, gz);
    if (!m) return false;
    if (m.state === 'ready') {
      const res = automation.collectProduct(gx, gz);
      if (res) {
        inventory.artisan[res.product] = (inventory.artisan[res.product] ?? 0) + 1;
        const def = ARTISAN_DEFS[res.product];
        discoverItem(`artisan:${res.product}`, def.name);
        audio.playHarvest();
        particles.spawnSparkles(res.worldPos, 0xffe46b);
        particles.spawnFloatingText(res.worldPos, `+1 ${def.name}!`, '#a6621c');
        refreshUI();
        persistState();
        return true;
      }
    }
    if (m.state === 'working') {
      hud.showToast(`${MACHINE_DEFS[m.kind].name}: ready in ${m.daysRemaining} day(s)!`, 1800);
      return true;
    }
    if (m.kind === 'mayoMaker') {
      if ((inventory.curiosities.egg ?? 0) <= 0) {
        hud.showToast('Need 1 Fresh Egg for the Mayo Maker!', 2000);
        return true;
      }
      inventory.curiosities.egg -= 1;
      automation.startProcessing(gx, gz, 'artisanMayo', 1);
      audio.playMachineInsert();
      hud.showToast('Egg added! Artisan Mayo ready tomorrow.', 2000);
      refreshUI();
      persistState();
      return true;
    }
    if (m.kind === 'cheesePress') {
      if ((inventory.artisan.goatMilk ?? 0) > 0) {
        inventory.artisan.goatMilk -= 1;
        automation.startProcessing(gx, gz, 'goatCheese', 1);
        audio.playMachineInsert();
        hud.showToast('Goat Milk added! Goat Cheese (165g) ready tomorrow.', 2200);
        refreshUI();
        persistState();
        return true;
      }
      if ((inventory.artisan.milk ?? 0) <= 0) {
        hud.showToast('Need 1 Fresh Milk or Goat Milk for the Cheese Press!', 2000);
        return true;
      }
      inventory.artisan.milk -= 1;
      automation.startProcessing(gx, gz, 'cozyCheese', 1);
      audio.playMachineInsert();
      hud.showToast('Milk added! Cozy Cheese ready tomorrow.', 2000);
      refreshUI();
      persistState();
      return true;
    }
    if (m.kind === 'preservesJar') {
      let out: ArtisanProductId | null = null;
      if ((inventory.crops.pumpkin ?? 0) > 0) {
        inventory.crops.pumpkin -= 1;
        out = 'pumpkinPreserves';
      } else if ((inventory.crops.strawberry ?? 0) > 0) {
        inventory.crops.strawberry -= 1;
        out = 'berryPreserves';
      } else if ((inventory.crops.turnip ?? 0) > 0) {
        inventory.crops.turnip -= 1;
        out = 'turnipPickles';
      } else if ((inventory.curiosities.apple ?? 0) > 0) {
        inventory.curiosities.apple -= 1;
        out = 'fruitPreserves';
      } else if ((inventory.curiosities.orange ?? 0) > 0) {
        inventory.curiosities.orange -= 1;
        out = 'fruitPreserves';
      }
      if (!out) {
        hud.showToast('Need 1 Crop or Fruit for the Preserves Jar!', 2000);
        return true;
      }
      automation.startProcessing(gx, gz, out, 1);
      audio.playMachineInsert();
      hud.showToast(`Started ${ARTISAN_DEFS[out].name}! Ready tomorrow.`, 2200);
      refreshUI();
      persistState();
      return true;
    }
    return false;
  }

  controller.onInteractKey = () => interact(true);

  function interact(useInteractKey: boolean): boolean {
    if (isAnyModalOpen()) return true;
    if (useInteractKey && controller.isSitting) {
      controller.standUp();
      return true;
    }
    if (sceneMode === 'interior') {
      const t = controller.getTargetTile();
      if (interiorRoom.isExitTile(t.gx, t.gz) || interiorRoom.isNearExit(controller.position.x, controller.position.z)) {
        void exitCottage();
        return true;
      }
      if (interiorRoom.isBedTile(t.gx, t.gz) || interiorRoom.isNearBed(controller.position.x, controller.position.z)) {
        const shipping = computeShippingPayout(inventory.shippingBin);
        sleepModal.open(day, shipping.totalItems, shipping.totalCoins, false, false);
        return true;
      }
      if (interiorRoom.isMirrorTile(t.gx, t.gz) || interiorRoom.isNearMirror(controller.position.x, controller.position.z)) {
        controller.clearKeys();
        audio.playUiClick();
        wardrobeModal.open(appearance, unlockedHats, v3.cottageTier, v3.cottagePaint);
        return true;
      }
      return false;
    }

    if (sceneMode === 'cave') {
      if (caveScene.isNearExitLadder(controller.position.x, controller.position.z)) {
        void exitCave();
        return true;
      }
      if (mining.isNearDownLadder(controller.position.x, controller.position.z)) {
        void enterCave(mining.currentFloor + 1);
        return true;
      }
      return false;
    }

    if (sceneMode === 'museum') {
      if (museumScene.isNearExit(controller.position.x, controller.position.z)) {
        void exitMuseum();
        return true;
      }
      if (museumScene.isNearCurator(controller.position.x, controller.position.z)) {
        controller.clearKeys();
        audio.playDialogueBlip();
        museumModal.open(inventory, museumDonations, greenhouseUnlocked);
        return true;
      }
      return false;
    }

    if (sceneMode === 'reef') {
      if (reefScene.isNearReturnBoat(controller.position.x, controller.position.z)) {
        void returnFromReef();
        return true;
      }
      const pearlPos = reefScene.collectNearestPearl(controller.position);
      if (pearlPos) {
        inventory.curiosities.pearlShell = (inventory.curiosities.pearlShell ?? 0) + 1;
        discoverItem('curiosity:pearlShell', CURIOSITY_DEFS.pearlShell.name);
        audio.playHarvest();
        particles.spawnSparkles(pearlPos, 0xd99cff);
        particles.spawnFloatingText(pearlPos.add(new THREE.Vector3(0, 0.35, 0)), '+1 Pearl Shell!', '#8f47c4');
        refreshUI();
        persistState();
        return true;
      }
      const palmPos = reefScene.shakeNearestPalm(controller.position);
      if (palmPos) {
        inventory.curiosities.coconut = (inventory.curiosities.coconut ?? 0) + 1;
        inventory.wood = (inventory.wood ?? 0) + 2;
        discoverItem('curiosity:coconut', CURIOSITY_DEFS.coconut.name);
        audio.playTreeShake();
        particles.spawnFloatingText(palmPos, '+1 Coconut & +2 Wood!', '#6b4528');
        refreshUI();
        persistState();
        return true;
      }
      if (reefScene.isNearShrine(controller.position.x, controller.position.z)) {
        if (shrineBlessedDay === day) {
          hud.showToast('Ancient Shrine already blessed you today — return tomorrow!', 2400);
          return true;
        }
        shrineBlessedDay = day;
        coins += 75;
        audio.playShrineBlessing();
        particles.spawnSparkles(controller.position.clone().add(new THREE.Vector3(0, 1.3, 0)), 0x62f5eb);
        hud.showToast('✨ Ancient Shrine Blessing: +75g & Good Luck!', 3600);
        refreshUI();
        persistState();
        return true;
      }
      return false;
    }

    const target = controller.getTargetTile();

    // 0. Cottage Mailbox, Town Museum, Festival Booth & Tokens, Pier Boat & Cave
    if (props.isNearMailbox(controller.position)) {
      controller.clearKeys();
      audio.playUiClick();
      mailboxModal.open(mailbox.letters);
      return true;
    }
    const fTok = useInteractKey && festival.collectNearestToken(controller.position);
    if (fTok) {
      audio.playHarvest();
      particles.spawnSparkles(fTok.worldPos, 0xff8fb8);
      if (fTok.done) {
        completedFestivals.add(festival.getFestivalKey('spring'));
        unlockedHats.add('flowerCrown');
        coins += 150;
        audio.playQuestComplete();
        hud.showToast('🌸 All 5 Flower Tokens found! +150g & Flower Crown unlocked!', 4200);
      } else {
        hud.showToast(`🌸 Flower Token ${fTok.count} / 5 found!`, 1800);
      }
      refreshUI();
      persistState();
      return true;
    }
    if (festival.isNearFestivalBooth(controller.position) && festival.activeSeason) {
      controller.clearKeys();
      audio.playUiClick();
      const s = festival.activeSeason;
      const hasEntry = getTotalCount(inventory.dishes) > 0 || getTotalCount(inventory.crops) > 0;
      festivalModal.open(s, completedFestivals.has(festival.getFestivalKey(s)), festival.tokensCollected, hasEntry, festival.contestActive);
      return true;
    }
    if (props.isNearMuseumEntrance(controller.position)) {
      void enterMuseum();
      return true;
    }
    if (props.isNearPierBoat(controller.position)) {
      controller.clearKeys();
      audio.playUiClick();
      boatModal.open(coins, inventory, boatRepaired);
      return true;
    }
    if (props.isNearCaveEntrance(controller.position)) {
      void enterCave(1);
      return true;
    }

    // 0b. Bram's Blacksmith Forge & Nora's Cozy Café
    if (props.isNearBlacksmith(controller.position)) {
      controller.clearKeys();
      audio.playUiClick();
      blacksmithModal.open(coins, inventory, toolTiers, treasureDetectorOwned);
      return true;
    }
    if (sceneMode === 'library' || sceneMode === 'school' || sceneMode === 'bakery') {
      if (townInteriorScene.isNearExit(controller.position.x, controller.position.z)) {
        void exitTownInterior();
        return true;
      }
      if (townInteriorScene.isNearFeature(controller.position.x, controller.position.z)) {
        controller.clearKeys();
        audio.playUiClick();
        if (sceneMode === 'library') libraryModal.open('history');
        else if (sceneMode === 'bakery') cafeModal.open(coins, energy);
        else noteModal.open('🏫', 'Sunlit Village School', 'Seasonal studies: Frostberries grow even in winter snow! Visit the Town Hall Board to unlock island landmarks.', 'Ms. Hana’s Chalkboard');
        return true;
      }
      return false;
    }

    if (sceneMode === 'skyIslet') {
      if (skyIsletScene.isNearBalloon(controller.position.x, controller.position.z)) {
        void exitSkyIslet();
        return true;
      }
      const sfPos = skyIsletScene.collectStarflower(controller.position);
      if (sfPos) {
        coins += 60;
        audio.playHarvest();
        particles.spawnSparkles(sfPos, 0xffe46b);
        particles.spawnFloatingText(sfPos, '+60g Starflower!', '#d49a1e');
        refreshUI();
        persistState();
        return true;
      }
      return false;
    }

    if (communityProjects.isNearBalloon(controller.position)) {
      void enterSkyIslet();
      return true;
    }
    if (communityProjects.isNearWindmill(controller.position)) {
      if (communityProjects.windmillReady) {
        communityProjects.windmillReady = false;
        communityProjects.windmillCrop = null;
        inventory.artisan.artisanFlour = (inventory.artisan.artisanFlour ?? 0) + 1;
        audio.playHarvest();
        hud.showToast('Collected +1 Artisan Flour (145g)!', 2400);
        refreshUI();
        persistState();
      } else if (!communityProjects.windmillCrop) {
        const cropId = CROP_ORDER.find((c) => (inventory.crops[c] ?? 0) > 0);
        if (!cropId) {
          hud.showToast('Bring 1 harvested crop to mill Artisan Flour!', 2200);
        } else {
          inventory.crops[cropId] -= 1;
          communityProjects.windmillCrop = cropId;
          audio.playMachineInsert();
          hud.showToast(`Milling ${CROP_DEFS[cropId].name} overnight into Artisan Flour!`, 2400);
          refreshUI();
          persistState();
        }
      } else {
        hud.showToast('Windmill is milling... ready tomorrow morning!', 2000);
      }
      return true;
    }

    if (props.isNearLibrary(controller.position)) {
      void enterTownInterior('library');
      return true;
    }
    if (props.isNearSchool(controller.position)) {
      void enterTownInterior('school');
      return true;
    }
    if (props.isNearCafe(controller.position)) {
      void enterTownInterior('bakery');
      return true;
    }

    if (props.isTentTile(target.gx, target.gz)) {
      if (cottageUpgraded) {
        void enterCottage();
      } else {
        controller.clearKeys();
        const shipping = computeShippingPayout(inventory.shippingBin);
        sleepModal.open(day, shipping.totalItems, shipping.totalCoins, true, coins >= COTTAGE_UPGRADE_COST);
      }
      return true;
    }

    if (props.isShopTile(target.gx, target.gz)) {
      openShop('seeds');
      return true;
    }

    // 0b5. Placed Artisan Machines ([E] to insert or collect!)
    if (tryInteractWithMachine(target.gx, target.gz)) {
      return true;
    }

    if (useInteractKey) {
      // 0b6. Cozy Barn livestock (Cows -> Milk, Sheep -> Wool)
      if (barnBuilt) {
        const lv = cozyBarn.interactNearest(controller.position);
        if (lv) {
          if (lv.kind === 'cow') audio.playCowMoo();
          else audio.playSheepBaa();
          particles.spawnHearts(lv.worldPos);
          if (lv.collectedNew) {
            inventory.artisan[lv.product] = (inventory.artisan[lv.product] ?? 0) + 1;
            const def = ARTISAN_DEFS[lv.product];
            discoverItem(`artisan:${lv.product}`, def.name);
            particles.spawnFloatingText(lv.worldPos.clone().add(new THREE.Vector3(0, 0.35, 0)), `+1 ${def.name}!`, '#3e8f35');
            refreshUI();
            persistState();
          } else {
            hud.showToast(`Your ${lv.kind} is happy! (Already collected today)`, 1800);
          }
          return true;
        }
      }

      // 0c. Chicken Coop eggs & petting
      if (coopBuilt) {
        const eggPos = chickenCoop.collectEggNear(controller.position);
        if (eggPos) {
          inventory.curiosities.egg = (inventory.curiosities.egg ?? 0) + 1;
          discoverItem('curiosity:egg', CURIOSITY_DEFS.egg.name);
          audio.playHarvest();
          particles.spawnSparkles(eggPos, 0xfff0b3);
          particles.spawnFloatingText(eggPos.add(new THREE.Vector3(0, 0.55, 0)), '+1 Fresh Egg', '#a6621c');
          refreshUI();
          persistState();
          return true;
        }
        const chPos = chickenCoop.petNearest(controller.position);
        if (chPos) {
          audio.playChickenChirp();
          particles.spawnHearts(chPos);
          return true;
        }
      }

      // 1b. Fast-Travel Signpost
      const ftSign = props.getNearestFastTravelSignpost(target.gx, target.gz) ?? props.getNearestFastTravelSignpost(pgForSign().gx, pgForSign().gz);
      if (ftSign) {
        controller.clearKeys();
        audio.playUiClick();
        fastTravelModal.open(props.fastTravelSignposts, ftSign.id);
        return true;
      }
    }

    // 1. Check Traveling Merchant Boat (Day 3 & Day 6!)
    if (merchantBoat.isNearBoat(controller.position)) {
      controller.clearKeys();
      audio.playUiClick();
      merchantModal.open(day, coins, unlockedHats);
      return true;
    }

    // 1b. Locked Grandpa's Farm Gate
    if (landmarks600.isNearFarmGate(controller.position)) {
      hud.showToast("🔒 Locked — Find Pip in Town to get Grandpa's Farm Key!", 3200);
      return true;
    }

    // 1c. Buyable Plot 1 (20,000g) & Plot 2 (100,000g) signs
    if (landmarks600.isNearPlot1Sign(controller.position)) {
      if (coins >= 20000) {
        if (window.confirm('Buy Plot 1 expansion for 20,000g?')) {
          coins -= 20000;
          v3.plot1Owned = true;
          setFarmUnlockState(true, Boolean(v3.plot2Owned));
          landmarks600.setPlotOwned(1, true);
          audio.playQuestComplete();
          hud.showToast('🎉 Plot 1 unlocked! You can now farm & build north of Grandpa’s Farm!', 4200);
          refreshUI();
          persistState();
        }
      } else {
        hud.showToast(`🏷️ Plot 1 For Sale — 20,000g (Have: ${coins}g)`, 2800);
      }
      return true;
    }
    if (landmarks600.isNearPlot2Sign(controller.position)) {
      if (coins >= 100000) {
        if (window.confirm('Buy Plot 2 expansion for 100,000g?')) {
          coins -= 100000;
          v3.plot2Owned = true;
          setFarmUnlockState(Boolean(v3.plot1Owned), true);
          landmarks600.setPlotOwned(2, true);
          audio.playQuestComplete();
          hud.showToast('🎉 Plot 2 unlocked! Enjoy the massive east farm expansion!', 4200);
          refreshUI();
          persistState();
        }
      } else {
        hud.showToast(`🏷️ Plot 2 For Sale — 100,000g (Have: ${coins}g)`, 2800);
      }
      return true;
    }

    // 1d. Ancient Ruins daily treasure chest
    const chest = monsters.collectChestNear(controller.position);
    if (chest) {
      v3.ruinsChestDay = day;
      coins += chest.coins;
      inventory.ores[chest.ore] = (inventory.ores[chest.ore] ?? 0) + 1;
      audio.playQuestComplete();
      particles.spawnSparkles(chest.pos, 0xf7c948);
      hud.showToast(`🗝️ Ruins Chest! +${chest.coins}g & +1 ${ORE_DEFS[chest.ore].name}!`, 3400);
      refreshUI();
      persistState();
      return true;
    }

    // 1e. Cozy Monster bonk (Wooden Sword!)
    const bonk = monsters.swingSword(controller.position, controller.facingAngle, v3.swordTier ?? 1);
    if (bonk) {
      playerModel.triggerSwing();
      particles.spawnSparkles(bonk.pos, 0xffe46b);
      if (bonk.coins > 0) {
        coins += bonk.coins;
        if (bonk.ore) inventory.ores[bonk.ore] = (inventory.ores[bonk.ore] ?? 0) + 1;
        audio.playHarvest();
        hud.showToast(`⚔️ Bonked ${bonk.name}! +${bonk.coins}g${bonk.ore ? ` & +1 ${ORE_DEFS[bonk.ore].name}` : ''}`, 2400);
        refreshUI();
        persistState();
      } else {
        audio.playTill();
        hud.showToast(`Bonk! ${bonk.name}`, 1200);
      }
      return true;
    }

    // 2. Campfire Cooking Pot (plus Evening Marshmallow Roast buff!)
    if (props.isCampfireTile(target.gx, target.gz)) {
      if (dayCycle.getTimeOfDay() === 'twilight' && !marshmallowBuff) {
        marshmallowBuff = true;
        audio.playHarvest();
        particles.spawnSparkles(controller.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xffd27d);
        hud.showToast('🔥 Toasted a cozy marshmallow! +25 Max Energy tomorrow morning.', 3400);
        persistState();
      }
      controller.clearKeys();
      audio.playUiClick();
      cookingModal.open(inventory);
      return true;
    }

    // 2b. Buried Treasure Detector dig-up (Beach & Woods)
    if (treasureDetectorOwned) {
      for (const bt of buriedTreasures) {
        if (bt.found) continue;
        if (Math.hypot(target.gx - bt.gx, target.gz - bt.gz) <= 2.2) {
          bt.found = true;
          const loot: 'ancientRelic' | 'ancientCoin' = Math.random() < 0.45 ? 'ancientRelic' : 'ancientCoin';
          inventory.curiosities[loot] = (inventory.curiosities[loot] ?? 0) + 1;
          discoverItem(`curiosity:${loot}`, CURIOSITY_DEFS[loot].name);
          audio.playQuestComplete();
          particles.spawnSparkles(controller.position.clone().add(new THREE.Vector3(0, 1.0, 0)), 0xf7c948);
          hud.showToast(`📡 Dug up ${CURIOSITY_DEFS[loot].name}!`, 3200);
          refreshUI();
          persistState();
          return true;
        }
      }
    }

    // 2c. Skipping Stones at Pond / Beach (1× daily bonus with ripple splashes!)
    const targetCellCheck = terrain.getCell(target.gx, target.gz);
    if (activeTool === 'hand' && targetCellCheck?.type === 'water' && stoneSkippedDay !== day) {
      stoneSkippedDay = day;
      const skips = 1 + Math.floor(Math.random() * 5);
      const bonus = skips * 10;
      coins += bonus;
      const tw = terrain.gridToWorld(target.gx, target.gz);
      for (let i = 0; i < skips; i++) {
        setTimeout(() => {
          audio.playStoneSkip(i);
          particles.spawnSplash(new THREE.Vector3(tw.wx, 0, tw.wz));
        }, i * 180);
      }
      hud.showToast(`🪨 ${skips} skip${skips === 1 ? '' : 's'}! +${bonus}g bonus`, 2600);
      refreshUI();
      persistState();
      return true;
    }

    // 3. Plaza Town Hall Community Board (Lighthouse, Windmill & Seasonal Bundles)
    if (props.isBulletinTile(target.gx, target.gz)) {
      controller.clearKeys();
      audio.playUiClick();
      communityBoardModal.open(communityProjects, inventory, coins);
      return true;
    }

    // 4. Beach Message-in-a-Bottle
    const pg = terrain.worldToGrid(controller.position.x, controller.position.z);
    if (forage.isBottleNear(target.gx, target.gz) || (useInteractKey && forage.isBottleNear(pg.gx, pg.gz))) {
      const found = forage.collectBottle();
      if (found) {
        controller.clearKeys();
        coins += found.coins;
        audio.playCoin();
        noteModal.open('🍾', 'Message in a Bottle', found.note, `Reward: +${found.coins} Coins!`);
        refreshUI();
        persistState();
        return true;
      }
    }

    // 4b. Glowing Dig Spot (works with [E] even when Hoe is stowed outside Farm Plot!)
    if ((useInteractKey || activeTool === 'hoe') &&
        (forage.isDigSpot(target.gx, target.gz) || (useInteractKey && forage.isDigSpot(pg.gx, pg.gz)))) {
      const digPos = forage.isDigSpot(target.gx, target.gz) ? target : pg;
      const reward = forage.digAt(digPos.gx, digPos.gz);
      if (reward) {
        if (!useInteractKey) playerModel.triggerSwing();
        const dw = terrain.gridToWorld(digPos.gx, digPos.gz);
        const dVec = new THREE.Vector3(dw.wx, terrain.getSurfaceY(digPos.gx, digPos.gz), dw.wz);
        audio.playTill();
        particles.spawnSparkles(dVec, 0xffe46b);
        if (reward.reward === 'fossil' || reward.reward === 'shinyShell') {
          inventory.curiosities[reward.reward] += 1;
          const def = CURIOSITY_DEFS[reward.reward];
          discoverItem(`curiosity:${reward.reward}`, def.name);
          particles.spawnFloatingText(dVec.clone().add(new THREE.Vector3(0, 0.9, 0)), `+1 ${def.name}!`, '#a6621c');
        } else if (reward.reward === 'strawberrySeed') {
          inventory.seeds.strawberry += 1;
          particles.spawnFloatingText(dVec.clone().add(new THREE.Vector3(0, 0.9, 0)), '+1 Strawberry Seed!', '#d6455d');
        } else if (reward.reward === 'pumpkinSeed') {
          inventory.seeds.pumpkin += 1;
          particles.spawnFloatingText(dVec.clone().add(new THREE.Vector3(0, 0.9, 0)), '+1 Pumpkin Seed!', '#cf7322');
        } else {
          coins += reward.amount;
          audio.playCoin();
          particles.spawnFloatingText(dVec.clone().add(new THREE.Vector3(0, 0.9, 0)), `+${reward.amount}g!`, '#b57b16');
        }
        refreshUI();
        persistState();
        return true;
      }
    }

    if (!useInteractKey) return false;

    // 5. Sit on Plaza Log or placed Park Bench
    const seat = props.getAllSeatTiles().find((s) => s.gx === target.gx && s.gz === target.gz);
    if (seat) {
      const wp = terrain.gridToWorld(seat.gx, seat.gz);
      controller.sitAt(new THREE.Vector3(wp.wx, seat.seatY, wp.wz), seat.facing);
      audio.playUiClick();
      return true;
    }

    // 6. Shake Fruit Tree
    const ft = forage.getNearestFruitTree(controller.position);
    if (ft && ft.cooldownDays === 0) {
      const shaken = forage.shakeFruitTree(ft);
      if (shaken) {
        inventory.wood = (inventory.wood ?? 0) + 2;
        audio.playTreeShake();
        particles.spawnDirtPuff(shaken.worldPos);
        particles.spawnFloatingText(shaken.worldPos, `${shaken.droppedCount} Fruit +2 Wood!`, '#d96b38');
        persistState();
        return true;
      }
    }

    const nearNpc = npcs.getNearestInteractableNpc(controller.position);
    if (nearNpc) {
      openDialogue(nearNpc);
      return true;
    }
    // Pet companion checked last so landmarks, signposts & NPCs always match the [E] prompt
    if (pet.isNearPlayer(controller.position)) {
      const hp = pet.pet();
      audio.playPetBark();
      particles.spawnHearts(hp);
      if (useInteractKey) {
        petModal.open({ puppyName, catAdopted, catName, petHearts, treatCount: inventory.snacks.petTreat ?? 0, coins });
      }
      persistState();
      return true;
    }
    return false;
  }

  function cycleSeedType(): void {
    const idx = CROP_ORDER.indexOf(activeSeedType);
    activeSeedType = CROP_ORDER[(idx + 1) % CROP_ORDER.length];
  }

  function cycleDecorKind(): void {
    const idx = DECOR_ORDER.indexOf(activeDecorKind);
    activeDecorKind = DECOR_ORDER[(idx + 1) % DECOR_ORDER.length];
  }

  function cycleMachineKind(): void {
    const idx = MACHINE_ORDER.indexOf(activeMachineKind);
    activeMachineKind = MACHINE_ORDER[(idx + 1) % MACHINE_ORDER.length];
  }

  function refreshUI(): void {
    const shipping = computeShippingPayout(inventory.shippingBin);
    hud.update({
      day,
      season,
      seasonDay: getSeasonDay(day),
      weatherIcon: weatherSystem.getWeatherIcon(season),
      weatherLabel: weatherSystem.getWeatherLabel(season),
      timeOfDay: dayCycle.displayTime(),
      coins,
      totalSeeds: getTotalCount(inventory.seeds),
      totalCrops: getTotalCount(inventory.crops),
      totalFish: getTotalCount(inventory.fish),
      shippingBinItems: shipping.totalItems,
      energy,
      maxEnergy: MAX_ENERGY,
      caveFloor: sceneMode === 'cave' ? mining.currentFloor : null,
      festivalBanner: sceneMode === 'outdoor' ? festival.getStatusBanner() : null,
      locationLabel: `${zoneSystem.currentZone.icon} ${zoneSystem.currentZone.name}`,
      showExitPill: sceneMode !== 'outdoor',
      isIndoors: sceneMode === 'interior',
      isDecorMode: interiorDecor.isDecorMode,
    });
    hotbar.update(
      activeTool,
      inventory,
      activeSeedType,
      activeDecorKind,
      toolTiers,
      activeMachineKind,
      zoneSystem.currentZone.id,
    );
    hotbarEl.classList.toggle('hidden-indoor', sceneMode === 'interior');
    interiorDecorBar.update(sceneMode === 'interior' && interiorDecor.isDecorMode, interiorDecor.activeId, inventory);
  }

  syncZone(false);
  refreshUI();
  if (saved) {
    hud.showToast(`Welcome back! ${seasonSystem.getPalette().label} • Day ${day}`, 2400);
  } else {
    hud.showToast('Welcome to Sunleaf Isle! Meet neighbors, shop, farm & fish.', 3600);
  }

  // --- Indoor Decor Actions ---
  function placeIndoorAt(gx: number, gz: number): void {
    const id = interiorDecor.activeId;
    const def = INDOOR_DEFS[id];
    if (!interiorDecor.canPlaceAt(gx, gz, id)) {
      hud.showToast('Cannot place furniture on that tile.', 1500);
      return;
    }
    const owned = inventory.indoor[id] ?? 0;
    if (owned > 0) {
      inventory.indoor[id] -= 1;
      interiorDecor.placeAt(gx, gz, id, interiorDecor.previewRotation);
      const wp = interiorRoom.gridToWorld(gx, gz);
      particles.spawnWoodPuff(new THREE.Vector3(wp.wx, 0.2, wp.wz));
      refreshUI();
      persistState();
    } else if (coins >= def.price) {
      coins -= def.price;
      interiorDecor.placeAt(gx, gz, id, interiorDecor.previewRotation);
      const wp = interiorRoom.gridToWorld(gx, gz);
      particles.spawnWoodPuff(new THREE.Vector3(wp.wx, 0.2, wp.wz));
      particles.spawnFloatingText(new THREE.Vector3(wp.wx, 0.9, wp.wz), `-${def.price}g`, '#8c5730');
      refreshUI();
      persistState();
    } else {
      hud.showToast(`Need ${def.price}g for ${def.name}!`, 1800);
    }
  }

  function pickupOutdoorDecorAt(gx: number, gz: number): void {
    const removed = props.removeDecor(gx, gz);
    if (!removed) return;
    inventory.decors[removed] = (inventory.decors[removed] ?? 0) + 1;
    audio.playPickup();
    const { wx, wz } = terrain.gridToWorld(gx, gz);
    particles.spawnFloatingText(
      new THREE.Vector3(wx, terrain.getSurfaceY(gx, gz) + 0.9, wz),
      `+1 ${DECOR_DEFS[removed].name}`,
      '#5c8f4a',
    );
    refreshUI();
    persistState();
  }

  function pickupIndoorAt(gx: number, gz: number): void {
    const picked = interiorDecor.pickupAt(gx, gz);
    if (!picked) return;
    inventory.indoor[picked] = (inventory.indoor[picked] ?? 0) + 1;
    audio.playPickup();
    const wp = interiorRoom.gridToWorld(gx, gz);
    particles.spawnFloatingText(new THREE.Vector3(wp.wx, 0.85, wp.wz), `+1 ${INDOOR_DEFS[picked].shortName}`, '#5c8f4a');
    refreshUI();
    persistState();
  }

  function pgForSign(): { gx: number; gz: number } {
    return terrain.worldToGrid(controller.position.x, controller.position.z);
  }

  // --- Targeting & Contextual Prompt ---
  function evaluateTarget(): { tone: SelectorTone; prompt: string | null } {
    if (sceneMode === 'interior') {
      const t = controller.getTargetTile();
      if (interiorDecor.isDecorMode) {
        const def = INDOOR_DEFS[interiorDecor.activeId];
        const owned = inventory.indoor[interiorDecor.activeId] ?? 0;
        const can = interiorDecor.canPlaceAt(t.gx, t.gz, interiorDecor.activeId);
        const hasAny = interiorDecor.hasAnyAt(t.gx, t.gz);
        if (can && (owned > 0 || coins >= def.price)) {
          return {
            tone: 'action',
            prompt: `Space/Click: Place ${def.shortName}${owned > 0 ? '' : ` (${def.price}g)`} · [R] Rotate${hasAny ? ' · [X] Pick Up' : ''}`,
          };
        }
        return { tone: 'invalid', prompt: hasAny ? 'Press [X] / Right-Click to pick up' : 'Decor Mode · [R] Rotate · [B] Done' };
      }
      if (interiorRoom.isExitTile(t.gx, t.gz) || interiorRoom.isNearExit(controller.position.x, controller.position.z)) {
        return { tone: 'action', prompt: 'Space / E / Click: Step Outside' };
      }
      if (interiorRoom.isBedTile(t.gx, t.gz) || interiorRoom.isNearBed(controller.position.x, controller.position.z)) {
        return { tone: 'action', prompt: 'Space / E / Click: Sleep in Bed' };
      }
      if (interiorRoom.isMirrorTile(t.gx, t.gz) || interiorRoom.isNearMirror(controller.position.x, controller.position.z)) {
        return { tone: 'action', prompt: 'Press E / Space: Wardrobe Mirror' };
      }
      return { tone: 'default', prompt: 'Press [B] to decorate your cottage' };
    }

    if (sceneMode === 'cave') {
      if (fishing.phase === 'waiting') {
        return { tone: 'default', prompt: 'Waiting for a cave bite... (Space to cancel)' };
      }
      if (fishing.phase === 'bite') {
        return { tone: 'action', prompt: 'BITE! Press Space / Click to reel in!' };
      }
      if (caveScene.isNearExitLadder(controller.position.x, controller.position.z)) {
        return { tone: 'action', prompt: 'Press E / Space: Climb Exit Ladder' };
      }
      if (mining.isNearDownLadder(controller.position.x, controller.position.z)) {
        return { tone: 'action', prompt: `Press E / Space: Descend to Floor ${mining.currentFloor + 1}` };
      }
      const t = controller.getTargetTile();
      if (activeTool === 'rod' && canCastFishingAtTarget()) {
        return { tone: 'action', prompt: 'Space / Click: Fish in Cave Pool' };
      }
      if (mining.isRockAt(t.gx, t.gz)) {
        return {
          tone: activeTool === 'pickaxe' ? 'action' : 'default',
          prompt: activeTool === 'pickaxe' ? 'Space / Click: Mine Rock' : 'Switch to [7] Pickaxe to mine!',
        };
      }
      return { tone: 'default', prompt: `Cave Floor ${mining.currentFloor} · [7] Mine · [6] Cave Fish` };
    }

    if (sceneMode === 'museum') {
      if (museumScene.isNearExit(controller.position.x, controller.position.z)) {
        return { tone: 'action', prompt: 'Press E / Space: Exit Museum' };
      }
      if (museumScene.isNearCurator(controller.position.x, controller.position.z)) {
        return { tone: 'action', prompt: `Press E / Space: Donate to Curator (${museumDonations.size}/10)` };
      }
      return { tone: 'default', prompt: 'Town Museum · Visit Aquarium, Fossils & Bugs!' };
    }

    if (sceneMode === 'reef') {
      if (fishing.phase === 'waiting') {
        return { tone: 'default', prompt: 'Waiting for a reef bite... (Space to cancel)' };
      }
      if (fishing.phase === 'bite') {
        return { tone: 'action', prompt: 'BITE! Press Space / Click to reel in!' };
      }
      if (reefScene.isNearReturnBoat(controller.position.x, controller.position.z)) {
        return { tone: 'action', prompt: 'Press E / Space: Sail back to Golden Coast' };
      }
      if (reefScene.isNearShrine(controller.position.x, controller.position.z)) {
        return {
          tone: 'action',
          prompt: shrineBlessedDay === day ? 'Ancient Shrine (blessed today)' : 'Press E / Space: Pray at Ancient Shrine (+75g!)',
        };
      }
      if (activeTool === 'rod' && canCastFishingAtTarget()) {
        return { tone: 'action', prompt: 'Space / Click: Cast into Turquoise Reef!' };
      }
      return { tone: 'default', prompt: 'Secret Reef Island · [E] Palms & Pearl Shells · [6] Fish' };
    }

    if (fishing.phase === 'waiting') {
      return { tone: 'default', prompt: 'Waiting for a bite... (Space to cancel)' };
    }
    if (fishing.phase === 'bite') {
      return { tone: 'action', prompt: 'BITE! Press Space / Click to reel in!' };
    }

    if (props.isNearMailbox(controller.position)) {
      return { tone: 'action', prompt: mailbox.hasUnread() ? 'Press E / Space: Read New Mail!' : 'Press E / Space: Check Mailbox' };
    }
    if (festival.isNearFestivalBooth(controller.position) && festival.activeSeason) {
      return { tone: 'action', prompt: 'Press E / Space: Festival Activity' };
    }
    if (props.isNearMuseumEntrance(controller.position)) {
      return { tone: 'action', prompt: 'Press E / Space: Enter Town Museum' };
    }
    if (props.isNearPierBoat(controller.position)) {
      return {
        tone: 'action',
        prompt: boatRepaired ? 'Press E / Space: Sail to Secret Reef Island!' : 'Press E / Space: Inspect Broken Boat',
      };
    }
    if (props.isNearCaveEntrance(controller.position)) {
      return { tone: 'action', prompt: 'Press E / Space: Enter Underground Cave' };
    }
    if (props.isNearBlacksmith(controller.position)) {
      return { tone: 'action', prompt: "Press E / Space: Bram's Blacksmith Forge" };
    }
    if (props.isNearCafe(controller.position)) {
      return { tone: 'action', prompt: "Press E / Space: Nora's Cozy Café" };
    }
    if (props.isNearFloraStall(controller.position)) {
      return { tone: 'action', prompt: "Press E / Space: Flora's Flower & Decor Stall" };
    }
    if (props.isNearLibrary(controller.position)) {
      return { tone: 'action', prompt: 'Press E / Space: Read at Sunlit Library' };
    }
    if (props.isNearSchool(controller.position)) {
      return { tone: 'action', prompt: 'Press E / Space: Enter Sunlit School' };
    }

    const nearNpc = npcs.getNearestInteractableNpc(controller.position);
    const target = controller.getTargetTile();
    const cell = terrain.getCell(target.gx, target.gz);
    if (!cell) return { tone: 'invalid', prompt: nearNpc ? `Press E to talk to ${nearNpc.charAt(0).toUpperCase() + nearNpc.slice(1)}` : null };

    if (props.isCampfireTile(target.gx, target.gz)) {
      return { tone: 'action', prompt: 'Press E / Space: Cook at Campfire' };
    }
    const nearSign = props.getNearestFastTravelSignpost(target.gx, target.gz);
    if (nearSign) {
      return { tone: 'action', prompt: `Press E: Fast Travel (${nearSign.label})` };
    }
    const mach = automation.getMachine(target.gx, target.gz);
    if (mach) {
      if (mach.state === 'ready' && mach.outputProduct) {
        return { tone: 'action', prompt: `Press E / Space: Collect ${ARTISAN_DEFS[mach.outputProduct].name}!` };
      }
      if (mach.state === 'working') {
        return { tone: 'default', prompt: `${MACHINE_DEFS[mach.kind].name} · Ready in ${mach.daysRemaining}d` };
      }
      if (!automation.isSprinkler(mach.kind)) {
        const hint = mach.kind === 'mayoMaker' ? '1 Egg' : mach.kind === 'cheesePress' ? '1 Milk' : '1 Crop/Fruit';
        return { tone: 'action', prompt: `Press E / Space: Load ${hint} into ${MACHINE_DEFS[mach.kind].name}` };
      }
      return { tone: 'default', prompt: `${MACHINE_DEFS[mach.kind].name} (Waters every morning · [X] Pick up)` };
    }
    if (props.isBulletinTile(target.gx, target.gz)) {
      return { tone: 'action', prompt: 'Press E / Space: Read Bulletin Board' };
    }
    if (props.getAllSeatTiles().some((s) => s.gx === target.gx && s.gz === target.gz)) {
      return { tone: 'action', prompt: 'Press E: Sit & Relax' };
    }
    if (forage.isBottleNear(target.gx, target.gz)) {
      return { tone: 'action', prompt: 'Press E / Space: Open Message Bottle' };
    }
    if (pet.isNearPlayer(controller.position) && activeTool !== 'rod' && !forage.isDigSpot(target.gx, target.gz)) {
      return { tone: 'default', prompt: 'Press E to pet puppy 🐾' };
    }
    const nearFt = forage.getNearestFruitTree(controller.position);
    if (nearFt && nearFt.cooldownDays === 0 && activeTool !== 'hoe') {
      return { tone: 'action', prompt: `Press E: Shake ${nearFt.fruitType === 'apple' ? 'Apple' : 'Orange'} Tree` };
    }
    if (forage.isDigSpot(target.gx, target.gz) && activeTool === 'hoe') {
      return { tone: 'action', prompt: 'Space / Click: Dig Glowing Spot!' };
    }
    if (props.isTentTile(target.gx, target.gz)) {
      return {
        tone: 'action',
        prompt: cottageUpgraded ? 'Space / Click: Enter Cottage' : 'Space / Click: Sleep in Tent',
      };
    }
    if (props.isShopTile(target.gx, target.gz)) {
      return { tone: 'action', prompt: 'Space / E / Click: Sunleaf Market' };
    }
    if (props.isBinTile(target.gx, target.gz)) {
      const sellable = computeShippingPayout(inventory).totalItems;
      if (activeTool === 'hand' && sellable > 0) {
        return { tone: 'action', prompt: `Space / Click: Deposit ${sellable} item${sellable === 1 ? '' : 's'}` };
      }
      if (sellable > 0) return { tone: 'action', prompt: 'Switch to [4] Hand to deposit items' };
      return { tone: 'default', prompt: 'Shipping Bin (deposit items)' };
    }

    const crop = farming.getCrop(target.gx, target.gz);
    const hasDecor = props.hasDecor(target.gx, target.gz);

    if (nearNpc && activeTool !== 'rod') {
      const npcName = nearNpc.charAt(0).toUpperCase() + nearNpc.slice(1);
      return { tone: 'default', prompt: `Press E to talk to ${npcName}` };
    }

    switch (activeTool) {
      case 'hoe':
        if (forage.isDigSpot(target.gx, target.gz)) {
          return { tone: 'action', prompt: 'Space / Click: Dig Glowing Spot!' };
        }
        if (!isInsideFarmPlot(target.gx, target.gz)) {
          return { tone: 'invalid', prompt: 'Farm Plot only! Head west through the arch' };
        }
        if ((cell.type === 'grass' || cell.type === 'dirt') && !cell.blocked && !crop && !hasDecor) {
          return { tone: 'action', prompt: toolTiers.hoe === 'copper' ? 'Space / Click: Till 3 Tiles (2⚡)' : 'Space / Click: Till Soil (2⚡)' };
        }
        return { tone: 'invalid', prompt: null };
      case 'water':
        if (cell.type === 'tilled') {
          return { tone: 'action', prompt: toolTiers.water === 'copper' ? 'Space / Click: Water 3 Tiles (2⚡)' : 'Space / Click: Water Soil (2⚡)' };
        }
        return { tone: 'default', prompt: null };
      case 'seeds': {
        if (!isInsideFarmPlot(target.gx, target.gz)) {
          return { tone: 'invalid', prompt: 'Farm Plot only! Head west through the arch' };
        }
        const def = CROP_DEFS[activeSeedType];
        if ((cell.type === 'tilled' || cell.type === 'watered') && !crop) {
          const owned = inventory.seeds[activeSeedType] ?? 0;
          if (owned > 0) return { tone: 'action', prompt: `Space / Click: Plant ${def.name}` };
          if (coins >= def.seedPrice) return { tone: 'action', prompt: `Space / Click: Buy & Plant ${def.name} (${def.seedPrice}g)` };
          return { tone: 'invalid', prompt: `Need ${def.seedPrice}g for ${def.name} Seeds` };
        }
        return { tone: 'default', prompt: null };
      }
      case 'hand':
        if (crop && crop.visualStage === 2) {
          return { tone: 'action', prompt: `Space / Click: Harvest ${CROP_DEFS[crop.cropType].name}!` };
        }
        if (crop) {
          const def = CROP_DEFS[crop.cropType];
          return { tone: 'default', prompt: `${def.name} (${crop.daysGrown}/${def.growDays}d watered)` };
        }
        return { tone: 'default', prompt: null };
      case 'decor': {
        if (!isInsideFarmPlot(target.gx, target.gz)) {
          return { tone: 'invalid', prompt: 'Farm Plot only! Head west through the arch' };
        }
        const def = DECOR_DEFS[activeDecorKind];
        const validGround = (cell.type === 'grass' || cell.type === 'dirt' || cell.type === 'sand') && !cell.blocked && !crop && !hasDecor;
        if (validGround) {
          const owned = inventory.decors[activeDecorKind] ?? 0;
          if (owned > 0) return { tone: 'action', prompt: `Space / Click: Place ${def.name}` };
          if (coins >= def.price) return { tone: 'action', prompt: `Space / Click: Buy & Place ${def.name} (${def.price}g)` };
          return { tone: 'invalid', prompt: `Need ${def.price}g for ${def.name}` };
        }
        return { tone: 'invalid', prompt: null };
      }
      case 'rod':
        if (canCastFishingAtTarget()) {
          return { tone: 'action', prompt: 'Space / Click: Cast Fishing Line' };
        }
        return { tone: 'invalid', prompt: 'Face a water tile to fish!' };
      case 'pickaxe':
        if (props.isPineStumpTile(target.gx, target.gz)) {
          return { tone: 'action', prompt: toolTiers.pickaxe === 'iron' ? 'Space / Click: Chop Stump (2⚡)' : 'Upgrade to Iron Pickaxe to chop stumps!' };
        }
        return { tone: 'default', prompt: 'Visit NE Cave to mine ore!' };
      case 'machine': {
        if (!isInsideFarmPlot(target.gx, target.gz)) {
          return { tone: 'invalid', prompt: 'Farm Plot only! Head west through the arch' };
        }
        const def = MACHINE_DEFS[activeMachineKind];
        const valid = (cell.type === 'grass' || cell.type === 'dirt') && !cell.blocked && !crop && !hasDecor && !automation.hasMachine(target.gx, target.gz);
        const owned = inventory.machines[activeMachineKind] ?? 0;
        if (valid && owned > 0) return { tone: 'action', prompt: `Space / Click: Place ${def.name}` };
        if (owned <= 0) return { tone: 'invalid', prompt: `Buy ${def.name} in Pip's Shop → Farm tab` };
        return { tone: 'invalid', prompt: 'Space occupied' };
      }
      case 'net':
        return { tone: 'action', prompt: 'Space / Click: Swing Bug Net!' };
    }
  }

  // --- Core Gameplay Action ---
  function handleFishingAction(): void {
    const res = fishing.handleAction();
    if (!res) return;
    if (res.result === 'caught') {
      v3.stats.fishCaught++;
      unlockAchievement('first_fish');
      if (v3.stats.fishCaught >= 15) unlockAchievement('fish_15');
      checkStarterStep('caughtFish');
      const def = FISH_DEFS[res.fishType];
      inventory.fish[res.fishType] = (inventory.fish[res.fishType] ?? 0) + 1;
      discoverItem(`fish:${res.fishType}`, def.name);
      audio.playCatch();
      playerModel.triggerSwing();
      particles.spawnSplash(fishing.getBobberWorldPos());
      particles.spawnSparkles(playerModel.group.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xffe46b);
      particles.spawnFloatingText(
        playerModel.group.position.clone().add(new THREE.Vector3(0, 1.65, 0)),
        `+1 ${def.name}!`,
        def.color,
      );
      hud.showToast(`Caught a ${def.name} (worth ${def.sellPrice}g)!`, 2600);
      const cRes = festival.recordContestCatch();
      if (cRes?.won) {
        completedFestivals.add(festival.getFestivalKey('summer'));
        unlockedHats.add('explorerHat');
        coins += 200;
        audio.playQuestComplete();
        hud.showToast('🏆 Beach Luau Fishing Champion! +200g & Explorer Hat!', 4400);
      } else if (cRes) {
        hud.showToast(`Fishing Contest: ${cRes.count} / 3 caught!`, 1800);
      }
      refreshUI();
      persistState();
    } else {
      hud.showToast('Reeled in too early — wait for the "!"', 1800);
    }
  }

  function performAction(): void {
    if (isAnyModalOpen()) return;

    if (sceneMode === 'interior' && interiorDecor.isDecorMode) {
      const target = controller.getTargetTile();
      placeIndoorAt(target.gx, target.gz);
      return;
    }

    if (fishing.phase !== 'idle') {
      handleFishingAction();
      return;
    }

    if (interact(false) || sceneMode === 'interior' || sceneMode === 'museum') return;

    if (sceneMode === 'cave') {
      const ct = controller.getTargetTile();
      if (activeTool === 'rod' && canCastFishingAtTarget()) {
        playerModel.triggerSwing();
        const cw = caveScene.gridToWorld(ct.gx, ct.gz);
        const waterSpot = new THREE.Vector3(cw.wx, 0, cw.wz);
        fishing.cast(playerModel.getRodTipWorldPos(), waterSpot, 'cave', toolTiers.rod === 'gold');
        audio.playCast();
        particles.spawnSplash(waterSpot);
        return;
      }
      if (activeTool === 'pickaxe' && mining.isRockAt(ct.gx, ct.gz)) {
        if (!consumeEnergy(2)) return;
        playerModel.triggerSwing();
        const res = mining.hitRock(ct.gx, ct.gz, toolTiers.pickaxe);
        if (res.hit && res.worldPos) {
          if (res.broken && res.oreId && res.qty) {
            audio.playRockBreak();
            inventory.ores[res.oreId] = (inventory.ores[res.oreId] ?? 0) + res.qty;
            const def = ORE_DEFS[res.oreId];
            particles.spawnSparkles(res.worldPos, res.oreId === 'stone' ? 0xb5b8c2 : 0xffe46b);
            particles.spawnFloatingText(res.worldPos.clone().add(new THREE.Vector3(0, 0.5, 0)), `+${res.qty} ${def.name}`, def.color);
            if (res.revealedLadder) {
              hud.showToast('A Wooden Ladder appeared! Press [E] near it to descend.', 3200);
            }
            refreshUI();
            persistState();
          } else {
            audio.playPickaxeHit();
            particles.spawnDirtPuff(res.worldPos);
          }
        }
        return;
      }
      return;
    }

    if (sceneMode === 'reef') {
      if (activeTool === 'rod' && canCastFishingAtTarget()) {
        const rt = controller.getTargetTile();
        const rw = reefScene.gridToWorld(rt.gx, rt.gz);
        const waterSpot = new THREE.Vector3(rw.wx, 0, rw.wz);
        playerModel.triggerSwing();
        fishing.cast(playerModel.getRodTipWorldPos(), waterSpot, 'reef', toolTiers.rod === 'gold' || shrineBlessedDay === day);
        audio.playCast();
        particles.spawnSplash(waterSpot);
      }
      return;
    }

    const target = controller.getTargetTile();
    const cell = terrain.getCell(target.gx, target.gz);
    if (!cell) return;

    const { wx, wz } = terrain.gridToWorld(target.gx, target.gz);
    const surfaceY = terrain.getSurfaceY(target.gx, target.gz);
    const worldPos = new THREE.Vector3(wx, surfaceY, wz);
    const textPos = new THREE.Vector3(wx, surfaceY + 1.05, wz);

    if (props.isBinTile(target.gx, target.gz)) {
      const totalSellable = computeShippingPayout(inventory).totalItems;
      if (activeTool === 'hand' && totalSellable > 0) {
        depositInventory(inventory);
        playerModel.triggerSwing();
        props.triggerBinDepositAnim();
        particles.spawnSparkles(props.getBinWorldPos(), 0xf6cb56);
        particles.spawnFloatingText(
          props.getBinWorldPos().add(new THREE.Vector3(0, 0.35, 0)),
          `Deposited +${totalSellable}`,
          '#9c5d26',
        );
        refreshUI();
        persistState();
      } else if (totalSellable > 0) {
        hud.showToast('Switch to [4] Hand to deposit items!');
      } else {
        hud.showToast('Shipping Bin is ready for items.');
      }
      return;
    }

    const crop = farming.getCrop(target.gx, target.gz);
    const hasDecor = props.hasDecor(target.gx, target.gz);

    if (activeTool === 'hoe') {
      if (!isInsideFarmPlot(target.gx, target.gz)) {
        hud.showToast('You can only farm & build on your Farm Plot!', 2600);
        return;
      }
      if ((cell.type === 'grass' || cell.type === 'dirt') && !cell.blocked && !crop && !hasDecor) {
        if (!consumeEnergy(2)) return;
        playerModel.triggerSwing();
        const line = getLineTiles(target, toolTiers.hoe === 'copper' ? 3 : 1);
        for (const lt of line) {
          if (!isInsideFarmPlot(lt.gx, lt.gz)) continue;
          const lc = terrain.getCell(lt.gx, lt.gz);
          if (lc && (lc.type === 'grass' || lc.type === 'dirt') && !lc.blocked && !farming.getCrop(lt.gx, lt.gz) && !props.hasDecor(lt.gx, lt.gz)) {
            terrain.setTileType(lt.gx, lt.gz, 'tilled');
            const lw = terrain.gridToWorld(lt.gx, lt.gz);
            particles.spawnDirtPuff(new THREE.Vector3(lw.wx, terrain.getSurfaceY(lt.gx, lt.gz), lw.wz));
          }
        }
        minimap.rebuildTerrain(terrain, seasonSystem.getPalette());
        audio.playTill();
        persistState();
      }
    } else if (activeTool === 'water') {
      if (!consumeEnergy(2)) return;
      playerModel.triggerSwing();
      audio.playWater();
      const line = getLineTiles(target, toolTiers.water === 'copper' ? 3 : 1);
      let anyChanged = false;
      for (const lt of line) {
        const lc = terrain.getCell(lt.gx, lt.gz);
        const lw = terrain.gridToWorld(lt.gx, lt.gz);
        particles.spawnWaterDroplets(new THREE.Vector3(lw.wx, terrain.getSurfaceY(lt.gx, lt.gz), lw.wz));
        if (lc && lc.type === 'tilled') {
          terrain.setTileType(lt.gx, lt.gz, 'watered');
          anyChanged = true;
        }
      }
      if (anyChanged) {
        minimap.rebuildTerrain(terrain, seasonSystem.getPalette());
        persistState();
      }
    } else if (activeTool === 'seeds') {
      if (!isInsideFarmPlot(target.gx, target.gz)) {
        hud.showToast('You can only farm & build on your Farm Plot!', 2600);
        return;
      }
      const def = CROP_DEFS[activeSeedType];
      if ((cell.type === 'tilled' || cell.type === 'watered') && !crop) {
        const owned = inventory.seeds[activeSeedType] ?? 0;
        if (owned > 0) {
          inventory.seeds[activeSeedType] -= 1;
          playerModel.triggerSwing();
          farming.plantCrop(target.gx, target.gz, activeSeedType, 0, true);
          audio.playPlant();
          particles.spawnSparkles(worldPos, 0x9be57e);
          particles.spawnFloatingText(textPos, `Planted ${def.name}!`, '#4f8f3b');
          refreshUI();
          persistState();
        } else if (coins >= def.seedPrice) {
          coins -= def.seedPrice;
          playerModel.triggerSwing();
          farming.plantCrop(target.gx, target.gz, activeSeedType, 0, true);
          audio.playPlant();
          particles.spawnSparkles(worldPos, 0x9be57e);
          particles.spawnFloatingText(textPos, `-${def.seedPrice}g`, '#a35d28');
          refreshUI();
          persistState();
        } else {
          hud.showToast(`Not enough coins! ${def.name} Seeds cost ${def.seedPrice}g.`);
        }
      }
    } else if (activeTool === 'hand') {
      if (crop && crop.visualStage === 2) {
        playerModel.triggerSwing();
        const harvested = farming.harvestCrop(target.gx, target.gz);
        if (harvested) {
          v3.stats.cropsHarvested++;
          unlockAchievement('first_harvest');
          if (v3.stats.cropsHarvested >= 10) unlockAchievement('crop_10');
          if (v3.stats.cropsHarvested >= 50) unlockAchievement('crop_50');
          inventory.crops[harvested] = (inventory.crops[harvested] ?? 0) + 1;
          // Star Quality roll boosted by upgraded Copper Watering Can
          const qRoll = Math.random() + (toolTiers.water === 'copper' ? 0.22 : 0);
          const quality = qRoll > 0.88 ? 'gold' : qRoll > 0.62 ? 'silver' : 'normal';
          const baseVal = CROP_DEFS[harvested].sellPrice;
          const bonus = quality === 'gold' ? Math.round(baseVal * 0.75) : quality === 'silver' ? Math.round(baseVal * 0.35) : 0;
          if (bonus > 0) {
            coins += bonus;
            starCropBonusCoins += bonus;
          }
          discoverItem(`crop:${harvested}`, CROP_DEFS[harvested].name);
          audio.playHarvest();
          particles.spawnSparkles(worldPos, quality === 'gold' ? 0xffd740 : 0xffe46b);
          const starLabel = quality === 'gold' ? ' ★★' : quality === 'silver' ? ' ★' : '';
          particles.spawnFloatingText(textPos, `+1 ${CROP_DEFS[harvested].name}${starLabel}${bonus > 0 ? ` (+${bonus}g)` : ''}`, quality === 'gold' ? '#d49014' : '#8648a6');
          refreshUI();
          persistState();
        }
      }
    } else if (activeTool === 'decor') {
      if (!isInsideFarmPlot(target.gx, target.gz)) {
        hud.showToast('You can only farm & build on your Farm Plot!', 2600);
        return;
      }
      const def = DECOR_DEFS[activeDecorKind];
      const canPlace =
        (cell.type === 'grass' || cell.type === 'dirt' || cell.type === 'sand') &&
        !cell.blocked &&
        !crop &&
        !hasDecor;
      if (canPlace) {
        const owned = inventory.decors[activeDecorKind] ?? 0;
        if (owned > 0) {
          inventory.decors[activeDecorKind] -= 1;
          playerModel.triggerSwing();
          props.placeDecor(target.gx, target.gz, activeDecorKind, true);
          audio.playPlace();
          particles.spawnWoodPuff(worldPos);
          particles.spawnFloatingText(textPos, `Placed ${def.name}`, '#6c4930');
          refreshUI();
          persistState();
        } else if (coins >= def.price) {
          coins -= def.price;
          playerModel.triggerSwing();
          props.placeDecor(target.gx, target.gz, activeDecorKind, true);
          audio.playPlace();
          particles.spawnWoodPuff(worldPos);
          particles.spawnFloatingText(textPos, `-${def.price}g`, '#8c5730');
          refreshUI();
          persistState();
        } else {
          hud.showToast(`Not enough coins! ${def.name} costs ${def.price}g.`);
        }
      }
    } else if (activeTool === 'rod') {
      if (canCastFishingAtTarget()) {
        playerModel.triggerSwing();
        const waterSpot = new THREE.Vector3(wx, 0, wz);
        const biome = getWaterBiome(target.gx, target.gz, layout, false);
        const allowNocturnalOcean = communityProjects.lighthouseBuilt && dayCycle.getTimeOfDay() === 'twilight';
        fishing.cast(playerModel.getRodTipWorldPos(), waterSpot, biome, toolTiers.rod === 'gold', allowNocturnalOcean);
        audio.playCast();
        particles.spawnSplash(waterSpot);
      } else {
        hud.showToast('Walk to the shoreline, pond, or river and face water to fish!', 2000);
      }
    } else if (activeTool === 'pickaxe') {
      if (props.isPineStumpTile(target.gx, target.gz)) {
        if (toolTiers.pickaxe !== 'iron') {
          hud.showToast("Visit Bram's Forge in Town to upgrade to the Iron Pickaxe / Axe!", 2800);
          return;
        }
        if (!consumeEnergy(2)) return;
        playerModel.triggerSwing();
        if (props.chopPineStump(target.gx, target.gz)) {
          audio.playRockBreak();
          coins += 25;
          inventory.wood = (inventory.wood ?? 0) + 6;
          particles.spawnWoodPuff(worldPos);
          particles.spawnFloatingText(textPos, '+6 Wood & +25g!', '#8c5730');
          refreshUI();
          persistState();
        }
      }
    } else if (activeTool === 'net') {
      playerModel.triggerSwing();
      audio.playNetWhoosh();
      const caught = wildlife.tryCatchBug(controller.position, controller.facingAngle, dayCycle.getTimeOfDay());
      if (caught) {
        inventory.bugs[caught.bugId] = (inventory.bugs[caught.bugId] ?? 0) + 1;
        const def = BUG_DEFS[caught.bugId];
        discoverItem(`bug:${caught.bugId}`, def.name);
        audio.playCatch();
        particles.spawnSparkles(caught.worldPos, def.color);
        particles.spawnFloatingText(caught.worldPos.clone().add(new THREE.Vector3(0, 0.4, 0)), `+1 ${def.name}!`, '#3e8f35');
        refreshUI();
        persistState();
      }
    } else if (activeTool === 'machine') {
      if (!isInsideFarmPlot(target.gx, target.gz)) {
        hud.showToast('You can only farm & build on your Farm Plot!', 2600);
        return;
      }
      const def = MACHINE_DEFS[activeMachineKind];
      const owned = inventory.machines[activeMachineKind] ?? 0;
      if (owned <= 0) {
        hud.showToast(`Buy ${def.name} in Pip's Shop → Farm tab!`, 2200);
        return;
      }
      const valid =
        (cell.type === 'grass' || cell.type === 'dirt') &&
        !cell.blocked &&
        !crop &&
        !hasDecor &&
        !automation.hasMachine(target.gx, target.gz);
      if (valid) {
        inventory.machines[activeMachineKind] -= 1;
        playerModel.triggerSwing();
        automation.placeMachine(target.gx, target.gz, activeMachineKind, true);
        audio.playPlace();
        particles.spawnWoodPuff(worldPos);
        particles.spawnFloatingText(textPos, `Placed ${def.shortName}`, '#6c4930');
        refreshUI();
        persistState();
      }
    }
  }

  // --- Focus management: auto-focus on modal open, trap Tab inside, refocus canvas on close ---
  const FOCUSABLE_SEL = 'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])';
  const modalObserver = new MutationObserver((muts) => {
    for (const m of muts) {
      const el = m.target as HTMLElement;
      if (!el.classList?.contains('modal-backdrop')) continue;
      if (el.classList.contains('open')) {
        if (!el.contains(document.activeElement)) {
          const first = el.querySelector<HTMLElement>('.shop-tab.active') ?? el.querySelector<HTMLElement>(FOCUSABLE_SEL);
          first?.focus();
        }
      } else if (!uiRoot.querySelector('.modal-backdrop.open')) {
        canvas.focus({ preventScroll: true });
      }
    }
  });
  modalObserver.observe(uiRoot, { attributes: true, attributeFilter: ['class'], subtree: true });

  // --- Input Bindings ---
  window.addEventListener('keydown', (e) => {
    if (paused || signal.aborted) return;
    if (introSystem.isActive) {
      if (['Escape', 'Space', 'Enter'].includes(e.code)) {
        e.preventDefault();
        introSystem.finish();
      }
      return;
    }
    if (e.code === 'Tab') {
      const activeBackdrop = uiRoot.querySelector<HTMLElement>('.modal-backdrop.open');
      if (activeBackdrop) {
        const list = Array.from(activeBackdrop.querySelectorAll<HTMLElement>(FOCUSABLE_SEL)).filter(
          (el) => el.offsetParent !== null,
        );
        if (list.length > 0) {
          const idx = list.indexOf(document.activeElement as HTMLElement);
          const nextIdx = e.shiftKey
            ? (idx <= 0 ? list.length - 1 : idx - 1)
            : (idx === -1 || idx === list.length - 1 ? 0 : idx + 1);
          e.preventDefault();
          list[nextIdx].focus();
        }
        return;
      }
    }
    if (e.repeat) return;

    // Dev/debug shortcuts moved to Alt+W / Alt+S so Shift+W / Shift+S sprint freely!
    if (import.meta.env.DEV && e.altKey && e.code === 'KeyW') {
      e.preventDefault();
      weather = weatherSystem.cycleWeather();
      applyEnvironment();
      let watered = 0;
      if (weather === 'rainy') {
        watered = terrain.waterAllTilledTiles();
      }
      refreshUI();
      persistState();
      const label = weatherSystem.getWeatherLabel(season);
      hud.showToast(
        weather === 'rainy' && watered > 0 ? `${label}! Auto-watered ${watered} tile(s).` : `Weather: ${label}`,
        2200,
      );
      return;
    }
    if (import.meta.env.DEV && e.altKey && e.code === 'KeyS') {
      e.preventDefault();
      season = getNextSeason(season);
      applyEnvironment();
      refreshUI();
      persistState();
      hud.showToast(`Season: ${seasonSystem.getPalette().label}`, 2200);
      return;
    }

    if (import.meta.env.DEV && e.shiftKey && e.code === 'KeyF') {
      e.preventDefault();
      forceFestivalPreview = !forceFestivalPreview;
      festival.syncFestival(season, day, completedFestivals, forceFestivalPreview);
      refreshUI();
      hud.showToast(forceFestivalPreview ? `Previewing ${season} Day 7 Festival!` : 'Festival preview off', 2200);
      return;
    }

    if (e.code === 'Escape') {
      const open = getOpenModalEntry();
      if (open) open.close();
      else if (!isAnyModalOpen()) {
        e.preventDefault();
        pause();
      }
      return;
    }

    if (sleepModal.isOpen) {
      if (e.code === 'Enter') {
        (document.getElementById('sleep-confirm-btn') as HTMLButtonElement | null)?.click();
      }
      return;
    }
    const openModal = getOpenModalEntry();
    if (e.code === 'KeyK' && !isTransitioning && v3.kalimbaOwned && !openModal) {
      kalimbaBar.toggle();
      return;
    }
    if (!openModal && kalimbaBar.isOpen && /^Digit[1-5]$/.test(e.code)) {
      const idx = Number(e.code.slice(5)) - 1;
      kalimbaBar.pulsePad(idx);
      instrument.playNote(idx);
      particles.spawnFloatingText(controller.position.clone().add(new THREE.Vector3(0, 1.5, 0)), '♪', '#e59d4c');
      return;
    }
    if (e.code === 'KeyI' && !isTransitioning && (!openModal || openModal.id === 'backpack')) {
      if (backpackModal.isOpen) backpackModal.close();
      else openBackpack();
      return;
    }
    if (e.code === 'KeyV' && !isTransitioning && worldSize > 128 && sceneMode === 'outdoor') {
      scooterActive = !scooterActive;
      updateMoveMultiplier();
      audio.playUiClick();
      hud.showToast(scooterActive ? '🚲 Cozy Scooter ON (+35% speed!)' : '🚲 Scooter parked.', 1800);
      return;
    }
    if (e.code === 'KeyJ' && !isTransitioning && (!openModal || openModal.id === 'journal')) {
      if (journalModal.isOpen) journalModal.close();
      else openJournal();
      return;
    }
    if (settings.minimap && e.code === 'KeyM' && !isTransitioning && (!openModal || openModal.id === 'minimap')) {
      minimap.toggleOverlay();
      audio.playUiClick();
      return;
    }
    if (e.code === 'KeyP' && !isTransitioning && !openModal) {
      photoMode.toggle();
      return;
    }
    if (openModal || isTransitioning) return;

    if (sceneMode === 'interior') {
      if (e.code === 'KeyB') {
        interiorDecor.isDecorMode = !interiorDecor.isDecorMode;
        refreshUI();
        return;
      }
      if (interiorDecor.isDecorMode) {
        if (e.code === 'KeyR') {
          interiorDecor.rotatePreview();
          return;
        }
        if (e.code === 'KeyX') {
          const t = controller.getTargetTile();
          pickupIndoorAt(t.gx, t.gz);
          return;
        }
      }
      if (e.code === 'Space' || e.code === 'KeyF') {
        performAction();
      }
      return;
    }

    switch (e.code) {
      case 'Digit1': selectTool('hoe'); break;
      case 'Digit2': selectTool('water'); break;
      case 'Digit3': selectTool('seeds'); break;
      case 'Digit4': selectTool('hand'); break;
      case 'Digit5': selectTool('decor'); break;
      case 'Digit6': selectTool('rod'); break;
      case 'Digit7': selectTool('pickaxe'); break;
      case 'Digit8': selectTool('machine'); break;
      case 'Digit9': selectTool('net'); break;
      case 'KeyR':
        if (activeTool === 'seeds' && isToolAllowedInZone('seeds', zoneSystem.currentZone.id)) cycleSeedType();
        else if (activeTool === 'machine' && isToolAllowedInZone('machine', zoneSystem.currentZone.id)) cycleMachineKind();
        else if (isToolAllowedInZone('decor', zoneSystem.currentZone.id)) {
          fishing.cancel();
          cycleDecorKind();
          activeTool = 'decor';
          playerModel.setTool('decor');
        }
        refreshUI();
        break;
      case 'KeyX':
        if (sceneMode === 'outdoor') {
          const t = controller.getTargetTile();
          const pickedMach = automation.removeMachine(t.gx, t.gz);
          if (pickedMach === 'busy') {
            hud.showToast('Collect the finished product before moving this machine.', 2600);
          } else if (pickedMach) {
            inventory.machines[pickedMach] = (inventory.machines[pickedMach] ?? 0) + 1;
            audio.playPickup();
            const mw = terrain.gridToWorld(t.gx, t.gz);
            particles.spawnFloatingText(new THREE.Vector3(mw.wx, terrain.getSurfaceY(t.gx, t.gz) + 0.9, mw.wz), `+1 ${MACHINE_DEFS[pickedMach].shortName}`, '#5c8f4a');
            refreshUI();
            persistState();
          } else {
            pickupOutdoorDecorAt(t.gx, t.gz);
          }
        }
        break;
      case 'Space':
      case 'KeyF':
        performAction();
        break;
    }
  }, { signal });

  canvas.addEventListener('click', (e) => {
    if (paused || isAnyModalOpen()) return;
    if (sceneMode !== 'interior' && fishing.phase !== 'idle') {
      handleFishingAction();
      return;
    }

    if (sceneMode === 'outdoor') {
      const rect = canvas.getBoundingClientRect();
      pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, camera);
      const clickedNpc = npcs.raycastNpc(raycaster);
      if (clickedNpc) {
        const npcPos = npcs.getNpcWorldPos(clickedNpc);
        if (npcPos && npcPos.distanceTo(controller.position) <= 6.2) {
          openDialogue(clickedNpc);
          return;
        }
      }
    }

    performAction();
  }, { signal });

  canvas.addEventListener('contextmenu', (e) => {
    if (paused || isAnyModalOpen()) return;
    e.preventDefault();
    if (sceneMode === 'interior' && interiorDecor.isDecorMode) {
      const t = controller.getTargetTile();
      pickupIndoorAt(t.gx, t.gz);
    } else if (sceneMode === 'outdoor' && activeTool === 'decor') {
      const t = controller.getTargetTile();
      pickupOutdoorDecorAt(t.gx, t.gz);
    }
  }, { signal });

  if (import.meta.env.DEV) Object.assign(window, {
    renderer,
    scene,
    __COZY_GAME__: {
      getState: () => ({
        slot: file.slot, appearance, playtime, settings, paused, worldSize, worldArchetype,
        day,
        season,
        weather,
        coins,
        cottageUpgraded,
        isIndoors: sceneMode === 'interior',
        isDecorMode: interiorDecor.isDecorMode,
        inventory,
        placedFurniture: interiorDecor.serialize(),
        activeTool,
        timeOfDay: dayCycle.displayTime(),
        playerPos: { x: controller.position.x, y: controller.position.y, z: controller.position.z },
        playerGrid: terrain.worldToGrid(controller.position.x, controller.position.z),
        targetTile: controller.getTargetTile(),
        crops: farming.serialize(),
        decors: props.serializeDecors(),
        walkability: layout.walkability,
        zones: {
          spawn: layout.spawnTile,
          tentAnchor: layout.tentAnchor,
          binTile: layout.binTile,
          shopAnchor: layout.shopAnchor,
          westHillRamp: { gx: 29 + layout.coreOffset, gz: 39 + layout.coreOffset },
          eastHillRamp: { gx: 73 + layout.coreOffset, gz: 39 + layout.coreOffset },
          westBridge: { gx: 85 + layout.coreOffset, gz: 56 + layout.coreOffset },
          eastBridge: { gx: 87 + layout.coreOffset, gz: 78 + layout.coreOffset },
          beach: { gx: 63 + layout.coreOffset, gz: 99 + layout.coreOffset },
          mailbox: layout.mailboxTile,
          festival: festival.boothTile,
          greenhouse: layout.greenhouseBounds,
          pier: layout.pierBoatTile,
        },
      }),
    },
  });

  let elapsed = 0;
  let stepTimer = 0;
  let lastTimeLabel = dayCycle.displayTime();
  let lastContestSec = -1;
  function countQuickSnacks(): number {
    return (
      getTotalCount(inventory.snacks) +
      (inventory.curiosities.apple ?? 0) +
      (inventory.curiosities.orange ?? 0) +
      (inventory.curiosities.coconut ?? 0)
    );
  }

  function eatQuickSnack(): void {
    if (energy >= MAX_ENERGY) {
      hud.showToast('Energy is already full!', 1500);
      return;
    }
    const snackKeys = Object.keys(SNACK_DEFS) as (keyof typeof SNACK_DEFS)[];
    for (const sk of snackKeys) {
      if ((inventory.snacks[sk] ?? 0) > 0) {
        inventory.snacks[sk] -= 1;
        const def = SNACK_DEFS[sk];
        energy = Math.min(MAX_ENERGY, energy + def.energyRestore);
        audio.playEat();
        particles.spawnSparkles(playerModel.group.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 0x9ef07a);
        particles.spawnFloatingText(playerModel.group.position.clone().add(new THREE.Vector3(0, 1.4, 0)), `+${def.energyRestore} ⚡`, '#47913d');
        refreshUI();
        persistState();
        return;
      }
    }
    for (const fruit of ['apple', 'orange', 'coconut'] as const) {
      if ((inventory.curiosities[fruit] ?? 0) > 0) {
        inventory.curiosities[fruit] -= 1;
        const gain = fruit === 'coconut' ? 28 : 20;
        energy = Math.min(MAX_ENERGY, energy + gain);
        audio.playEat();
        particles.spawnSparkles(playerModel.group.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 0x9ef07a);
        particles.spawnFloatingText(playerModel.group.position.clone().add(new THREE.Vector3(0, 1.4, 0)), `+${gain} ⚡`, '#47913d');
        refreshUI();
        persistState();
        return;
      }
    }
    hud.showToast('No snacks or fruit! Visit Nora’s Bakery or shake a fruit tree.', 2400);
  }

  const touchControls = new TouchControls(uiRoot, {
    onMove: (dx, dz, sprinting) => controller.setTouchInput(dx, dz, sprinting),
    onAction: () => {
      if (paused || isAnyModalOpen() || isTransitioning) return;
      audio.unlock();
      if (sceneMode !== 'interior' && fishing.phase !== 'idle') {
        handleFishingAction();
        return;
      }
      performAction();
    },
    onInteract: () => {
      if (paused || isAnyModalOpen() || isTransitioning) return;
      audio.unlock();
      if (sceneMode !== 'interior' && fishing.phase !== 'idle') {
        handleFishingAction();
        return;
      }
      if (!interact(true)) performAction();
    },
    onSmartContext: (mode: SmartContextMode) => {
      if (paused || isAnyModalOpen() || isTransitioning) return;
      audio.unlock();
      if (mode === 'decor' && sceneMode === 'interior') {
        audio.playUiClick();
        interiorDecor.isDecorMode = !interiorDecor.isDecorMode;
        refreshUI();
      } else if (mode === 'next') {
        audio.playUiClick();
        if (activeTool === 'seeds') cycleSeedType();
        else if (activeTool === 'machine') cycleMachineKind();
        else cycleDecorKind();
        refreshUI();
      } else {
        playerModel.triggerWave();
        audio.playZoneChime();
        particles.spawnFloatingText(playerModel.group.position.clone().add(new THREE.Vector3(0, 1.55, 0)), '♪', '#d95b80');
        if (sceneMode === 'outdoor') npcs.triggerWaveBack(controller.position);
      }
    },
    onQuickSnack: () => {
      if (paused || isAnyModalOpen() || isTransitioning) return;
      audio.unlock();
      eatQuickSnack();
    },
  });
  // Reusable scratch objects for zero-GC per-frame updates
  const questReadyScratch: Record<NpcId, boolean> = { milo: false, pip: false, luna: false, hana: false, idris: false, flora: false };
  const npcDotsScratch: Array<{ id: NpcId; gx: number; gz: number }> = [];
  const forageTextPos = new THREE.Vector3();
  const emptyNpcDots: Array<{ id: NpcId; gx: number; gz: number }> = [];
  const zeroGrid = { gx: 0, gz: 0 };
  const mapLandmarks = { tent: layout.tentAnchor, shop: layout.shopAnchor, bin: layout.binTile };

  function frame(dt: number, realSeconds: number) {
    playtime += realSeconds;
    elapsed += dt;

    const modalPaused = isAnyModalOpen();
    if (modalPaused && kalimbaBar.isOpen) kalimbaBar.close();
    touchControls.setModalHidden(paused || modalPaused);
    controller.inputBlocked = modalPaused || (sceneMode !== 'interior' && fishing.phase !== 'idle');

    controller.update(dt);
    syncZone();
    dayCycle.update(dt, modalPaused);
    particles.update(dt);

    // Surface-aware subtle footsteps (faster cadence + extra dust when sprinting with Shift!)
    if (controller.isMoving && !modalPaused) {
      stepTimer -= dt;
      if (stepTimer <= 0) {
        stepTimer = controller.isSprinting ? 0.18 : 0.28;
        let surf: FootstepSurface = 'indoor';
        if (sceneMode === 'outdoor') {
          const pg = terrain.worldToGrid(controller.position.x, controller.position.z);
          const cell = terrain.getCell(pg.gx, pg.gz);
          if (cell?.type === 'sand') surf = 'sand';
          else if (cell?.type === 'bridge' || cell?.type === 'ramp') surf = 'wood';
          else if (cell?.type === 'dirt' || cell?.type === 'tilled' || cell?.type === 'watered') surf = 'dirt';
          else surf = 'grass';
        } else if (sceneMode === 'reef') {
          surf = 'sand';
        }
        audio.playFootstep(surf);
        if (sceneMode === 'outdoor' || sceneMode === 'reef') {
          particles.spawnFootDust(controller.position);
        }
      }
    } else {
      stepTimer = 0.08;
    }

    // Ambient rain, indoor fireplace crackle & gentle pentatonic kalimba ambience
    audio.updateAmbience(
      sceneMode === 'outdoor' && weather === 'rainy' && season !== 'winter',
      sceneMode === 'interior' && interiorDecor.hasFireplace(),
    );
    const musicMode: 'outdoor' | 'interior' | 'cave' =
      sceneMode === 'cave'
        ? 'cave'
        : sceneMode === 'interior' || sceneMode === 'museum' || sceneMode === 'library' || sceneMode === 'school' || sceneMode === 'bakery'
          ? 'interior'
          : 'outdoor';
    audio.updateMusic(dt, dayCycle.getTimeOfDay() === 'twilight', musicMode);
    audio.updateZoneAmbience(zoneSystem.currentZone.id, dt, musicMode === 'interior');

    if (sceneMode === 'outdoor') {
      dayCycle.followTarget(controller.position);
      terrain.update(elapsed, controller.position, dayCycle.sunLight.intensity);
      props.update(dt, elapsed, controller.position);
      festival.update(dt, elapsed, () => {
        hud.showToast('Time is up! Speak to the Luau Booth to try again.', 2600);
        refreshUI();
      });
      chickenCoop.update(dt, elapsed);
      cozyBarn.update(dt, elapsed);
      automation.update(dt, elapsed, true, particles);
      farming.update(dt, elapsed);
      wildlife.update(dt, elapsed, controller.position, dayCycle.getTimeOfDay());
      forage.update(dt, elapsed, controller.position, (fruitType, pos) => {
        inventory.curiosities[fruitType] = (inventory.curiosities[fruitType] ?? 0) + 1;
        const def = CURIOSITY_DEFS[fruitType];
        discoverItem(`curiosity:${fruitType}`, def.name);
        audio.playHarvest();
        forageTextPos.copy(pos);
        forageTextPos.y += 0.5;
        particles.spawnFloatingText(forageTextPos, `+1 ${def.name}`, '#d96b38');
        refreshUI();
        persistState();
      });
      pet.setDigSpotHint(petHearts >= 2 ? forage.getNearestDigSpotWorld(controller.position, 14) : null);
      pet.update(dt, elapsed, controller.position, dayCycle.getTimeOfDay(), props.getCampfireWorldPos(), modalPaused);
      // Treasure Detector rhythmic radar pings outside Farm Plot
      if (treasureDetectorOwned && !modalPaused) {
        const detGrid = terrain.worldToGrid(controller.position.x, controller.position.z);
        if (!isInsideFarmPlot(detGrid.gx, detGrid.gz)) {
          let bestDist = 999;
          for (const bt of buriedTreasures) {
            if (bt.found) continue;
            const d = Math.hypot(detGrid.gx - bt.gx, detGrid.gz - bt.gz);
            if (d < bestDist) bestDist = d;
          }
          if (bestDist <= 18) {
            detectorPingTimer -= dt;
            const urgency = 1 - bestDist / 18;
            if (detectorPingTimer <= 0) {
              audio.playDetectorPing(urgency);
              detectorPingTimer = Math.max(0.22, 1.15 - urgency * 0.9);
            }
          }
        }
      }
      communityProjects.update(dt, elapsed, dayCycle.getTimeOfDay() === 'twilight');
      merchantBoat.update(elapsed, dayCycle.getTimeOfDay() === 'twilight');
      landmarks600.update(dt, dayCycle.getTimeOfDay() === 'twilight');
      const mState = monsters.update(dt, elapsed, controller.position, modalPaused || introSystem.isActive);
      if (mState.fainted) {
        const fw = terrain.gridToWorld(layout.fountainTile.gx, layout.fountainTile.gz + 2);
        controller.setPosition(fw.wx, fw.wz);
        hud.showToast('💫 You rested up at Town Clinic! Hearts restored.', 3400);
      } else if (mState.bumped) {
        audio.playTill();
        hud.showToast(`Ouch! Hearts left: ${monsters.playerHearts}/3`, 1600);
      }
      if (introSystem.isActive) {
        introSystem.update(dt, camera, controller.position);
      } else {
        const gpOrder: ToolId[] = ['hoe', 'water', 'seeds', 'hand', 'decor', 'rod', 'pickaxe', 'machine', 'net'];
        gamepad.poll({
          onMove: (x, z, sprint) => controller.setTouchInput(x, z, sprint),
          onInteract: () => { if (!modalPaused) interact(true); },
          onTool: () => { if (!modalPaused) performAction(); },
          onCycleHotbar: (d) => {
            const idx = (gpOrder.indexOf(activeTool) + d + gpOrder.length) % gpOrder.length;
            selectTool(gpOrder[idx]);
          },
          onBackOrSprint: () => {
            const open = getOpenModalEntry();
            if (open) open.close();
          },
          onJournal: () => {
            if (journalModal.isOpen) journalModal.close();
            else openJournal();
          },
          onPause: () => pause(),
        });
      }
      for (const id of ALL_NPC_IDS) questReadyScratch[id] = quests.canComplete(id, inventory);
      npcs.update(dt, controller.position, questReadyScratch, modalPaused, dayCycle.getTimeOfDay(), props.getCampfireWorldPos());
      fishing.update(dt, playerModel.getRodTipWorldPos());

      // Update 128x128 corner minimap (~15 FPS throttled)
      const pGrid = terrain.worldToGrid(controller.position.x, controller.position.z);
      const npcStates = npcs.getAllNpcStates();
      npcDotsScratch.length = npcStates.length;
      for (let i = 0; i < npcStates.length; i++) {
        const n = npcStates[i];
        const ng = terrain.worldToGrid(n.pos.x, n.pos.z);
        if (!npcDotsScratch[i]) npcDotsScratch[i] = { id: n.id, gx: ng.gx, gz: ng.gz };
        else {
          npcDotsScratch[i].id = n.id;
          npcDotsScratch[i].gx = ng.gx;
          npcDotsScratch[i].gz = ng.gz;
        }
      }
      minimap.update(
        performance.now(),
        false,
        pGrid,
        controller.facingAngle,
        mapLandmarks,
        npcDotsScratch,
      );
    } else if (sceneMode === 'cave') {
      automation.hideAllBubbles();
      caveScene.update(elapsed);
      mining.update(dt, elapsed);
      fishing.update(dt, playerModel.getRodTipWorldPos());
      minimap.update(performance.now(), true, zeroGrid, 0, mapLandmarks, emptyNpcDots);
    } else if (sceneMode === 'museum') {
      automation.hideAllBubbles();
      museumScene.update(elapsed);
      minimap.update(performance.now(), true, zeroGrid, 0, mapLandmarks, emptyNpcDots);
    } else if (sceneMode === 'reef') {
      automation.hideAllBubbles();
      reefScene.update(dt, elapsed);
      fishing.update(dt, playerModel.getRodTipWorldPos());
      minimap.update(performance.now(), true, zeroGrid, 0, mapLandmarks, emptyNpcDots);
    } else if (sceneMode === 'skyIslet') {
      automation.hideAllBubbles();
      skyIsletScene.update(elapsed);
      minimap.update(performance.now(), true, zeroGrid, 0, mapLandmarks, emptyNpcDots);
    } else if (sceneMode === 'library' || sceneMode === 'school' || sceneMode === 'bakery') {
      automation.hideAllBubbles();
      minimap.update(performance.now(), true, zeroGrid, 0, mapLandmarks, emptyNpcDots);
    } else {
      automation.hideAllBubbles();
      minimap.update(performance.now(), true, zeroGrid, 0, mapLandmarks, emptyNpcDots);
      interiorRoom.updateWindowTint(dayCycle.getWindowTintColor(), dayCycle.getTimeOfDay() === 'twilight');
      const t = controller.getTargetTile();
      const def = INDOOR_DEFS[interiorDecor.activeId];
      const canAffordOrOwn = (inventory.indoor[interiorDecor.activeId] ?? 0) > 0 || coins >= def.price;
      interiorDecor.update(elapsed, t.gx, t.gz, canAffordOrOwn);
    }

    // Ambient seasonal & weather particles (automatically hidden & paused indoors/in cave)
    if (wardrobeModal.isOpen && characterPreview) {
      characterPreview.renderIfActive(renderer, dt);
    }
    seasonSystem.update(dt, elapsed, controller.position, dayCycle.getTimeOfDay(), !settings.particles || sceneMode !== 'outdoor');
    weatherSystem.update(dt, controller.position, season, !settings.particles || sceneMode !== 'outdoor');

    const targetEval = evaluateTarget();
    const canShowTileBox =
      !modalPaused &&
      activeTool !== 'hand' &&
      isToolAllowedInZone(activeTool, zoneSystem.currentZone.id) &&
      targetEval.tone === 'action' &&
      (sceneMode === 'outdoor' || sceneMode === 'cave' || sceneMode === 'reef');
    const showSelector = canShowTileBox;
    selector.group.visible = showSelector;
    if (showSelector && sceneMode === 'outdoor') {
      const t = controller.getTargetTile();
      const extras =
        (activeTool === 'hoe' && toolTiers.hoe === 'copper' && isInsideFarmPlot(t.gx, t.gz)) ||
        (activeTool === 'water' && toolTiers.water === 'copper')
          ? getLineTiles(t, 3).slice(1)
          : [];
      selector.update(t, targetEval.tone, elapsed, extras);
    } else if (showSelector && sceneMode === 'cave') {
      const t = controller.getTargetTile();
      selector.update(t, targetEval.tone, elapsed, [], (gx, gz) => {
        if (!caveScene.inBounds(gx, gz)) return { wx: 0, wz: 0, y: 0, valid: false };
        const cw = caveScene.gridToWorld(gx, gz);
        return { wx: cw.wx, wz: cw.wz, y: 0.045, valid: true };
      });
    } else if (showSelector && sceneMode === 'reef') {
      const t = controller.getTargetTile();
      selector.update(t, targetEval.tone, elapsed, [], (gx, gz) => {
        if (!reefScene.inBounds(gx, gz)) return { wx: 0, wz: 0, y: 0, valid: false };
        const rw = reefScene.gridToWorld(gx, gz);
        return { wx: rw.wx, wz: rw.wz, y: reefScene.isWaterTile(gx, gz) ? -0.02 : 0.24, valid: true };
      });
    }
    hud.setActionPrompt(modalPaused ? null : targetEval.prompt);
    touchControls.updateInteractPrompt(modalPaused ? null : targetEval.prompt);
    touchControls.updateTool(
      activeTool,
      sceneMode !== 'interior' && fishing.phase !== 'idle',
      !isToolAllowedInZone(activeTool, zoneSystem.currentZone.id),
    );
    const smartMode: SmartContextMode = sceneMode === 'interior'
      ? 'decor'
      : zoneSystem.currentZone.id === 'farm' && (activeTool === 'seeds' || activeTool === 'decor' || activeTool === 'machine')
        ? 'next'
        : 'wave';
    touchControls.updateSmartContext(smartMode);
    touchControls.updateQuickSnack(countQuickSnacks(), energy >= MAX_ENERGY);

    const curTime = dayCycle.displayTime();
    const contestSec = festival.contestActive ? Math.ceil(festival.contestTimeLeft) : -1;
    if (curTime !== lastTimeLabel || contestSec !== lastContestSec) {
      lastTimeLabel = curTime;
      lastContestSec = contestSec;
      refreshUI();
    }


  }

  return {
    frame, camera, scene, save: persistState, sun: dayCycle.sunLight,
    isTwilight: () => dayCycle.getTimeOfDay() === 'twilight',
    configure() {
      const preset = QUALITY_PRESETS[settings.quality];
      controller.zoomSensitivity = settings.zoom / 100;
      hud.setMuted(settings.muted);
      dayCycle.setQualityTuning(preset.shadowFrustum, preset.fogBoost);
      terrain.setQuality(preset.chunkViewDist, preset.particleScale);
      weatherSystem.setParticleScale(preset.particleScale);
      seasonSystem.setParticleScale(preset.particleScale);
      particles.setParticleScale(preset.particleScale);
      if (!settings.particles) weatherSystem.group.visible = seasonSystem.group.visible = false;
    },
    setPaused(value: boolean) {
      paused = value;
      controller.inputBlocked = value || isAnyModalOpen() || fishing.phase !== 'idle';
      controller.clearKeys();
      touchControls.setModalHidden(value || isAnyModalOpen());
    },
    dispose() {
      lifetime.abort();
      touchControls.dispose();
      modalObserver.disconnect();
      audio.updateAmbience(false, false);
      if (import.meta.env.DEV) {
        Reflect.deleteProperty(window, '__COZY_GAME__');
        Reflect.deleteProperty(window, 'scene');
      }
      scene.traverse(object => {
        if (object instanceof THREE.InstancedMesh) object.dispose();
        if (object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Points) {
          object.geometry.dispose();
        }
        if ('material' in object) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          for (const material of materials) {
            if (!material.map?.userData.shared) material.map?.dispose();
            material.dispose();
          }
        }
        if (object instanceof THREE.Light) object.dispose();
      });
      uiRoot.replaceChildren();
      floatingLayer.replaceChildren();
    },
  };
}
