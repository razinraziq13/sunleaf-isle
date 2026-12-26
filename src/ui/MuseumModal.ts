import type { InventoryState } from '../types';
import {
  BUG_DEFS,
  BUG_ORDER,
  CROP_DEFS,
  CROP_ORDER,
  CURIOSITY_DEFS,
  CURIOSITY_ORDER,
  FISH_DEFS,
  FISH_ORDER,
  ORE_DEFS,
  ORE_ORDER,
} from '../systems/ShopSystem';

export interface DonationEntry {
  key: string;
  label: string;
  icon: string;
  category: 'Fish' | 'Bug' | 'Curiosity' | 'Gem / Ore' | 'Crop';
}

export class MuseumModal {
  private readonly backdrop: HTMLElement;
  private readonly progressEl: HTMLElement;
  private readonly listEl: HTMLElement;
  public isOpen = false;

  constructor(
    root: HTMLElement,
    private readonly callbacks: {
      onDonate: (key: string, label: string) => void;
      onClose: () => void;
    },
  ) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'museum-modal';
    this.backdrop.innerHTML = `
      <div class="shop-card" role="dialog" aria-modal="true" aria-labelledby="museum-title">
        <div class="shop-header">
          <div>
            <h2 class="shop-title" id="museum-title">Town Museum Curator</h2>
            <p class="shop-subtitle" id="museum-progress">0 / 10 donations toward Farm Greenhouse</p>
          </div>
          <button type="button" class="icon-btn" id="museum-close-btn" aria-label="Close museum modal">✕</button>
        </div>
        <div class="shop-list" id="museum-list"></div>
      </div>
    `;
    root.appendChild(this.backdrop);

    this.progressEl = this.backdrop.querySelector('#museum-progress')!;
    this.listEl = this.backdrop.querySelector('#museum-list')!;
    this.backdrop.querySelector('#museum-close-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onClose();
    });
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.callbacks.onClose();
    });
  }

  public open(inventory: InventoryState, donations: Set<string>, greenhouseUnlocked: boolean): void {
    this.isOpen = true;
    this.render(inventory, donations, greenhouseUnlocked);
    this.backdrop.classList.add('open');
  }

  public render(inventory: InventoryState, donations: Set<string>, greenhouseUnlocked: boolean): void {
    this.progressEl.textContent = greenhouseUnlocked
      ? `${donations.size} donated · ✓ Farm Greenhouse Unlocked!`
      : `${donations.size} / 10 donations toward Farm Greenhouse`;
    this.listEl.innerHTML = '';

    const candidates: DonationEntry[] = [];
    for (const id of FISH_ORDER) {
      if ((inventory.fish[id] ?? 0) > 0 && !donations.has(`fish:${id}`)) {
        candidates.push({ key: `fish:${id}`, label: FISH_DEFS[id].name, icon: '🐟', category: 'Fish' });
      }
    }
    for (const id of BUG_ORDER) {
      if ((inventory.bugs[id] ?? 0) > 0 && !donations.has(`bug:${id}`)) {
        candidates.push({ key: `bug:${id}`, label: BUG_DEFS[id].name, icon: BUG_DEFS[id].icon, category: 'Bug' });
      }
    }
    for (const id of CURIOSITY_ORDER) {
      if ((inventory.curiosities[id] ?? 0) > 0 && !donations.has(`curiosity:${id}`)) {
        candidates.push({ key: `curiosity:${id}`, label: CURIOSITY_DEFS[id].name, icon: CURIOSITY_DEFS[id].icon, category: 'Curiosity' });
      }
    }
    for (const id of ORE_ORDER) {
      if (id === 'stone') continue;
      if ((inventory.ores[id] ?? 0) > 0 && !donations.has(`ore:${id}`)) {
        candidates.push({ key: `ore:${id}`, label: ORE_DEFS[id].name, icon: ORE_DEFS[id].icon, category: 'Gem / Ore' });
      }
    }
    for (const id of CROP_ORDER) {
      if ((inventory.crops[id] ?? 0) > 0 && !donations.has(`crop:${id}`)) {
        candidates.push({ key: `crop:${id}`, label: CROP_DEFS[id].name, icon: '🌱', category: 'Crop' });
      }
    }

    if (candidates.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'shop-empty';
      empty.textContent = 'Bring new Fish, Bugs, Fossils, Shells, Ores, or Crops to donate!';
      this.listEl.appendChild(empty);
      return;
    }

    for (const c of candidates) {
      const row = document.createElement('div');
      row.className = 'shop-item';
      row.innerHTML = `
        <div class="shop-item-icon" style="font-size:22px;">${c.icon}</div>
        <div class="shop-item-info">
          <div class="shop-item-name">${c.label}</div>
          <div class="shop-item-desc">${c.category} · Display in the 3D Museum!</div>
        </div>
        <button type="button" class="btn btn-primary shop-buy-btn">Donate</button>
      `;
      row.querySelector('.shop-buy-btn')!.addEventListener('click', (e) => {
        e.stopPropagation();
        this.callbacks.onDonate(c.key, c.label);
      });
      this.listEl.appendChild(row);
    }
  }

  public close(): void {
    this.isOpen = false;
    this.backdrop.classList.remove('open');
  }
}
