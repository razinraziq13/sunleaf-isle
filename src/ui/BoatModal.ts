import type { InventoryState } from '../types';

export const BOAT_WOOD_COST = 20;
export const BOAT_IRON_COST = 5;
export const BOAT_COIN_COST = 200;

export class BoatModal {
  private readonly backdrop: HTMLElement;
  private readonly bodyEl: HTMLElement;
  public isOpen = false;

  constructor(
    root: HTMLElement,
    private readonly callbacks: {
      onRepair: () => void;
      onSail: () => void;
      onClose: () => void;
    },
  ) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'boat-modal';
    this.backdrop.innerHTML = `
      <div class="shop-card" role="dialog" aria-modal="true" aria-labelledby="boat-title">
        <div class="shop-header">
          <div>
            <h2 class="shop-title" id="boat-title">Golden Coast Boat</h2>
            <p class="shop-subtitle">Sail beyond the reef to a secret tropical island</p>
          </div>
          <button type="button" class="icon-btn" id="boat-close-btn" aria-label="Close boat modal">✕</button>
        </div>
        <div class="shop-list" id="boat-body"></div>
      </div>
    `;
    root.appendChild(this.backdrop);
    this.bodyEl = this.backdrop.querySelector('#boat-body')!;

    this.backdrop.querySelector('#boat-close-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onClose();
    });
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.callbacks.onClose();
    });
  }

  public open(coins: number, inventory: InventoryState, repaired: boolean): void {
    this.isOpen = true;
    this.render(coins, inventory, repaired);
    this.backdrop.classList.add('open');
  }

  public render(coins: number, inventory: InventoryState, repaired: boolean): void {
    this.bodyEl.innerHTML = '';
    if (repaired) {
      const row = document.createElement('div');
      row.className = 'shop-item shop-item-featured';
      row.innerHTML = `
        <div class="shop-item-icon" style="font-size:26px;">⛵</div>
        <div class="shop-item-info">
          <div class="shop-item-name">Secret Reef Island</div>
          <div class="shop-item-desc">Coconuts, Pearl Shells, Ancient Shrine & exotic reef fish!</div>
        </div>
        <button type="button" class="btn btn-amber shop-buy-btn" id="boat-sail-btn">Set Sail!</button>
      `;
      row.querySelector('#boat-sail-btn')!.addEventListener('click', (e) => {
        e.stopPropagation();
        this.callbacks.onSail();
      });
      this.bodyEl.appendChild(row);
      return;
    }

    const haveWood = inventory.wood ?? 0;
    const haveIron = inventory.ores.iron ?? 0;
    const canRepair = haveWood >= BOAT_WOOD_COST && haveIron >= BOAT_IRON_COST && coins >= BOAT_COIN_COST;

    const req = document.createElement('div');
    req.className = 'shop-item shop-item-featured';
    req.innerHTML = `
      <div class="shop-item-icon" style="font-size:26px;">🛶</div>
      <div class="shop-item-info">
        <div class="shop-item-name">Broken Wooden Rowboat</div>
        <div class="shop-item-desc">Wood: ${haveWood} / ${BOAT_WOOD_COST} · Iron Ore: ${haveIron} / ${BOAT_IRON_COST} · Coins: ${coins} / ${BOAT_COIN_COST}g</div>
        <div class="shop-item-desc" style="opacity:0.85;">Gather Wood from Pine Stumps, Fruit Trees, or Pip's Farm tab!</div>
      </div>
      <button type="button" class="btn btn-amber shop-buy-btn" id="boat-repair-btn" ${canRepair ? '' : 'disabled'}>Repair!</button>
    `;
    req.querySelector('#boat-repair-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      if (canRepair) this.callbacks.onRepair();
    });
    this.bodyEl.appendChild(req);
  }

  public close(): void {
    this.isOpen = false;
    this.backdrop.classList.remove('open');
  }
}
