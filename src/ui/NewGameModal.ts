import {
  createDefaultAppearance,
  type HairStyle,
  type HatId,
  type IslandArchetype,
  type MapSize,
  type PlayerAppearance,
} from '../types';
import type { CharacterPreview } from '../player/CharacterPreview';
import { listSlots, type SlotFile } from '../systems/SaveSystem';
import type { NewFarm, Start } from './SaveSlotsModal';

export const SKIN_SWATCHES = ['#ffdfc4', '#f6cdb0', '#e5b18c', '#c68a63', '#9d6644', '#6d442b'];
export const HAIR_SWATCHES = ['#6b442a', '#2b211a', '#d99b38', '#c95f4a', '#e88fb5', '#7b61b8', '#4b6e8a', '#e8dfd1'];
export const SHIRT_SWATCHES = ['#fff5e4', '#ff9eb5', '#8fd694', '#7cc7eb', '#ffd966', '#d6b4f0', '#f4a261', '#7eb09b'];
export const PANTS_SWATCHES = ['#6ea6d4', '#5c4b40', '#4f8254', '#a85b6a', '#3b4a6b', '#b88f5c'];
export const HAIR_STYLES: { id: HairStyle; label: string }[] = [
  { id: 'short', label: 'Short' },
  { id: 'bob', label: 'Bob' },
  { id: 'ponytail', label: 'Ponytail' },
  { id: 'curly', label: 'Curly' },
];
export const STARTER_HAT_OPTIONS: { id: HatId; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'sunHat', label: 'Sun Hat' },
  { id: 'strawHat', label: 'Straw Hat' },
  { id: 'frogHood', label: 'Frog Hood' },
  { id: 'cozyBeanie', label: 'Beanie' },
];

const MAP_SIZES: { value: MapSize; label: string; desc: string }[] = [
  { value: 128, label: '128×128', desc: 'Cozy' },
  { value: 224, label: '224×224', desc: 'Grand' },
  { value: 300, label: '300×300', desc: 'Vast' },
];

const ARCHETYPES: { value: IslandArchetype; icon: string; label: string }[] = [
  { value: 'classic', icon: '🌿', label: 'Sunleaf Classic' },
  { value: 'archipelago', icon: '🏝️', label: 'Tropical Archipelago' },
  { value: 'highland', icon: '⛰️', label: 'Highland Valley' },
  { value: 'riverlands', icon: '🌸', label: 'Blossom Riverlands' },
];

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

export function randomizeAppearance(): PlayerAppearance {
  return {
    skinTone: pick(SKIN_SWATCHES),
    hairStyle: pick(HAIR_STYLES).id,
    hairColor: pick(HAIR_SWATCHES),
    shirtColor: pick(SHIRT_SWATCHES),
    pantsColor: pick(PANTS_SWATCHES),
    hat: pick(STARTER_HAT_OPTIONS).id,
  };
}

function replaceAllowed(file: SlotFile): boolean {
  return (
    file.raw === null ||
    window.confirm(`Replace Slot ${file.slot} (${file.data?.farmName ?? 'unreadable save'})? This cannot be undone.`)
  );
}

export function setupNewGame(
  root: HTMLElement,
  start: Start,
  preview: CharacterPreview,
  selected?: SlotFile,
): void {
  const files = listSlots();
  const first = selected ?? files.find((f) => f.raw === null) ?? files[0];
  let appearance: PlayerAppearance = createDefaultAppearance();
  let mapSize: MapSize = 128;
  let archetype: IslandArchetype = 'classic';

  root.innerHTML = `
    <form class="creator-grid">
      <div class="creator-preview-pane">
        <canvas class="creator-canvas" width="240" height="270" aria-label="Live 3D character preview. Drag to spin."></canvas>
        <div class="creator-hint">Drag or swipe to spin 360°</div>
        <button type="button" class="creator-random-btn" id="creator-random">🎲 Randomize</button>
        <div class="creator-world-badge" id="creator-world-badge">128×128 Cozy • Sunleaf Classic</div>
      </div>
      <div class="creator-controls-pane">
        <div class="creator-row-2">
          <label>Player Name<input required name="player" maxlength="20" value="Farmer"></label>
          <label>Farm Name<input required name="farm" maxlength="32" value="Sunnybrook Farm"></label>
        </div>
        <div class="creator-group"><span class="creator-label">Skin Tone</span><div class="swatch-row" data-group="skinTone"></div></div>
        <div class="creator-group"><span class="creator-label">Hair Style</span><div class="pill-row" data-group="hairStyle"></div></div>
        <div class="creator-group"><span class="creator-label">Hair Color</span><div class="swatch-row" data-group="hairColor"></div></div>
        <div class="creator-group"><span class="creator-label">Shirt Color</span><div class="swatch-row" data-group="shirtColor"></div></div>
        <div class="creator-group"><span class="creator-label">Pants / Overalls</span><div class="swatch-row" data-group="pantsColor"></div></div>
        <div class="creator-group"><span class="creator-label">Starter Hat</span><div class="pill-row" data-group="hat"></div></div>
        <div class="creator-group">
          <span class="creator-label">World Size</span>
          <div class="pill-row">${MAP_SIZES.map(
            (m) => `<button type="button" class="pill-btn${m.value === mapSize ? ' active' : ''}" data-size="${m.value}">${m.label} <small>${m.desc}</small></button>`,
          ).join('')}</div>
        </div>
        <div class="creator-group">
          <span class="creator-label">Island Type</span>
          <div class="archetype-grid">${ARCHETYPES.map(
            (a) => `<button type="button" class="arch-btn${a.value === archetype ? ' active' : ''}" data-arch="${a.value}">${a.icon} ${a.label}</button>`,
          ).join('')}</div>
        </div>
        <fieldset class="slot-picker"><legend>Save slot</legend>${files
          .map(
            (f) =>
              `<label><input type="radio" name="slot" value="${f.slot}" ${first.slot === f.slot ? 'checked' : ''}>Slot ${f.slot}<small>${f.data?.farmName ?? (f.raw === null ? 'Empty' : 'Unreadable')}</small></label>`,
          )
          .join('')}</fieldset>
        <button class="primary creator-start-btn" type="submit">Start Farm</button>
      </div>
    </form>
  `;

  const previewCanvas = root.querySelector<HTMLCanvasElement>('.creator-canvas')!;
  const badgeEl = root.querySelector<HTMLElement>('#creator-world-badge')!;
  preview.attach(previewCanvas, appearance);

  const updateBadge = () => {
    const sz = MAP_SIZES.find((m) => m.value === mapSize)!;
    const ar = ARCHETYPES.find((a) => a.value === archetype)!;
    badgeEl.textContent = `${sz.label} ${sz.desc} • ${ar.label}`;
  };

  const renderSwatches = (key: 'skinTone' | 'hairColor' | 'shirtColor' | 'pantsColor', list: string[]) => {
    const row = root.querySelector<HTMLElement>(`[data-group="${key}"]`)!;
    row.innerHTML = '';
    const activeHex = (appearance[key] ?? '').toLowerCase();
    for (const hex of list) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `swatch-dot${hex.toLowerCase() === activeHex ? ' active' : ''}`;
      btn.style.background = hex;
      btn.setAttribute('aria-label', `${key} ${hex}`);
      btn.onclick = () => {
        appearance = { ...appearance, [key]: hex };
        preview.setAppearance(appearance, true);
        renderSwatches(key, list);
      };
      row.appendChild(btn);
    }
  };

  const renderHairPills = () => {
    const row = root.querySelector<HTMLElement>('[data-group="hairStyle"]')!;
    row.innerHTML = '';
    for (const h of HAIR_STYLES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pill-btn${(appearance.hairStyle ?? 'short') === h.id ? ' active' : ''}`;
      btn.textContent = h.label;
      btn.onclick = () => {
        appearance = { ...appearance, hairStyle: h.id };
        preview.setAppearance(appearance, true);
        renderHairPills();
      };
      row.appendChild(btn);
    }
  };

  const renderHatPills = () => {
    const row = root.querySelector<HTMLElement>('[data-group="hat"]')!;
    row.innerHTML = '';
    for (const h of STARTER_HAT_OPTIONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pill-btn${appearance.hat === h.id ? ' active' : ''}`;
      btn.textContent = h.label;
      btn.onclick = () => {
        appearance = { ...appearance, hat: h.id };
        preview.setAppearance(appearance, true);
        renderHatPills();
      };
      row.appendChild(btn);
    }
  };

  const syncAllAppearanceUI = () => {
    renderSwatches('skinTone', SKIN_SWATCHES);
    renderHairPills();
    renderSwatches('hairColor', HAIR_SWATCHES);
    renderSwatches('shirtColor', SHIRT_SWATCHES);
    renderSwatches('pantsColor', PANTS_SWATCHES);
    renderHatPills();
  };
  syncAllAppearanceUI();

  root.querySelector<HTMLButtonElement>('#creator-random')!.onclick = () => {
    appearance = randomizeAppearance();
    preview.setAppearance(appearance, true);
    syncAllAppearanceUI();
  };

  root.querySelectorAll<HTMLButtonElement>('[data-size]').forEach((btn) => {
    btn.onclick = () => {
      mapSize = Number(btn.dataset.size) as MapSize;
      root.querySelectorAll<HTMLButtonElement>('[data-size]').forEach((b) =>
        b.classList.toggle('active', Number(b.dataset.size) === mapSize),
      );
      updateBadge();
    };
  });

  root.querySelectorAll<HTMLButtonElement>('[data-arch]').forEach((btn) => {
    btn.onclick = () => {
      archetype = btn.dataset.arch as IslandArchetype;
      root.querySelectorAll<HTMLButtonElement>('[data-arch]').forEach((b) =>
        b.classList.toggle('active', b.dataset.arch === archetype),
      );
      updateBadge();
    };
  });

  root.querySelector('form')!.onsubmit = (e) => {
    e.preventDefault();
    const values = new FormData(e.target as HTMLFormElement);
    const playerName = String(values.get('player')).trim();
    const farmName = String(values.get('farm')).trim();
    if (!playerName || !farmName || /[<>]/.test(playerName + farmName)) {
      alert('Enter both names without angle brackets.');
      return;
    }
    const file = files[Number(values.get('slot')) - 1];
    if (replaceAllowed(file)) {
      preview.detach();
      const setup: NewFarm = { playerName, farmName, appearance: { ...appearance }, mapSize, archetype };
      start(file, setup);
    }
  };
}
