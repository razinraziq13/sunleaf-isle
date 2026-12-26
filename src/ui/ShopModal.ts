import {
  CHICKEN_COOP_COST,
  COTTAGE_UPGRADE_COST,
  COZY_BARN_COST,
  type ArtisanProductId,
  type BugId,
  type CropType,
  type CuriosityId,
  type DecorKind,
  type DishId,
  type FishType,
  type IndoorFurnitureId,
  type InventoryState,
  type MachineKind,
  type OreId,
} from '../types';
import {
  ARTISAN_DEFS,
  ARTISAN_ORDER,
  BUG_DEFS,
  BUG_ORDER,
  CROP_DEFS,
  CROP_ORDER,
  CURIOSITY_DEFS,
  CURIOSITY_ORDER,
  DECOR_DEFS,
  DECOR_ORDER,
  DISH_DEFS,
  DISH_ORDER,
  FISH_DEFS,
  FISH_ORDER,
  INDOOR_DEFS,
  INDOOR_ORDER,
  MACHINE_DEFS,
  MACHINE_ORDER,
  ORE_DEFS,
  ORE_ORDER,
} from '../systems/ShopSystem';

type ShopTab = 'seeds' | 'decor' | 'farm' | 'indoor' | 'sell';

const CROP_ICONS: Record<CropType, string> = {
  turnip: `<svg viewBox="0 0 28 28"><path d="M14 9c-2-4-5-5-6-3s3 4 6 4c3 0 7-2 6-4s-4-1-6 3z" fill="#67bd5c"/><circle cx="14" cy="18" r="7.5" fill="#fff6f0" stroke="#a66bc9" stroke-width="2"/><path d="M7.6 15a7.5 7.5 0 0 1 12.8 0c-2 2-10.8 2-12.8 0z" fill="#a66bc9"/></svg>`,
  strawberry: `<svg viewBox="0 0 28 28"><path d="M14 10c-2-3-5-3-6-1s4 3 6 3 7-1 6-3-4-2-6 1z" fill="#5fb354"/><path d="M14 25c-5 0-8-5-7-10s4-5 7-5 6 0 7 5-2 10-7 10z" fill="#eb5360" stroke="#b9323e" stroke-width="1.6"/><circle cx="11.5" cy="15.5" r="1" fill="#ffe29a"/><circle cx="16.5" cy="15.5" r="1" fill="#ffe29a"/><circle cx="14" cy="19.5" r="1" fill="#ffe29a"/></svg>`,
  pumpkin: `<svg viewBox="0 0 28 28"><path d="M14 9c0-3 2-5 4-5" stroke="#5b8b42" stroke-width="2.6" stroke-linecap="round" fill="none"/><ellipse cx="14" cy="17.5" rx="9" ry="7" fill="#f29235" stroke="#bd621a" stroke-width="1.6"/><ellipse cx="14" cy="17.5" rx="4.5" ry="7" fill="#f7a44d" stroke="#bd621a" stroke-width="1.2"/></svg>`,
  melon: `<svg viewBox="0 0 28 28"><circle cx="14" cy="15" r="9.5" fill="#63bf6b" stroke="#387d3f" stroke-width="1.8"/><path d="M9 8.5Q14 15 9 21.5M19 8.5Q14 15 19 21.5" stroke="#387d3f" stroke-width="1.4" fill="none"/></svg>`,
  yam: `<svg viewBox="0 0 28 28"><ellipse cx="14" cy="16" rx="6.5" ry="9" transform="rotate(-18 14 16)" fill="#a85ca8" stroke="#6c346c" stroke-width="1.6"/><path d="M12 7c-2-2-4-2-4 0" stroke="#5b9e4b" stroke-width="2" fill="none"/></svg>`,
  frostberry: `<svg viewBox="0 0 28 28"><circle cx="14" cy="15.5" r="7.5" fill="#82d4ff" stroke="#3d82b8" stroke-width="1.8"/><path d="M14 6l2 3h-4z" fill="#e8f8ff"/></svg>`,
};

const FISH_ICON = `<svg viewBox="0 0 28 28"><path d="M20 14l5-5v10l-5-5z" fill="#63b3d6" stroke="#2c6f91" stroke-width="1.5" stroke-linejoin="round"/><ellipse cx="12" cy="14" rx="8.5" ry="5.5" fill="#77c7e8" stroke="#2c6f91" stroke-width="1.5"/><circle cx="8" cy="13" r="1.4" fill="#234559"/></svg>`;

const DECOR_ICONS: Record<DecorKind, string> = {
  fence: `<svg viewBox="0 0 28 24"><rect x="2" y="7" width="24" height="3.2" rx="1.2" fill="#c99562" stroke="#7c5033" stroke-width="1.4"/><rect x="2" y="14" width="24" height="3.2" rx="1.2" fill="#c99562" stroke="#7c5033" stroke-width="1.4"/><rect x="4.5" y="3" width="4.4" height="18" rx="1.4" fill="#a87447" stroke="#6b4428" stroke-width="1.4"/><rect x="19.1" y="3" width="4.4" height="18" rx="1.4" fill="#a87447" stroke="#6b4428" stroke-width="1.4"/></svg>`,
  path: `<svg viewBox="0 0 28 24"><ellipse cx="9" cy="8.5" rx="6" ry="4" fill="#d5cfc2" stroke="#7f796d" stroke-width="1.4"/><ellipse cx="19.5" cy="9.5" rx="5" ry="3.4" fill="#c2bbb0" stroke="#7f796d" stroke-width="1.4"/><ellipse cx="12" cy="16.8" rx="6.8" ry="4" fill="#c7c0b3" stroke="#7f796d" stroke-width="1.4"/><ellipse cx="21.5" cy="17.5" rx="4" ry="2.8" fill="#dad4c7" stroke="#7f796d" stroke-width="1.4"/></svg>`,
  flowerBed: `<svg viewBox="0 0 28 28"><rect x="3" y="14" width="22" height="9" rx="2" fill="#a87447" stroke="#6b4428" stroke-width="1.5"/><circle cx="9" cy="12" r="4" fill="#ff96b0"/><circle cx="14.5" cy="9.5" r="4" fill="#ffe066"/><circle cx="20" cy="12" r="3.8" fill="#c3b1f0"/></svg>`,
  bench: `<svg viewBox="0 0 28 28"><rect x="5" y="17" width="3" height="7" fill="#5c4030"/><rect x="20" y="17" width="3" height="7" fill="#5c4030"/><rect x="3" y="9" width="22" height="5" rx="1.5" fill="#c28e5a" stroke="#6f4a2e" stroke-width="1.4"/><rect x="2" y="15" width="24" height="4" rx="1.2" fill="#b07b47" stroke="#6f4a2e" stroke-width="1.4"/></svg>`,
  lantern: `<svg viewBox="0 0 28 28"><rect x="9" y="21" width="10" height="4" rx="1" fill="#5b4536"/><rect x="12" y="7" width="3" height="15" fill="#7a5234"/><rect x="12" y="7" width="9" height="2.6" fill="#7a5234"/><polygon points="20,9 15.5,13 24.5,13" fill="#543e30"/><circle cx="20" cy="16.5" r="4" fill="#ffe28a" stroke="#d98c2b" stroke-width="1.5"/></svg>`,
};

export const INDOOR_ICONS: Record<IndoorFurnitureId, string> = {
  rug: `<svg viewBox="0 0 28 28"><rect x="3" y="7" width="22" height="14" rx="3" fill="#df826e" stroke="#8e4638" stroke-width="1.6"/><rect x="7" y="10.5" width="14" height="7" rx="1.5" fill="#fff1d6"/></svg>`,
  table: `<svg viewBox="0 0 28 28"><rect x="5" y="15" width="3" height="9" fill="#7c5033"/><rect x="20" y="15" width="3" height="9" fill="#7c5033"/><rect x="2" y="10" width="24" height="6" rx="1.6" fill="#c48c56" stroke="#7c5033" stroke-width="1.5"/></svg>`,
  bookshelf: `<svg viewBox="0 0 28 28"><rect x="5" y="3" width="18" height="22" rx="2" fill="#8a5b38" stroke="#5a3820" stroke-width="1.5"/><rect x="8" y="6" width="3" height="6" fill="#d96b62"/><rect x="12" y="6" width="3" height="6" fill="#62a87c"/><rect x="16" y="6" width="3" height="6" fill="#f2c14e"/><rect x="8" y="15" width="3" height="6" fill="#5c8fc9"/><rect x="12" y="15" width="3" height="6" fill="#a875c4"/><rect x="16" y="15" width="3" height="6" fill="#d96b62"/></svg>`,
  pottedPlant: `<svg viewBox="0 0 28 28"><polygon points="8,16 20,16 18,24 10,24" fill="#c97352" stroke="#82442e" stroke-width="1.4"/><circle cx="14" cy="11" r="5.5" fill="#62b55b"/><circle cx="18" cy="8.5" r="3.2" fill="#82cf72"/></svg>`,
  floorLamp: `<svg viewBox="0 0 28 28"><rect x="10" y="23" width="8" height="3" rx="1" fill="#6b4c35"/><rect x="13" y="11" width="2.2" height="12" fill="#8a6445"/><polygon points="9,11 19,11 17,4 11,4" fill="#ffe7a8" stroke="#d49335" stroke-width="1.5"/></svg>`,
  fireplace: `<svg viewBox="0 0 28 28"><rect x="4" y="6" width="20" height="18" rx="2" fill="#b05d47" stroke="#753626" stroke-width="1.5"/><rect x="2" y="4" width="24" height="4" rx="1" fill="#7c4e32"/><rect x="9" y="13" width="10" height="11" rx="2" fill="#2d2420"/><path d="M14 15c2 2 3 4 2 6-1 1.5-3 1.5-4 0-1-2 0-4 2-6z" fill="#ffa63d"/></svg>`,
  welcomeWreath: `<svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="8.5" fill="none" stroke="#56964b" stroke-width="4"/><circle cx="14" cy="21.5" r="2.8" fill="#e65f4b"/></svg>`,
  celestialLamp: `<svg viewBox="0 0 28 28"><rect x="10" y="23" width="8" height="3" rx="1" fill="#303b66"/><rect x="13" y="12" width="2.2" height="11" fill="#f4c95d"/><circle cx="14" cy="8.5" r="5" fill="#bfe4ff" stroke="#f4c95d" stroke-width="1.5"/></svg>`,
  starryRug: `<svg viewBox="0 0 28 28"><rect x="3" y="7" width="22" height="14" rx="3" fill="#283663" stroke="#f4c95d" stroke-width="1.6"/><polygon points="14,10 15.6,13.2 19,13.7 16.5,16 17.1,19.4 14,17.8 10.9,19.4 11.5,16 9,13.7 12.4,13.2" fill="#ffd966"/></svg>`,
};

const COTTAGE_SVG = `<svg viewBox="0 0 28 28"><rect x="5" y="13" width="18" height="11" fill="#fff3de" stroke="#7a4e32" stroke-width="1.5"/><polygon points="3,14 14,4 25,14" fill="#d46f55" stroke="#7a4e32" stroke-width="1.5"/><rect x="9" y="17" width="5" height="7" fill="#8f5b38"/><rect x="16" y="16" width="4.5" height="4.5" fill="#ffeeb3" stroke="#7a4e32" stroke-width="1.2"/></svg>`;

export class ShopModal {
  private readonly backdrop: HTMLElement;
  private readonly coinsEl: HTMLElement;
  private readonly listEl: HTMLElement;
  private readonly tabBtns: Record<ShopTab, HTMLButtonElement>;
  private activeTab: ShopTab = 'seeds';
  private callbacks: {
    onBuySeed: (cropType: CropType) => void;
    onBuyDecor: (decorKind: DecorKind) => void;
    onBuyIndoor: (id: IndoorFurnitureId) => void;
    onSellCrop: (cropType: CropType, qty: number) => void;
    onSellFish: (fishType: FishType, qty: number) => void;
    onSellCuriosity: (id: CuriosityId, qty: number) => void;
    onSellDish: (id: DishId, qty: number) => void;
    onSellOre: (id: OreId, qty: number) => void;
    onSellArtisan: (id: ArtisanProductId, qty: number) => void;
    onSellBug: (id: BugId, qty: number) => void;
    onBuyMachine: (kind: MachineKind) => void;
    onBuyWood: () => void;
    onUpgradeCottage: () => void;
    onBuyCoop: () => void;
    onBuyBarn: () => void;
    onBuyAnimal?: (kind: 'duck' | 'bunny' | 'goat' | 'pig', cost: number) => void;
    onBuyKalimba?: () => void;
    onUpgradeCottageTier?: (tier: 2 | 3) => void;
    onClose: () => void;
  };
  public isOpen = false;
  public onRefreshNeeded?: () => void;

  constructor(
    root: HTMLElement,
    callbacks: {
      onBuySeed: (cropType: CropType) => void;
      onBuyDecor: (decorKind: DecorKind) => void;
      onBuyIndoor: (id: IndoorFurnitureId) => void;
      onSellCrop: (cropType: CropType, qty: number) => void;
      onSellFish: (fishType: FishType, qty: number) => void;
      onSellCuriosity: (id: CuriosityId, qty: number) => void;
      onSellDish: (id: DishId, qty: number) => void;
      onSellOre: (id: OreId, qty: number) => void;
      onSellArtisan: (id: ArtisanProductId, qty: number) => void;
      onSellBug: (id: BugId, qty: number) => void;
      onBuyMachine: (kind: MachineKind) => void;
      onBuyWood: () => void;
      onUpgradeCottage: () => void;
      onBuyCoop: () => void;
      onBuyBarn: () => void;
      onBuyAnimal?: (kind: 'duck' | 'bunny' | 'goat' | 'pig', cost: number) => void;
      onBuyKalimba?: () => void;
      onUpgradeCottageTier?: (tier: 2 | 3) => void;
      onClose: () => void;
    },
  ) {
    this.callbacks = callbacks;
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'shop-modal';
    this.backdrop.innerHTML = `
      <div class="shop-card" role="dialog" aria-modal="true" aria-labelledby="shop-title">
        <div class="shop-header">
          <div>
            <h2 class="shop-title" id="shop-title">Sunleaf Market</h2>
            <p class="shop-subtitle">Pip's seeds, village decor & home goods</p>
          </div>
          <div class="shop-header-right">
            <span class="shop-coins">
              <svg class="hud-svg-icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9.5" fill="#f7c948" stroke="#b97a1c" stroke-width="2"/>
                <circle cx="12" cy="12" r="6" fill="none" stroke="#fff2b3" stroke-width="1.6"/>
              </svg>
              <span id="shop-coins-val">100</span>
            </span>
            <button type="button" class="icon-btn" id="shop-close-btn" aria-label="Close shop">✕</button>
          </div>
        </div>
        <div class="shop-tabs">
          <button type="button" class="shop-tab active" id="shop-tab-seeds">Seeds</button>
          <button type="button" class="shop-tab" id="shop-tab-decor">Decor</button>
          <button type="button" class="shop-tab" id="shop-tab-farm">Farm</button>
          <button type="button" class="shop-tab" id="shop-tab-indoor">Indoor</button>
          <button type="button" class="shop-tab" id="shop-tab-sell">Sell</button>
        </div>
        <div class="shop-list" id="shop-list"></div>
      </div>
    `;

    root.appendChild(this.backdrop);

    this.coinsEl = this.backdrop.querySelector('#shop-coins-val')!;
    this.listEl = this.backdrop.querySelector('#shop-list')!;
    this.tabBtns = {
      seeds: this.backdrop.querySelector('#shop-tab-seeds')!,
      decor: this.backdrop.querySelector('#shop-tab-decor')!,
      farm: this.backdrop.querySelector('#shop-tab-farm')!,
      indoor: this.backdrop.querySelector('#shop-tab-indoor')!,
      sell: this.backdrop.querySelector('#shop-tab-sell')!,
    };

    for (const tab of ['seeds', 'decor', 'farm', 'indoor', 'sell'] as ShopTab[]) {
      this.tabBtns[tab].addEventListener('click', (e) => {
        e.stopPropagation();
        this.setTab(tab);
        this.onRefreshNeeded?.();
      });
    }

    this.backdrop.querySelector('#shop-close-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onClose();
    });
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) callbacks.onClose();
    });
  }

  private setTab(tab: ShopTab): void {
    this.activeTab = tab;
    for (const k of ['seeds', 'decor', 'farm', 'indoor', 'sell'] as ShopTab[]) {
      this.tabBtns[k].classList.toggle('active', k === tab);
    }
  }

  public open(
    coins: number,
    inventory: InventoryState,
    cottageUpgraded: boolean,
    coopBuilt: boolean,
    barnBuilt = false,
    tab?: ShopTab,
  ): void {
    if (tab) this.setTab(tab);
    this.isOpen = true;
    this.render(coins, inventory, cottageUpgraded, coopBuilt, barnBuilt);
    this.backdrop.classList.add('open');
  }

  public render(
    coins: number,
    inventory: InventoryState,
    cottageUpgraded: boolean,
    coopBuilt = false,
    barnBuilt = false,
  ): void {
    this.coinsEl.textContent = String(coins);
    this.listEl.innerHTML = '';

    if (this.activeTab === 'seeds') {
      for (const id of CROP_ORDER) {
        const def = CROP_DEFS[id];
        const owned = inventory.seeds[id] ?? 0;
        const canAfford = coins >= def.seedPrice;
        const row = document.createElement('div');
        row.className = 'shop-item';
        row.innerHTML = `
          <div class="shop-item-icon">${CROP_ICONS[id]}</div>
          <div class="shop-item-info">
            <div class="shop-item-name">${def.name} Seeds <span class="shop-owned">Own: ${owned}</span></div>
            <div class="shop-item-desc">${def.description} · Sells for ${def.sellPrice}g</div>
          </div>
          <button type="button" class="btn btn-primary shop-buy-btn" ${canAfford ? '' : 'disabled'}>Buy · ${def.seedPrice}g</button>
        `;
        row.querySelector('.shop-buy-btn')!.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onBuySeed(id);
        });
        this.listEl.appendChild(row);
      }
    } else if (this.activeTab === 'decor') {
      for (const id of DECOR_ORDER) {
        const def = DECOR_DEFS[id];
        const owned = inventory.decors[id] ?? 0;
        const canAfford = coins >= def.price;
        const row = document.createElement('div');
        row.className = 'shop-item';
        row.innerHTML = `
          <div class="shop-item-icon">${DECOR_ICONS[id]}</div>
          <div class="shop-item-info">
            <div class="shop-item-name">${def.name} <span class="shop-owned">Own: ${owned}</span></div>
            <div class="shop-item-desc">${def.description}</div>
          </div>
          <button type="button" class="btn btn-primary shop-buy-btn" ${canAfford ? '' : 'disabled'}>Buy · ${def.price}g</button>
        `;
        row.querySelector('.shop-buy-btn')!.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onBuyDecor(id);
        });
        this.listEl.appendChild(row);
      }
    } else if (this.activeTab === 'farm') {
      // Wood Bundle for boat repair & building
      const woodRow = document.createElement('div');
      woodRow.className = 'shop-item';
      woodRow.innerHTML = `
        <div class="shop-item-icon"><svg viewBox="0 0 28 24" width="26" height="22" aria-hidden="true"><rect x="3" y="8" width="22" height="9" rx="3.5" fill="#9c683d" stroke="#5a3820" stroke-width="1.5"/><ellipse cx="6.5" cy="12.5" rx="2.8" ry="4.4" fill="#d9b589" stroke="#5a3820" stroke-width="1.3"/><rect x="12" y="5" width="7" height="4" rx="1.5" fill="#67b362" stroke="#3f6d34" stroke-width="1"/></svg></div>
        <div class="shop-item-info">
          <div class="shop-item-name">Wood Bundle (×5) <span class="shop-owned">Own: ${inventory.wood ?? 0}</span></div>
          <div class="shop-item-desc">Sturdy timber for repairing the Pier Boat</div>
        </div>
        <button type="button" class="btn btn-primary shop-buy-btn" ${coins >= 25 ? '' : 'disabled'}>Buy · 25g</button>
      `;
      woodRow.querySelector('.shop-buy-btn')!.addEventListener('click', (e) => {
        e.stopPropagation();
        if (coins >= 25) this.callbacks.onBuyWood();
      });
      this.listEl.appendChild(woodRow);

      // Featured Cozy Barn & Chicken Coop blueprints
      const barnRow = document.createElement('div');
      barnRow.className = 'shop-item shop-item-featured';
      barnRow.innerHTML = `
        <div class="shop-item-icon" style="font-size:24px;">🐄</div>
        <div class="shop-item-info">
          <div class="shop-item-name">Cozy Barn Blueprint ${barnBuilt ? '<span class="shop-owned">✓ Built</span>' : ''}</div>
          <div class="shop-item-desc">Builds on Farm Plot · 2 Cows (Milk 55g) & 2 Sheep (Wool 70g)</div>
        </div>
        <button type="button" class="btn ${barnBuilt ? 'btn-secondary' : 'btn-amber'} shop-buy-btn" ${!barnBuilt && coins >= COZY_BARN_COST ? '' : 'disabled'}>
          ${barnBuilt ? 'Built!' : `Build · ${COZY_BARN_COST}g`}
        </button>
      `;
      barnRow.querySelector('.shop-buy-btn')!.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!barnBuilt) this.callbacks.onBuyBarn();
      });
      this.listEl.appendChild(barnRow);

      if (this.callbacks.onBuyKalimba) {
        const kRow = document.createElement('div');
        kRow.className = 'shop-item';
        kRow.innerHTML = `
          <div class="shop-item-icon" style="font-size:24px;">🎶</div>
          <div class="shop-item-info">
            <div class="shop-item-name">Pocket Kalimba</div>
            <div class="shop-item-desc">Play warm pentatonic notes [K] · Delights villagers & pets!</div>
          </div>
          <button type="button" class="btn btn-amber shop-buy-btn" ${coins >= 100 ? '' : 'disabled'}>Buy · 100g</button>
        `;
        kRow.querySelector('button')!.addEventListener('click', (e) => {
          e.stopPropagation();
          if (coins >= 100) this.callbacks.onBuyKalimba?.();
        });
        this.listEl.appendChild(kRow);
      }
      if (this.callbacks.onUpgradeCottageTier && cottageUpgraded) {
        const t2Row = document.createElement('div');
        t2Row.className = 'shop-item shop-item-featured';
        t2Row.innerHTML = `
          <div class="shop-item-icon" style="font-size:24px;">🏡</div>
          <div class="shop-item-info">
            <div class="shop-item-name">Cottage Tier 2: Homestead Expansion</div>
            <div class="shop-item-desc">14×12 room + Kitchen Nook + Exterior Paint! (600g + 20 Wood)</div>
          </div>
          <button type="button" class="btn btn-amber shop-buy-btn" ${coins >= 600 && inventory.wood >= 20 ? '' : 'disabled'}>Build · 600g</button>
        `;
        t2Row.querySelector('button')!.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onUpgradeCottageTier?.(2);
        });
        const t3Row = document.createElement('div');
        t3Row.className = 'shop-item shop-item-featured';
        t3Row.innerHTML = `
          <div class="shop-item-icon" style="font-size:24px;">🏰</div>
          <div class="shop-item-info">
            <div class="shop-item-name">Cottage Tier 3: Grand Island Villa</div>
            <div class="shop-item-desc">16×14 room + Loft & Flower Porch! (1500g + 35 Wood + 10 Iron)</div>
          </div>
          <button type="button" class="btn btn-amber shop-buy-btn" ${coins >= 1500 && inventory.wood >= 35 && (inventory.ores.iron ?? 0) >= 10 ? '' : 'disabled'}>Build · 1500g</button>
        `;
        t3Row.querySelector('button')!.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onUpgradeCottageTier?.(3);
        });
        this.listEl.append(t2Row, t3Row);
      }

      if (this.callbacks.onBuyAnimal) {
        const extras: { kind: 'duck' | 'bunny' | 'goat' | 'pig'; icon: string; name: string; desc: string; cost: number; req: boolean }[] = [
          { kind: 'duck', icon: '🦆', name: 'Coop Duck', desc: 'Drops Duck Eggs (50g) & Feathers (90g)', cost: 120, req: coopBuilt },
          { kind: 'bunny', icon: '🐰', name: 'Fluffy Bunny', desc: 'Produces Angora Wool (110g)', cost: 140, req: coopBuilt },
          { kind: 'goat', icon: '🐐', name: 'Barn Goat', desc: 'Goat Milk (75g) → Goat Cheese (165g)', cost: 180, req: barnBuilt },
          { kind: 'pig', icon: '🐷', name: 'Truffle Pig', desc: 'Digs rare Golden Truffles (180g)', cost: 220, req: barnBuilt },
        ];
        for (const a of extras) {
          const row = document.createElement('div');
          const ok = a.req && coins >= a.cost;
          row.className = 'shop-item';
          row.innerHTML = `
            <div class="shop-item-icon" style="font-size:24px;">${a.icon}</div>
            <div class="shop-item-info">
              <div class="shop-item-name">${a.name}</div>
              <div class="shop-item-desc">${a.req ? a.desc : `Requires ${a.kind === 'duck' || a.kind === 'bunny' ? 'Chicken Coop' : 'Cozy Barn'}`}</div>
            </div>
            <button type="button" class="btn ${ok ? 'btn-amber' : 'btn-secondary'} shop-buy-btn" ${ok ? '' : 'disabled'}>Buy · ${a.cost}g</button>
          `;
          row.querySelector('.shop-buy-btn')!.addEventListener('click', (e) => {
            e.stopPropagation();
            if (ok) this.callbacks.onBuyAnimal?.(a.kind, a.cost);
          });
          this.listEl.appendChild(row);
        }
      }

      const coopRow = document.createElement('div');
      coopRow.className = 'shop-item shop-item-featured';
      coopRow.innerHTML = `
        <div class="shop-item-icon" style="font-size:24px;">🐔</div>
        <div class="shop-item-info">
          <div class="shop-item-name">Chicken Coop Blueprint ${coopBuilt ? '<span class="shop-owned">✓ Built</span>' : ''}</div>
          <div class="shop-item-desc">Builds on Farm Plot · 3 Chickens lay daily Eggs (35g)</div>
        </div>
        <button type="button" class="btn ${coopBuilt ? 'btn-secondary' : 'btn-amber'} shop-buy-btn" ${!coopBuilt && coins >= CHICKEN_COOP_COST ? '' : 'disabled'}>
          ${coopBuilt ? 'Built!' : `Build · ${CHICKEN_COOP_COST}g`}
        </button>
      `;
      coopRow.querySelector('.shop-buy-btn')!.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!coopBuilt) this.callbacks.onBuyCoop();
      });
      this.listEl.appendChild(coopRow);

      for (const id of MACHINE_ORDER) {
        const def = MACHINE_DEFS[id];
        const owned = inventory.machines[id] ?? 0;
        const oreNeed = def.oreId && def.oreQty ? def.oreQty : 0;
        const oreHave = def.oreId ? (inventory.ores[def.oreId] ?? 0) : 0;
        const oreText = def.oreId && oreNeed > 0 ? ` + ${oreNeed} ${ORE_DEFS[def.oreId].name} (${oreHave})` : '';
        const canBuy = coins >= def.price && oreHave >= oreNeed;
        const row = document.createElement('div');
        row.className = 'shop-item';
        row.innerHTML = `
          <div class="shop-item-icon" style="font-size:23px;">${def.icon}</div>
          <div class="shop-item-info">
            <div class="shop-item-name">${def.name} <span class="shop-owned">Own: ${owned}</span></div>
            <div class="shop-item-desc">${def.description}</div>
            ${oreText ? `<div class="shop-item-desc" style="opacity:0.85;">Cost: ${def.price}g${oreText}</div>` : ''}
          </div>
          <button type="button" class="btn btn-primary shop-buy-btn" ${canBuy ? '' : 'disabled'}>Buy · ${def.price}g</button>
        `;
        row.querySelector('.shop-buy-btn')!.addEventListener('click', (e) => {
          e.stopPropagation();
          if (canBuy) this.callbacks.onBuyMachine(id);
        });
        this.listEl.appendChild(row);
      }
    } else if (this.activeTab === 'indoor') {
      const upgRow = document.createElement('div');
      upgRow.className = 'shop-item shop-item-featured';
      upgRow.innerHTML = `
        <div class="shop-item-icon">${COTTAGE_SVG}</div>
        <div class="shop-item-info">
          <div class="shop-item-name">Cottage Upgrade ${cottageUpgraded ? '<span class="shop-owned">✓ Built</span>' : ''}</div>
          <div class="shop-item-desc">Replace tent with an enterable wooden cottage</div>
        </div>
        <button type="button" class="btn ${cottageUpgraded ? 'btn-secondary' : 'btn-amber'} shop-buy-btn" ${!cottageUpgraded && coins >= COTTAGE_UPGRADE_COST ? '' : 'disabled'}>
          ${cottageUpgraded ? 'Upgraded!' : `Build · ${COTTAGE_UPGRADE_COST}g`}
        </button>
      `;
      upgRow.querySelector('.shop-buy-btn')!.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!cottageUpgraded) this.callbacks.onUpgradeCottage();
      });
      this.listEl.appendChild(upgRow);

      for (const id of INDOOR_ORDER) {
        const def = INDOOR_DEFS[id];
        const owned = inventory.indoor[id] ?? 0;
        const canAfford = coins >= def.price;
        const row = document.createElement('div');
        row.className = 'shop-item';
        row.innerHTML = `
          <div class="shop-item-icon">${INDOOR_ICONS[id]}</div>
          <div class="shop-item-info">
            <div class="shop-item-name">${def.name} <span class="shop-owned">Own: ${owned}</span></div>
            <div class="shop-item-desc">${def.description}</div>
          </div>
          <button type="button" class="btn btn-primary shop-buy-btn" ${canAfford ? '' : 'disabled'}>Buy · ${def.price}g</button>
        `;
        row.querySelector('.shop-buy-btn')!.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onBuyIndoor(id);
        });
        this.listEl.appendChild(row);
      }
    } else {
      // Sell Tab (instant daytime coins for crops & fish!)
      let count = 0;
      for (const id of CROP_ORDER) {
        const qty = inventory.crops[id] ?? 0;
        if (qty <= 0) continue;
        count++;
        const def = CROP_DEFS[id];
        const row = document.createElement('div');
        row.className = 'shop-item';
        row.innerHTML = `
          <div class="shop-item-icon">${CROP_ICONS[id]}</div>
          <div class="shop-item-info">
            <div class="shop-item-name">${def.name} <span class="shop-owned">Have: ${qty}</span></div>
            <div class="shop-item-desc">Instant payout · ${def.sellPrice}g each</div>
          </div>
          <div class="sell-actions">
            <button type="button" class="btn btn-amber shop-buy-btn" data-sell="one">Sell 1 · +${def.sellPrice}g</button>
            ${qty > 1 ? `<button type="button" class="btn btn-primary shop-buy-btn" data-sell="all">All · +${qty * def.sellPrice}g</button>` : ''}
          </div>
        `;
        row.querySelector('[data-sell="one"]')!.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onSellCrop(id, 1);
        });
        row.querySelector('[data-sell="all"]')?.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onSellCrop(id, qty);
        });
        this.listEl.appendChild(row);
      }
      for (const id of FISH_ORDER) {
        const qty = inventory.fish[id] ?? 0;
        if (qty <= 0) continue;
        count++;
        const def = FISH_DEFS[id];
        const row = document.createElement('div');
        row.className = 'shop-item';
        row.innerHTML = `
          <div class="shop-item-icon">${FISH_ICON}</div>
          <div class="shop-item-info">
            <div class="shop-item-name">${def.name} <span class="shop-owned">Have: ${qty}</span></div>
            <div class="shop-item-desc">Fresh catch · ${def.sellPrice}g each</div>
          </div>
          <div class="sell-actions">
            <button type="button" class="btn btn-amber shop-buy-btn" data-sell="one">Sell 1 · +${def.sellPrice}g</button>
            ${qty > 1 ? `<button type="button" class="btn btn-primary shop-buy-btn" data-sell="all">All · +${qty * def.sellPrice}g</button>` : ''}
          </div>
        `;
        row.querySelector('[data-sell="one"]')!.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onSellFish(id, 1);
        });
        row.querySelector('[data-sell="all"]')?.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onSellFish(id, qty);
        });
        this.listEl.appendChild(row);
      }
      for (const id of CURIOSITY_ORDER) {
        const qty = inventory.curiosities[id] ?? 0;
        if (qty <= 0) continue;
        count++;
        const def = CURIOSITY_DEFS[id];
        const row = document.createElement('div');
        row.className = 'shop-item';
        row.innerHTML = `
          <div class="shop-item-icon" style="font-size:21px;">${def.icon}</div>
          <div class="shop-item-info">
            <div class="shop-item-name">${def.name} <span class="shop-owned">Have: ${qty}</span></div>
            <div class="shop-item-desc">Island find · ${def.sellPrice}g each</div>
          </div>
          <div class="sell-actions">
            <button type="button" class="btn btn-amber shop-buy-btn" data-sell="one">Sell 1 · +${def.sellPrice}g</button>
            ${qty > 1 ? `<button type="button" class="btn btn-primary shop-buy-btn" data-sell="all">All · +${qty * def.sellPrice}g</button>` : ''}
          </div>
        `;
        row.querySelector('[data-sell="one"]')!.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onSellCuriosity(id, 1);
        });
        row.querySelector('[data-sell="all"]')?.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onSellCuriosity(id, qty);
        });
        this.listEl.appendChild(row);
      }
      for (const id of DISH_ORDER) {
        const qty = inventory.dishes[id] ?? 0;
        if (qty <= 0) continue;
        count++;
        const def = DISH_DEFS[id];
        const row = document.createElement('div');
        row.className = 'shop-item';
        row.innerHTML = `
          <div class="shop-item-icon" style="font-size:21px;">${def.icon}</div>
          <div class="shop-item-info">
            <div class="shop-item-name">${def.name} <span class="shop-owned">Have: ${qty}</span></div>
            <div class="shop-item-desc">Homemade dish · ${def.sellPrice}g each</div>
          </div>
          <div class="sell-actions">
            <button type="button" class="btn btn-amber shop-buy-btn" data-sell="one">Sell 1 · +${def.sellPrice}g</button>
            ${qty > 1 ? `<button type="button" class="btn btn-primary shop-buy-btn" data-sell="all">All · +${qty * def.sellPrice}g</button>` : ''}
          </div>
        `;
        row.querySelector('[data-sell="one"]')!.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onSellDish(id, 1);
        });
        row.querySelector('[data-sell="all"]')?.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onSellDish(id, qty);
        });
        this.listEl.appendChild(row);
      }
      for (const id of ORE_ORDER) {
        const qty = inventory.ores[id] ?? 0;
        if (qty <= 0) continue;
        count++;
        const def = ORE_DEFS[id];
        const row = document.createElement('div');
        row.className = 'shop-item';
        row.innerHTML = `
          <div class="shop-item-icon" style="font-size:21px;">${def.icon}</div>
          <div class="shop-item-info">
            <div class="shop-item-name">${def.name} <span class="shop-owned">Have: ${qty}</span></div>
            <div class="shop-item-desc">Cave mineral · ${def.sellPrice}g each</div>
          </div>
          <div class="sell-actions">
            <button type="button" class="btn btn-amber shop-buy-btn" data-sell="one">Sell 1 · +${def.sellPrice}g</button>
            ${qty > 1 ? `<button type="button" class="btn btn-primary shop-buy-btn" data-sell="all">All · +${qty * def.sellPrice}g</button>` : ''}
          </div>
        `;
        row.querySelector('[data-sell="one"]')!.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onSellOre(id, 1);
        });
        row.querySelector('[data-sell="all"]')?.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onSellOre(id, qty);
        });
        this.listEl.appendChild(row);
      }
      for (const id of ARTISAN_ORDER) {
        const qty = inventory.artisan[id] ?? 0;
        if (qty <= 0) continue;
        count++;
        const def = ARTISAN_DEFS[id];
        const row = document.createElement('div');
        row.className = 'shop-item';
        row.innerHTML = `
          <div class="shop-item-icon" style="font-size:21px;">${def.icon}</div>
          <div class="shop-item-info">
            <div class="shop-item-name">${def.name} <span class="shop-owned">Have: ${qty}</span></div>
            <div class="shop-item-desc">Artisan good · ${def.sellPrice}g each</div>
          </div>
          <div class="sell-actions">
            <button type="button" class="btn btn-amber shop-buy-btn" data-sell="one">Sell 1 · +${def.sellPrice}g</button>
            ${qty > 1 ? `<button type="button" class="btn btn-primary shop-buy-btn" data-sell="all">All · +${qty * def.sellPrice}g</button>` : ''}
          </div>
        `;
        row.querySelector('[data-sell="one"]')!.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onSellArtisan(id, 1);
        });
        row.querySelector('[data-sell="all"]')?.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onSellArtisan(id, qty);
        });
        this.listEl.appendChild(row);
      }
      for (const id of BUG_ORDER) {
        const qty = inventory.bugs[id] ?? 0;
        if (qty <= 0) continue;
        count++;
        const def = BUG_DEFS[id];
        const row = document.createElement('div');
        row.className = 'shop-item';
        row.innerHTML = `
          <div class="shop-item-icon" style="font-size:21px;">${def.icon}</div>
          <div class="shop-item-info">
            <div class="shop-item-name">${def.name} <span class="shop-owned">Have: ${qty}</span></div>
            <div class="shop-item-desc">Caught bug · ${def.sellPrice}g each</div>
          </div>
          <div class="sell-actions">
            <button type="button" class="btn btn-amber shop-buy-btn" data-sell="one">Sell 1 · +${def.sellPrice}g</button>
            ${qty > 1 ? `<button type="button" class="btn btn-primary shop-buy-btn" data-sell="all">All · +${qty * def.sellPrice}g</button>` : ''}
          </div>
        `;
        row.querySelector('[data-sell="one"]')!.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onSellBug(id, 1);
        });
        row.querySelector('[data-sell="all"]')?.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onSellBug(id, qty);
        });
        this.listEl.appendChild(row);
      }
      if (count === 0) {
        const empty = document.createElement('div');
        empty.className = 'shop-empty';
        empty.textContent = 'Bring harvested crops, fish, fruit, or dishes to sell!';
        this.listEl.appendChild(empty);
      }
    }
  }

  public close(): void {
    this.isOpen = false;
    this.backdrop.classList.remove('open');
  }
}
