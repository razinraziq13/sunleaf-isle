import type { HairStyle, HatId, PlayerAppearance } from '../types';
import type { CharacterPreview } from '../player/CharacterPreview';
import {
  HAIR_STYLES,
  HAIR_SWATCHES,
  PANTS_SWATCHES,
  randomizeAppearance,
  SHIRT_SWATCHES,
  SKIN_SWATCHES,
} from './NewGameModal';

const HAT_META: { id: HatId; label: string; unlockHint: string }[] = [
  { id: 'none', label: 'No Hat', unlockHint: 'Starter' },
  { id: 'sunHat', label: 'Sun Hat', unlockHint: 'Starter' },
  { id: 'strawHat', label: 'Straw Hat', unlockHint: 'Starter' },
  { id: 'frogHood', label: 'Frog Hood', unlockHint: 'Starter' },
  { id: 'cozyBeanie', label: 'Cozy Beanie', unlockHint: 'Starter' },
  { id: 'flowerCrown', label: 'Flower Crown', unlockHint: 'Spring Fair' },
  { id: 'explorerHat', label: 'Explorer Hat', unlockHint: 'Summer Luau' },
  { id: 'pumpkinBeret', label: 'Pumpkin Beret', unlockHint: 'Autumn Market' },
];

export class WardrobeModal {
  private readonly backdrop: HTMLElement;
  private readonly bodyEl: HTMLElement;
  private readonly previewCanvas: HTMLCanvasElement;
  public isOpen = false;

  constructor(
    root: HTMLElement,
    private readonly preview: CharacterPreview,
    private readonly callbacks: {
      onChange: (next: PlayerAppearance) => void;
      onPaintChange?: (roof: string, wall: string) => void;
      onClose: () => void;
    },
  ) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'wardrobe-modal';
    this.backdrop.innerHTML = `
      <div class="shop-card" role="dialog" aria-modal="true" aria-labelledby="wardrobe-title" style="max-width:740px;">
        <div class="shop-header">
          <div>
            <h2 class="shop-title" id="wardrobe-title">Wardrobe Mirror</h2>
            <p class="shop-subtitle">Customize your look & unlocked festival hats</p>
          </div>
          <button type="button" class="icon-btn" id="wardrobe-close-btn" aria-label="Close wardrobe">✕</button>
        </div>
        <div class="creator-grid" style="padding:10px 14px 14px;">
          <div class="creator-preview-pane">
            <canvas class="creator-canvas" width="210" height="236" aria-label="Live 3D character preview. Drag to spin."></canvas>
            <div class="creator-hint">Drag to spin 360°</div>
            <button type="button" class="btn btn-secondary" id="wardrobe-random-btn" style="width:100%;">🎲 Randomize</button>
          </div>
          <div class="backpack-body" id="wardrobe-body" style="padding:0;max-height:58vh;overflow:auto;"></div>
        </div>
      </div>
    `;
    root.appendChild(this.backdrop);
    this.bodyEl = this.backdrop.querySelector('#wardrobe-body')!;
    this.previewCanvas = this.backdrop.querySelector<HTMLCanvasElement>('.creator-canvas')!;

    this.backdrop.querySelector('#wardrobe-close-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onClose();
    });
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.callbacks.onClose();
    });
  }

  private cottageTier: 1 | 2 | 3 = 1;
  private cottagePaint = { roofColor: '#c95f4a', wallColor: '#f6e7c8' };

  public open(current: PlayerAppearance, unlockedHats: Set<HatId>, tier: 1 | 2 | 3 = 1, paint?: { roofColor: string; wallColor: string }): void {
    this.isOpen = true;
    this.cottageTier = tier;
    if (paint) this.cottagePaint = { ...paint };
    this.preview.attach(this.previewCanvas, current);
    this.render(current, unlockedHats);
    this.backdrop.classList.add('open');
  }

  public render(current: PlayerAppearance, unlockedHats: Set<HatId>): void {
    this.bodyEl.innerHTML = '';

    const randomBtn = this.backdrop.querySelector<HTMLButtonElement>('#wardrobe-random-btn');
    if (randomBtn) {
      randomBtn.onclick = (e) => {
        e.stopPropagation();
        const rand = randomizeAppearance();
        const next: PlayerAppearance = {
          ...rand,
          hat: unlockedHats.has(rand.hat) ? rand.hat : 'sunHat',
        };
        this.preview.setAppearance(next, true);
        this.callbacks.onChange(next);
        this.render(next, unlockedHats);
      };
    }

    const makeColorRow = (title: string, swatches: string[], selected: string, onPick: (hex: string) => void) => {
      const wrap = document.createElement('div');
      wrap.className = 'backpack-section';
      wrap.innerHTML = `<div class="backpack-heading">${title}</div>`;
      const row = document.createElement('div');
      row.style.display = 'flex';
      row.style.gap = '8px';
      row.style.flexWrap = 'wrap';
      for (const hex of swatches) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.style.width = '30px';
        btn.style.height = '30px';
        btn.style.borderRadius = '50%';
        btn.style.background = hex;
        btn.style.border = hex.toLowerCase() === selected.toLowerCase() ? '4px solid #3f6d34' : '2px solid #d9c9b0';
        btn.style.cursor = 'pointer';
        btn.setAttribute('aria-label', `${title} ${hex}`);
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          onPick(hex);
        });
        row.appendChild(btn);
      }
      wrap.appendChild(row);
      this.bodyEl.appendChild(wrap);
    };

    makeColorRow('Skin Tone', SKIN_SWATCHES, current.skinTone ?? '#ffdfc4', (hex) => {
      const next = { ...current, skinTone: hex };
      this.preview.setAppearance(next, true);
      this.callbacks.onChange(next);
      this.render(next, unlockedHats);
    });

    const hairWrap = document.createElement('div');
    hairWrap.className = 'backpack-section';
    hairWrap.innerHTML = `<div class="backpack-heading">Hair Style</div>`;
    const hairRow = document.createElement('div');
    hairRow.style.display = 'flex';
    hairRow.style.gap = '6px';
    hairRow.style.flexWrap = 'wrap';
    for (const hs of HAIR_STYLES) {
      const active = (current.hairStyle ?? 'short') === hs.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `backpack-chip clickable`;
      btn.style.padding = '5px 10px';
      if (active) {
        btn.style.borderColor = '#4f883e';
        btn.style.background = '#e4f5dc';
      }
      btn.textContent = hs.label;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const next: PlayerAppearance = { ...current, hairStyle: hs.id as HairStyle };
        this.preview.setAppearance(next, true);
        this.callbacks.onChange(next);
        this.render(next, unlockedHats);
      });
      hairRow.appendChild(btn);
    }
    hairWrap.appendChild(hairRow);
    this.bodyEl.appendChild(hairWrap);

    makeColorRow('Hair Color', HAIR_SWATCHES, current.hairColor, (hex) => {
      const next = { ...current, hairColor: hex };
      this.preview.setAppearance(next, true);
      this.callbacks.onChange(next);
      this.render(next, unlockedHats);
    });
    makeColorRow('Shirt Color', SHIRT_SWATCHES, current.shirtColor, (hex) => {
      const next = { ...current, shirtColor: hex };
      this.preview.setAppearance(next, true);
      this.callbacks.onChange(next);
      this.render(next, unlockedHats);
    });
    makeColorRow('Pants / Overalls', PANTS_SWATCHES, current.pantsColor, (hex) => {
      const next = { ...current, pantsColor: hex };
      this.preview.setAppearance(next, true);
      this.callbacks.onChange(next);
      this.render(next, unlockedHats);
    });

    const hatWrap = document.createElement('div');
    hatWrap.className = 'backpack-section';
    hatWrap.innerHTML = `<div class="backpack-heading">Hats</div>`;
    const grid = document.createElement('div');
    grid.className = 'backpack-grid';
    for (const h of HAT_META) {
      const owned = unlockedHats.has(h.id) || h.unlockHint === 'Starter';
      const active = current.hat === h.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `backpack-chip${owned ? ' clickable' : ' empty'}`;
      if (active) {
        btn.style.borderColor = '#4f883e';
        btn.style.background = '#e4f5dc';
      }
      btn.disabled = !owned;
      btn.innerHTML = `<span class="bp-name">${h.label}</span><span class="bp-qty">${owned ? (active ? 'Equipped' : 'Wear') : h.unlockHint}</span>`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!owned) return;
        const next = { ...current, hat: h.id };
        this.preview.setAppearance(next, true);
        this.callbacks.onChange(next);
        this.render(next, unlockedHats);
      });
      grid.appendChild(btn);
    }
    hatWrap.appendChild(grid);
    this.bodyEl.appendChild(hatWrap);

    if (this.cottageTier >= 2 && this.callbacks.onPaintChange) {
      makeColorRow('Cottage Roof Paint', ['#c95f4a', '#4f8254', '#4b6e8a', '#b88f5c', '#7b61b8', '#e57551'], this.cottagePaint.roofColor, (hex) => {
        this.cottagePaint = { ...this.cottagePaint, roofColor: hex };
        this.callbacks.onPaintChange?.(this.cottagePaint.roofColor, this.cottagePaint.wallColor);
        this.render(current, unlockedHats);
      });
      makeColorRow('Cottage Wall Paint', ['#f6e7c8', '#fff5e4', '#e3f0e0', '#f5dde0', '#dbe8f4', '#efe0c0'], this.cottagePaint.wallColor, (hex) => {
        this.cottagePaint = { ...this.cottagePaint, wallColor: hex };
        this.callbacks.onPaintChange?.(this.cottagePaint.roofColor, this.cottagePaint.wallColor);
        this.render(current, unlockedHats);
      });
    }
  }

  public close(): void {
    this.isOpen = false;
    this.preview.detach();
    this.backdrop.classList.remove('open');
  }
}
