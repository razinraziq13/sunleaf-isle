import type { CropType, HatId, IndoorFurnitureId } from '../types';

export interface MerchantItem {
  id: string;
  icon: string;
  name: string;
  desc: string;
  price: number;
  kind: 'seed' | 'indoor' | 'hat' | 'treat' | 'crate';
  refId?: CropType | IndoorFurnitureId | HatId;
  qty?: number;
}

export function buildMerchantStock(day: number): MerchantItem[] {
  const seeds: { ref: CropType; name: string; price: number }[] = [
    { ref: 'melon', name: 'Summer Melon Seeds ×2', price: 75 },
    { ref: 'yam', name: 'Autumn Yam Seeds ×2', price: 75 },
    { ref: 'frostberry', name: 'Winter Frostberry Seeds ×2', price: 85 },
  ];
  const hats: { ref: HatId; name: string; icon: string; price: number }[] = [
    { ref: 'sailorCap', name: 'Sailor Cap', icon: '⚓', price: 140 },
    { ref: 'royalCrown', name: 'Royal Crown', icon: '👑', price: 290 },
    { ref: 'mushroomHat', name: 'Mushroom Hat', icon: '🍄', price: 165 },
  ];
  const sPick = seeds[day % seeds.length];
  const hPick = hats[Math.floor(day / 3) % hats.length];
  return [
    { id: `seed_${sPick.ref}`, icon: '🌱', name: sPick.name, desc: 'Rare out-of-season seeds!', price: sPick.price, kind: 'seed', refId: sPick.ref, qty: 2 },
    { id: 'lamp_celestial', icon: '✨', name: 'Celestial Star Lamp', desc: 'Glowing indoor merchant lamp', price: 110, kind: 'indoor', refId: 'celestialLamp', qty: 1 },
    { id: `hat_${hPick.ref}`, icon: hPick.icon, name: hPick.name, desc: 'Exclusive wearable hat!', price: hPick.price, kind: 'hat', refId: hPick.ref },
    { id: 'treats_3', icon: '🦴', name: 'Pet Treats ×3', desc: 'Boosts puppy & cat hearts', price: 45, kind: 'treat', qty: 3 },
    { id: 'mystery_crate', icon: '🎁', name: 'Mystery Treasure Crate', desc: 'Surprise gem, relic or Starry Rug!', price: 120, kind: 'crate' },
  ];
}

export class MerchantModal {
  private readonly backdrop: HTMLElement;
  private readonly listEl: HTMLElement;
  private readonly coinsEl: HTMLElement;
  public isOpen = false;

  constructor(
    root: HTMLElement,
    private readonly callbacks: {
      onBuy: (item: MerchantItem) => void;
      onClose: () => void;
    },
  ) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'merchant-modal';
    this.backdrop.innerHTML = `
      <div class="shop-card" role="dialog" aria-modal="true" aria-labelledby="merch-title">
        <div class="shop-header">
          <div>
            <h2 class="shop-title" id="merch-title">⚓ Captain Koko’s Ship</h2>
            <p class="shop-subtitle">Rare voyage goods — here on Day 3 & Day 6!</p>
          </div>
          <div class="shop-header-right">
            <span class="shop-coins">🪙 <span id="merch-coins">0</span></span>
            <button type="button" class="icon-btn" id="merch-close-btn" aria-label="Close merchant">✕</button>
          </div>
        </div>
        <div class="shop-list" id="merch-list"></div>
      </div>
    `;
    root.appendChild(this.backdrop);
    this.listEl = this.backdrop.querySelector('#merch-list')!;
    this.coinsEl = this.backdrop.querySelector('#merch-coins')!;
    this.backdrop.querySelector('#merch-close-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.close();
      this.callbacks.onClose();
    });
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) {
        this.close();
        this.callbacks.onClose();
      }
    });
  }

  public open(day: number, coins: number, unlockedHats: Set<HatId>): void {
    this.isOpen = true;
    this.render(day, coins, unlockedHats);
    this.backdrop.classList.add('open');
  }

  public render(day: number, coins: number, unlockedHats: Set<HatId>): void {
    this.coinsEl.textContent = String(coins);
    this.listEl.innerHTML = '';
    for (const item of buildMerchantStock(day)) {
      const owned = item.kind === 'hat' && item.refId && unlockedHats.has(item.refId as HatId);
      const canBuy = !owned && coins >= item.price;
      const row = document.createElement('div');
      row.className = `shop-item${owned ? '' : ' shop-item-featured'}`;
      row.innerHTML = `
        <div class="shop-item-icon" style="font-size:24px;">${item.icon}</div>
        <div class="shop-item-info">
          <div class="shop-item-name">${item.name} ${owned ? '<span class="shop-owned">✓ Owned</span>' : ''}</div>
          <div class="shop-item-desc">${item.desc}</div>
        </div>
        <button type="button" class="btn ${canBuy ? 'btn-amber' : 'btn-secondary'} shop-buy-btn" ${canBuy ? '' : 'disabled'}>
          ${owned ? 'Owned' : `${item.price}g`}
        </button>
      `;
      row.querySelector('button')!.addEventListener('click', (e) => {
        e.stopPropagation();
        if (canBuy) this.callbacks.onBuy(item);
      });
      this.listEl.appendChild(row);
    }
  }

  public close(): void {
    this.isOpen = false;
    this.backdrop.classList.remove('open');
  }
}
