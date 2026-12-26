import type { SnackId } from '../types';
import { SNACK_DEFS, SNACK_ORDER } from '../systems/ShopSystem';

export class CafeModal {
  private readonly backdrop: HTMLElement;
  private readonly coinsEl: HTMLElement;
  private readonly energyEl: HTMLElement;
  private readonly listEl: HTMLElement;
  public isOpen = false;

  constructor(
    root: HTMLElement,
    private readonly callbacks: {
      onBuySnack: (id: SnackId, eatNow: boolean) => void;
      onPlayMatch?: () => void;
      onClose: () => void;
    },
  ) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'cafe-modal';
    this.backdrop.innerHTML = `
      <div class="shop-card" role="dialog" aria-modal="true" aria-labelledby="cafe-title">
        <div class="shop-header">
          <div>
            <h2 class="shop-title" id="cafe-title">Nora's Cozy Café</h2>
            <p class="shop-subtitle">Fresh coffee & warm treats to restore Energy</p>
          </div>
          <div class="shop-header-right">
            <span class="shop-coins">⚡ <span id="cafe-energy-val">100</span></span>
            <span class="shop-coins">
              <svg class="hud-svg-icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9.5" fill="#f7c948" stroke="#b97a1c" stroke-width="2"/>
                <circle cx="12" cy="12" r="6" fill="none" stroke="#fff2b3" stroke-width="1.6"/>
              </svg>
              <span id="cafe-coins-val">100</span>
            </span>
            <button type="button" class="icon-btn" id="cafe-close-btn" aria-label="Close café">✕</button>
          </div>
        </div>
        <div class="shop-list" id="cafe-list"></div>
      </div>
    `;
    root.appendChild(this.backdrop);

    this.coinsEl = this.backdrop.querySelector('#cafe-coins-val')!;
    this.energyEl = this.backdrop.querySelector('#cafe-energy-val')!;
    this.listEl = this.backdrop.querySelector('#cafe-list')!;

    this.backdrop.querySelector('#cafe-close-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onClose();
    });
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.callbacks.onClose();
    });
  }

  public open(coins: number, energy: number): void {
    this.isOpen = true;
    this.render(coins, energy);
    this.backdrop.classList.add('open');
  }

  public render(coins: number, energy: number): void {
    this.coinsEl.textContent = String(coins);
    this.energyEl.textContent = String(Math.round(energy));
    this.listEl.innerHTML = '';

    for (const id of SNACK_ORDER) {
      const def = SNACK_DEFS[id];
      const canAfford = coins >= def.price;
      const row = document.createElement('div');
      row.className = 'shop-item';
      row.innerHTML = `
        <div class="shop-item-icon" style="font-size:24px;">${def.icon}</div>
        <div class="shop-item-info">
          <div class="shop-item-name">${def.name}</div>
          <div class="shop-item-desc">${def.description}</div>
        </div>
        <div class="sell-actions">
          <button type="button" class="btn btn-amber shop-buy-btn" data-mode="eat" ${canAfford ? '' : 'disabled'}>Eat · ${def.price}g</button>
          <button type="button" class="btn btn-primary shop-buy-btn" data-mode="bag" ${canAfford ? '' : 'disabled'}>Bag</button>
        </div>
      `;
      row.querySelector('[data-mode="eat"]')!.addEventListener('click', (e) => {
        e.stopPropagation();
        if (canAfford) this.callbacks.onBuySnack(id, true);
      });
      row.querySelector('[data-mode="bag"]')!.addEventListener('click', (e) => {
        e.stopPropagation();
        if (canAfford) this.callbacks.onBuySnack(id, false);
      });
      this.listEl.appendChild(row);
    }

    if (this.callbacks.onPlayMatch) {
      const mRow = document.createElement('div');
      mRow.className = 'shop-item shop-item-featured';
      mRow.innerHTML = `
        <div class="shop-item-icon" style="font-size:24px;">🃏</div>
        <div class="shop-item-info">
          <div class="shop-item-name">Play Cozy Match Mini-Game</div>
          <div class="shop-item-desc">45s pastry & coffee memory game · Win 30–80g!</div>
        </div>
        <button type="button" class="btn btn-amber shop-buy-btn">Play!</button>
      `;
      mRow.querySelector('button')!.addEventListener('click', (e) => {
        e.stopPropagation();
        this.callbacks.onPlayMatch?.();
      });
      this.listEl.appendChild(mRow);
    }
  }

  public close(): void {
    this.isOpen = false;
    this.backdrop.classList.remove('open');
  }
}
