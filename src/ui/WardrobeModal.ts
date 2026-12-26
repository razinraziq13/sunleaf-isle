import type { HatId, PlayerAppearance } from '../types';

const HAIR_SWATCHES = ['#6b442a', '#2b211a', '#d99b38', '#c95f4a', '#e88fb5', '#7b61b8'];
const SHIRT_SWATCHES = ['#fff5e4', '#ff9eb5', '#8fd694', '#7cc7eb', '#ffd966', '#d6b4f0'];
const PANTS_SWATCHES = ['#6ea6d4', '#5c4b40', '#4f8254', '#a85b6a', '#3b4a6b', '#b88f5c'];

const HAT_META: { id: HatId; label: string; unlockHint: string }[] = [
  { id: 'sunHat', label: 'Sun Hat', unlockHint: 'Starter' },
  { id: 'strawHat', label: 'Straw Hat', unlockHint: 'Starter' },
  { id: 'frogHood', label: 'Frog Hood', unlockHint: 'Starter' },
  { id: 'flowerCrown', label: 'Flower Crown', unlockHint: 'Spring Fair' },
  { id: 'explorerHat', label: 'Explorer Hat', unlockHint: 'Summer Luau' },
  { id: 'pumpkinBeret', label: 'Pumpkin Beret', unlockHint: 'Autumn Market' },
  { id: 'cozyBeanie', label: 'Cozy Beanie', unlockHint: 'Starlight Night' },
];

export class WardrobeModal {
  private readonly backdrop: HTMLElement;
  private readonly bodyEl: HTMLElement;
  public isOpen = false;

  constructor(
    root: HTMLElement,
    private readonly callbacks: {
      onChange: (next: PlayerAppearance) => void;
      onClose: () => void;
    },
  ) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'wardrobe-modal';
    this.backdrop.innerHTML = `
      <div class="shop-card" role="dialog" aria-modal="true" aria-labelledby="wardrobe-title">
        <div class="shop-header">
          <div>
            <h2 class="shop-title" id="wardrobe-title">Wardrobe Mirror</h2>
            <p class="shop-subtitle">Customize your outfit & unlocked festival hats</p>
          </div>
          <button type="button" class="icon-btn" id="wardrobe-close-btn" aria-label="Close wardrobe">✕</button>
        </div>
        <div class="backpack-body" id="wardrobe-body"></div>
      </div>
    `;
    root.appendChild(this.backdrop);
    this.bodyEl = this.backdrop.querySelector('#wardrobe-body')!;

    this.backdrop.querySelector('#wardrobe-close-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onClose();
    });
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.callbacks.onClose();
    });
  }

  public open(current: PlayerAppearance, unlockedHats: Set<HatId>): void {
    this.isOpen = true;
    this.render(current, unlockedHats);
    this.backdrop.classList.add('open');
  }

  public render(current: PlayerAppearance, unlockedHats: Set<HatId>): void {
    this.bodyEl.innerHTML = '';

    const makeColorRow = (title: string, swatches: string[], selected: string, onPick: (hex: string) => void) => {
      const wrap = document.createElement('div');
      wrap.className = 'backpack-section';
      wrap.innerHTML = `<div class="backpack-heading">${title}</div>`;
      const row = document.createElement('div');
      row.style.display = 'flex';
      row.style.gap = '10px';
      row.style.flexWrap = 'wrap';
      for (const hex of swatches) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.style.width = '36px';
        btn.style.height = '36px';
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

    makeColorRow('Hair Color', HAIR_SWATCHES, current.hairColor, (hex) => {
      const next = { ...current, hairColor: hex };
      this.callbacks.onChange(next);
      this.render(next, unlockedHats);
    });
    makeColorRow('Shirt Color', SHIRT_SWATCHES, current.shirtColor, (hex) => {
      const next = { ...current, shirtColor: hex };
      this.callbacks.onChange(next);
      this.render(next, unlockedHats);
    });
    makeColorRow('Pants / Overalls', PANTS_SWATCHES, current.pantsColor, (hex) => {
      const next = { ...current, pantsColor: hex };
      this.callbacks.onChange(next);
      this.render(next, unlockedHats);
    });

    const hatWrap = document.createElement('div');
    hatWrap.className = 'backpack-section';
    hatWrap.innerHTML = `<div class="backpack-heading">Hats</div>`;
    const grid = document.createElement('div');
    grid.className = 'backpack-grid';
    for (const h of HAT_META) {
      const owned = unlockedHats.has(h.id);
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
        this.callbacks.onChange(next);
        this.render(next, unlockedHats);
      });
      grid.appendChild(btn);
    }
    hatWrap.appendChild(grid);
    this.bodyEl.appendChild(hatWrap);
  }

  public close(): void {
    this.isOpen = false;
    this.backdrop.classList.remove('open');
  }
}
