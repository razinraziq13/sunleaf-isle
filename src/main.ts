import { createRendering } from './core/Rendering';
import { detectPlatform, QUALITY_PRESETS } from './core/Platform';
import * as THREE from 'three';
import './style.css';
import type { GameState } from './core/GameState';
import { createGame } from './game';
import { AudioSystem } from './systems/AudioSystem';
import { DayCycleSystem } from './systems/DayCycleSystem';
import { migrateLegacy, type SlotFile } from './systems/SaveSystem';
import { readSettings, storeSettings, type Settings } from './systems/SettingsSystem';
import { MainMenu } from './ui/MainMenu';
import type { NewFarm } from './ui/SaveSlotsModal';
import { generateIsland } from './world/IslandGenerator';
import { TerrainGrid } from './world/TerrainGrid';
import { PropsManager } from './world/Props';

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas')!;
const platform = detectPlatform();
const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: platform.isMobile ? 'default' : 'high-performance' });
const settings = readSettings();
const initialPreset = QUALITY_PRESETS[settings.quality];
renderer.setPixelRatio(Math.min(window.devicePixelRatio, initialPreset.maxDpr));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = initialPreset.shadowMapSize > 0;
// r187 implements soft filtering in PCFShadowMap. PCFSoftShadowMap was removed.
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
const rendering = createRendering(renderer);
const fade = document.createElement('div');
fade.className = 'scene-fade';
fade.id = 'scene-fade';
document.body.append(fade);
const fpsEl = document.createElement('div');
fpsEl.className = 'fps-pill';
fpsEl.id = 'fps-counter';
fpsEl.hidden = !settings.showFps;
fpsEl.textContent = '-- FPS • -- draws';
document.body.append(fpsEl);
const audio = new AudioSystem();
const unlockAudio = () => audio.unlock();
window.addEventListener('touchstart', unlockAudio, { passive: true });
window.addEventListener('pointerdown', unlockAudio, { passive: true });
window.addEventListener('keydown', unlockAudio, { passive: true });

let state: GameState = 'TITLE';
let game: ReturnType<typeof createGame> | undefined;
let activeSlot = 0;
let transitioning = false;
function setState(next: GameState) {
  state = next;
  document.body.dataset.state = next;
  game?.setPaused(next !== 'PLAYING');
}

const island = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(41, 1, 0.2, 155);
const layout = generateIsland();
const terrain = new TerrainGrid(layout.grid);
const props = new PropsManager(terrain, layout);
island.add(terrain.group, props.group);
const sun = new DayCycleSystem(island, factor => props.setLanternGlow(factor));
const center = terrain.gridToWorld(69, 55);
const focus = new THREE.Vector3(center.wx, 1.5, center.wz);
sun.setProgress(0.36);
sun.followTarget(focus);
sun.sunLight.shadow.autoUpdate = false;
sun.sunLight.shadow.needsUpdate = true;
let orbit = 0;

function resize() {
  const preset = QUALITY_PRESETS[settings.quality];
  renderer.setPixelRatio(Math.min(devicePixelRatio, preset.maxDpr));
  renderer.setSize(innerWidth, innerHeight);
  rendering.resize();
  for (const view of [camera, game?.camera]) {
    if (!view) continue;
    view.aspect = innerWidth / innerHeight;
    view.updateProjectionMatrix();
  }
}
window.addEventListener('resize', resize);
resize();

function applySettings() {
  const preset = QUALITY_PRESETS[settings.quality];
  audio.setLevels(settings);
  const touchMode = platform.isTouchDevice || settings.forceTouch;
  document.body.classList.toggle('touch-mode', touchMode);
  document.body.classList.toggle('no-hints', !settings.hints);
  document.body.classList.toggle('no-map', !settings.minimap);
  fpsEl.hidden = !settings.showFps;

  const targetMaxDpr = Math.min(window.devicePixelRatio, preset.maxDpr);
  if (Math.abs(renderer.getPixelRatio() - targetMaxDpr) > 0.01) {
    renderer.setPixelRatio(targetMaxDpr);
    renderer.setSize(innerWidth, innerHeight);
  }
  rendering.setBloomEnabled(preset.bloom);
  rendering.resize();

  const shadowsOn = settings.shadows !== 'Off' && preset.shadowMapSize > 0;
  renderer.shadowMap.enabled = shadowsOn;
  const size = shadowsOn
    ? (preset.shadowMapSize > 0 ? Math.min(preset.shadowMapSize, settings.shadows === 'High' ? 2048 : 1024) : 1024)
    : 512;
  for (const light of [sun.sunLight, game?.sun]) {
    if (!light || light.shadow.mapSize.width === size) continue;
    light.shadow.mapSize.set(size, size);
    light.shadow.map?.dispose();
    light.shadow.map = null;
    light.shadow.needsUpdate = true;
  }
  sun.setQualityTuning(preset.shadowFrustum, preset.fogBoost);
  terrain.setQuality(preset.chunkViewDist, preset.particleScale);
  game?.configure();
  if (state === 'PAUSED' && game) rendering.draw(game.scene, game.camera);
}
function changeSettings(next: Settings) {
  Object.assign(settings, next);
  applySettings();
  return storeSettings(settings);
}

const menu = new MainMenu(start, settings, changeSettings);
setState('TITLE');
applySettings();
try {
  migrateLegacy();
  menu.show();
} catch (error) {
  menu.show(error instanceof Error ? error.message : 'Unable to migrate the original save.');
}

function start(file: SlotFile, setup?: NewFarm) {
  if (game || transitioning || (!setup && !file.data)) return;
  const lifetime = new AbortController();
  try {
    game = createGame(renderer, audio, file, setup, settings, changeSettings, pause, lifetime);
    activeSlot = file.slot;
    applySettings();
    if (!game.save()) throw Error('Could not save. Check browser storage and reopen the slot manager.');
    menu.close();
    setState('PLAYING');
    timer.reset();
    canvas.focus();
  } catch (error) {
    lifetime.abort();
    game?.dispose();
    game = undefined;
    document.getElementById('ui-root')!.replaceChildren();
    document.getElementById('floating-text-layer')!.replaceChildren();
    setState('TITLE');
    menu.show(error instanceof Error ? error.message : 'Could not open this farm.');
  }
}

function pause() {
  if (!game || state !== 'PLAYING') return;
  setState('PAUSED');
  menu.pause(activeSlot, {
    resume: () => {
      menu.close();
      setState('PLAYING');
      timer.reset();
      canvas.focus();
    },
    save: game.save,
    title: () => {
      transitioning = true;
      menu.close();
      fade.classList.add('active');
      setTimeout(() => {
        game?.dispose();
        game = undefined;
        setState('TITLE');
        menu.show();
        requestAnimationFrame(() => {
          fade.classList.remove('active');
          transitioning = false;
        });
      }, 360);
    },
  });
}

let windowBlurred = false;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (!transitioning) game?.save();
    audio.setBackgroundPaused(true);
  } else {
    audio.setBackgroundPaused(false);
    timer.reset();
  }
});
window.addEventListener('blur', () => {
  windowBlurred = true;
  audio.setBackgroundPaused(true);
});
window.addEventListener('focus', () => {
  windowBlurred = false;
  if (!document.hidden) {
    audio.setBackgroundPaused(false);
    timer.reset();
  }
});
window.addEventListener('pagehide', () => { if (!transitioning) game?.save(); });

// Keep the DOM at native resolution. Reduce only the 3D buffer after sustained slow frames.
let sampleTime = 0;
let frameCount = 0;
let fpsAccum = 0;
let fpsFrames = 0;
let lastPreview = 0;
function balanceResolution(seconds: number) {
  if (seconds > .15 || document.hidden) return;
  const preset = QUALITY_PRESETS[settings.quality];
  sampleTime += seconds;
  frameCount++;
  if (sampleTime < 1.25) return;
  const fps = frameCount / sampleTime;
  const ratio = renderer.getPixelRatio();
  if (fps < 55 && ratio > .68) {
    renderer.setPixelRatio(Math.max(.68, Math.min(preset.maxDpr, ratio * Math.min(.88, Math.sqrt(fps/63)))));
    rendering.resize();
  }
  sampleTime = frameCount = 0;
}
function updateFpsReadout(seconds: number) {
  if (!settings.showFps || seconds > 0.5) return;
  fpsAccum += seconds;
  fpsFrames++;
  if (fpsAccum >= 0.4) {
    const fps = Math.round(fpsFrames / fpsAccum);
    fpsEl.textContent = `${fps} FPS • ${renderer.info.render.calls} draws`;
    fpsAccum = 0;
    fpsFrames = 0;
  }
}
const timer = new THREE.Timer();
timer.connect(document);
renderer.setAnimationLoop(() => {
  if (document.hidden || windowBlurred) return;
  timer.update();
  const seconds = Math.max(timer.getDelta(), 0);
  const dt = Math.min(seconds, 0.1);
  if (state === 'TITLE') {
    orbit += Math.min(seconds, 0.5);
    const panelOpen = document.querySelector('dialog[open]');
    if (!panelOpen) balanceResolution(seconds);
    audio.updateMusic(dt, false);
    // The modal blurs the island. Limit background work while filling in forms.
    if (panelOpen && orbit - lastPreview < 0.15) return;
    lastPreview = orbit;
    const angle = orbit * 0.028 - 0.35;
    camera.position.set(focus.x + 29 * Math.sin(angle), 10.8, focus.z + 29 * Math.cos(angle));
    camera.lookAt(focus);
    terrain.update(orbit, focus);
    props.update(dt, orbit, focus);
    rendering.draw(island, camera);
    updateFpsReadout(seconds);
  } else if (state === 'PLAYING') {
    if (game) {
      balanceResolution(seconds);
      game.frame(dt, seconds);
      rendering.draw(game.scene, game.camera);
      updateFpsReadout(seconds);
    }
  } else {
    audio.updateMusic(dt, game?.isTwilight() ?? false);
  }
});
