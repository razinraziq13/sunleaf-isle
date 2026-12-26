import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
after(() => server.close());
const { defaults, readSettings, storeSettings } = await server.ssrLoadModule('/src/systems/SettingsSystem.ts');
const { readSlot, writeSlot, parseSave, migrateLegacy } = await server.ssrLoadModule('/src/systems/SaveSystem.ts');
const { ReefIslandScene } = await server.ssrLoadModule('/src/world/ReefIslandScene.ts');
const { DayCycleSystem } = await server.ssrLoadModule('/src/systems/DayCycleSystem.ts');
const { AutomationSystem } = await server.ssrLoadModule('/src/systems/AutomationSystem.ts');
const { depositInventory, computeShippingPayout } = await server.ssrLoadModule('/src/systems/ShopSystem.ts');

const { generateIsland, isInsideGreenhouse } = await server.ssrLoadModule('/src/world/IslandGenerator.ts');

for (const size of [128, 224, 300]) {
  for (const kind of ['classic', 'highland', 'riverlands', 'archipelago']) {
    test(`${kind} ${size} has a navigable harbour, aligned buildings and clear paths`, () => {
      const l = generateIsland(size, kind);
      const { grid, pierRect: pier, walkability, greenhouseBounds: house } = l;
      const offset = (size - 128) / 2;
      assert.equal(l.coreOffset, offset);
      assert.deepEqual(l.mailboxTile, { gx: 25 + offset, gz: 54 + offset });
      assert.ok(isInsideGreenhouse(house.x0, house.z0) && isInsideGreenhouse(house.x1, house.z1));
      assert.equal(house.x0, 38 + offset);
      assert.equal(house.z0, 49 + offset);
      assert.equal(l.fastTravelSignposts.length, size === 128 ? 4 : 6);
      assert.deepEqual(walkability.unreachableTargets, []);
      assert.ok(walkability.reachableCount > size * size / 3);
      for (let z = pier.z0; z <= pier.z1; z++) {
        assert.equal(grid[z][pier.x0 - 1].type, 'water');
        assert.equal(grid[z][pier.x1 + 1].type, 'water');
        for (let x = pier.x0; x <= pier.x1; x++) assert.equal(grid[z][x].type, 'bridge');
      }
      assert.equal(l.pierBoatTile.gz, pier.z1 + 1);
      for (let z = pier.z1 + 1; z < size; z++) assert.equal(grid[z][l.pierBoatTile.gx].type, 'water');
      const occupied = new Set();
      for (const [name, tiles] of Object.entries(l)) {
        if (!/Tiles?$/.test(name) || name === 'pierBoatTile') continue;
        for (const tile of [tiles].flat()) {
          const { gx, gz } = tile;
          const cell = grid[gz][gx];
          const key = gx + ',' + gz;
          assert.ok(!occupied.has(key), name + ' overlaps at ' + key);
          occupied.add(key);
          assert.ok(['grass', 'dirt', 'sand'].includes(cell.type), name + ' on ' + cell.type);
          if (name === 'flowerTiles' || name === 'treeTiles') {
            assert.ok(!cell.noProp);
            assert.ok(cell.type === 'grass' || (kind === 'archipelago' && name === 'treeTiles' && cell.type === 'sand'));
          }
        }
      }
    });
  }
}

const values = new Map();
const storage = {
  getItem: key => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, value),
  removeItem: key => values.delete(key),
};
Object.defineProperty(globalThis, 'localStorage', { value: storage });
const legacy = 'cozy_isle_save_v1';
const original = JSON.stringify({ version: 10, day: 4, inventory: { wood: 7 } });

test('legacy migration verifies the copy, retries safely and never overwrites Slot 1', t => {
  values.clear();
  values.set(legacy, original);
  const fail = t.mock.method(storage, 'setItem', () => { throw Error('quota'); });
  assert.throws(migrateLegacy);
  fail.mock.restore();
  assert.equal(values.get(legacy), original);
  values.set('slot_1', 'occupied');
  assert.throws(migrateLegacy);
  assert.equal(values.get('slot_1'), 'occupied');
  assert.equal(values.get(legacy), original);
  values.delete('slot_1');
  migrateLegacy();
  migrateLegacy();
  assert.equal(values.get('slot_1'), original);
  assert.equal(values.has(legacy), false);
  assert.equal(JSON.parse(values.get('cozy_game_slots'))[1].day, 4);
});

test('invalid and future files remain untouched and cannot be imported', () => {
  for (const value of ['', '{', '{"version":12,"day":1,"inventory":{}}', '{"version":11,"day":1}']) {
    values.set(legacy, value);
    assert.throws(migrateLegacy);
    assert.equal(parseSave(value), undefined);
    assert.equal(values.get(legacy), value);
  }
});

test('slot writes, exports, stale tabs and deletion are isolated', t => {
  values.clear();
  values.set('slot_1', original);
  const slot = readSlot(2);
  const stale = readSlot(2);
  const farm = { ...readSlot(1).data, coins: 345, playerName: 'Ada', farmName: 'Hill Farm', playtime: 90 };
  const fail = t.mock.method(storage, 'setItem', () => { throw Error('quota'); });
  assert.equal(writeSlot(slot, farm), false);
  fail.mock.restore();
  assert.ok(writeSlot(slot, farm));
  assert.equal(writeSlot(stale, farm), false);
  assert.equal(writeSlot(stale, null), false);
  assert.deepEqual(parseSave(slot.raw), farm);
  assert.equal(readSlot(1).raw, original);
  assert.ok(writeSlot(readSlot(3), parseSave(slot.raw)));
  assert.ok(writeSlot(slot, null));
  assert.equal(readSlot(2).raw, null);
  assert.equal(readSlot(3).data.farmName, 'Hill Farm');
  assert.equal(readSlot(1).raw, original);
});

test('settings survive reload separately from saves and ignore invalid values', () => {
  values.clear();
  assert.ok(storeSettings({ ...defaults, master: 42, minimap: false, shadows: 'Medium' }));
  assert.equal(readSettings().master, 42);
  assert.equal(readSettings().minimap, false);
  assert.equal(readSettings().shadows, 'Medium');
  values.set('cozy_game_settings', '{"master":999,"shadows":"unknown","zoom":0}');
  assert.deepEqual(readSettings(), defaults);
});

test('legacy saves migrate, time and both reef harvests survive reload until morning', () => {
  const state = parseSave(original);
  assert.equal(state.inventory.wood, 7);
  assert.equal(state.dayProgress, 0);
  const clock = new DayCycleSystem(new Scene());
  clock.setProgress(0.75);
  // The Node runner has no canvas. Browser checks cover the painted reef surfaces.
  const ctx = {
    fillRect() {}, clearRect() {}, ellipse() {}, beginPath() {}, closePath() {},
    fill() {}, stroke() {}, lineTo() {}, moveTo() {},
    createRadialGradient: () => ({ addColorStop() {} }),
  };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  const reef = new ReefIslandScene();
  const shell = { x: reef.gridToWorld(8, 15).wx, z: reef.gridToWorld(8, 15).wz };
  const palm = { x: reef.gridToWorld(11, 11).wx, z: reef.gridToWorld(11, 11).wz };
  assert.ok(reef.collectNearestPearl(shell));
  assert.ok(reef.shakeNearestPalm(palm));
  assert.ok(writeSlot(readSlot(1), { ...state, reefHarvest: reef.serializeHarvest(), dayProgress: clock.progress }));
  const saved = readSlot(1).data;
  const restored = new ReefIslandScene();
  restored.resetDailySpawns(saved.reefHarvest);
  clock.setProgress(saved.dayProgress);
  assert.equal(clock.getTimeOfDay(), 'golden');
  assert.equal(restored.collectNearestPearl(shell), null);
  assert.equal(restored.shakeNearestPalm(palm), null);
  restored.resetDailySpawns();
  assert.ok(restored.collectNearestPearl(shell));
  assert.ok(restored.shakeNearestPalm(palm));
});

test('working and ready machines keep their products, including automatic bee houses', () => {
  globalThis.document = { createElement: () => ({ remove() {}, classList: { remove() {} } }) };
  const terrain = { getCell: () => ({}), gridToWorld: () => ({ wx: 0, wz: 0 }), getSurfaceY: () => 0 };
  const machines = new AutomationSystem(terrain, null, { appendChild() {} });
  const advance = () => machines.advanceMorning(terrain, { getDecor: () => null }, {});
  machines.placeMachine(1, 1, 'mayoMaker');
  machines.placeMachine(2, 1, 'beeHouse');
  assert.ok(machines.startProcessing(1, 1, 'artisanMayo'));
  assert.equal(machines.removeMachine(1, 1), 'busy');
  advance();
  assert.equal(machines.removeMachine(1, 1), 'busy');
  assert.equal(machines.collectProduct(1, 1).product, 'artisanMayo');
  assert.equal(machines.removeMachine(1, 1), 'mayoMaker');
  assert.equal(machines.removeMachine(2, 1), 'busy');
  advance();
  assert.equal(machines.removeMachine(2, 1), 'busy');
  assert.equal(machines.collectProduct(2, 1).product, 'goldenHoney');
  assert.equal(machines.removeMachine(2, 1), 'beeHouse');
});

test('shipping transfers each sellable item once and keeps seeds', () => {
  const raw = JSON.stringify({ version: 1, day: 2, turnips: 2, seeds: 3, shippingBinTurnips: 1 });
  const { inventory } = parseSave(raw);
  inventory.curiosities.pearlShell = 1;
  depositInventory(inventory);
  depositInventory(inventory);
  assert.equal(inventory.seeds.turnip, 3);
  assert.equal(inventory.crops.turnip, 0);
  assert.equal(computeShippingPayout(inventory.shippingBin).totalItems, 4);
});

test('sky follows the day clock, hides indoors and restores the night on exit', () => {
  const scene = new Scene();
  const day = new DayCycleSystem(scene);
  const dome = scene.children.find(o => o.material?.uniforms?.horizon);
  assert.equal(day.displayTime(), 'morning');
  assert.equal(day.advanceTimePhase(), 'afternoon');
  assert.equal(day.advanceTimePhase(), 'golden');
  assert.equal(day.advanceTimePhase(), 'twilight');
  assert.equal(day.advanceTimePhase(), 'night');
  assert.equal(dome.material.uniforms.night.value, 1);
  assert.ok(scene.fog.color.equals(dome.material.uniforms.horizon.value));
  day.setOutdoorLightsEnabled(false);
  assert.equal(dome.visible, false);
  day.setOutdoorLightsEnabled(true);
  assert.equal(dome.visible, true);
  assert.equal(day.advanceTimePhase(), 'morning');
});
