import type { InventoryState, OreId, ToolTiers } from '../types';
import { ORE_DEFS } from '../systems/ShopSystem';

export interface UpgradeRecipe {
  tool: keyof ToolTiers;
  targetTier: 'copper' | 'iron' | 'gold';
  name: string;
  icon: string;
  coinCost: number;
  oreId: OreId;
  oreQty: number;
  benefit: string;
}

export const UPGRADE_RECIPES: UpgradeRecipe[] = [
  {
    tool: 'hoe',
    targetTier: 'copper',
    name: 'Copper Hoe',
    icon: '⛏️',
    coinCost: 100,
    oreId: 'copper',
    oreQty: 5,
    benefit: 'Tills 3 tiles in a line!',
  },
  {
    tool: 'water',
    targetTier: 'copper',
    name: 'Copper Watering Can',
    icon: '💧',
    coinCost: 100,
    oreId: 'copper',
    oreQty: 5,
    benefit: 'Waters 3 tiles in a line!',
  },
  {
    tool: 'pickaxe',
    targetTier: 'iron',
    name: 'Iron Pickaxe / Axe',
    icon: '⚒️',
    coinCost: 150,
    oreId: 'iron',
    oreQty: 5,
    benefit: 'Breaks cave rocks & stumps in 1 hit!',
  },
  {
    tool: 'rod',
    targetTier: 'gold',
    name: 'Gold Fishing Rod',
    icon: '🎣',
    coinCost: 250,
    oreId: 'gold',
    oreQty: 5,
    benefit: 'Wider bite window & rarer fish!',
  },
];

export class BlacksmithModal {
  private readonly backdrop: HTMLElement;
  private readonly coinsEl: HTMLElement;
  private readonly listEl: HTMLElement;
  public isOpen = false;

  constructor(
    root: HTMLElement,
    private readonly callbacks: {
      onUpgrade: (recipe: UpgradeRecipe) => void;
      onBuyDetector?: () => void;
      onClose: () => void;
    },
  ) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'blacksmith-modal';
    this.backdrop.innerHTML = `
      <div class="shop-card" role="dialog" aria-modal="true" aria-labelledby="forge-title">
        <div class="shop-header">
          <div>
            <h2 class="shop-title" id="forge-title">Bram's Blacksmith Forge</h2>
            <p class="shop-subtitle">Bring coins & ore from the Northeast Cave</p>
          </div>
          <div class="shop-header-right">
            <span class="shop-coins">
              <svg class="hud-svg-icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9.5" fill="#f7c948" stroke="#b97a1c" stroke-width="2"/>
                <circle cx="12" cy="12" r="6" fill="none" stroke="#fff2b3" stroke-width="1.6"/>
              </svg>
              <span id="forge-coins-val">100</span>
            </span>
            <button type="button" class="icon-btn" id="forge-close-btn" aria-label="Close forge">✕</button>
          </div>
        </div>
        <div class="shop-list" id="forge-list"></div>
      </div>
    `;
    root.appendChild(this.backdrop);

    this.coinsEl = this.backdrop.querySelector('#forge-coins-val')!;
    this.listEl = this.backdrop.querySelector('#forge-list')!;
    this.backdrop.querySelector('#forge-close-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onClose();
    });
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.callbacks.onClose();
    });
  }

  public open(coins: number, inventory: InventoryState, toolTiers: ToolTiers, detectorOwned = false): void {
    this.isOpen = true;
    this.render(coins, inventory, toolTiers, detectorOwned);
    this.backdrop.classList.add('open');
  }

  public render(coins: number, inventory: InventoryState, toolTiers: ToolTiers, detectorOwned = false): void {
    this.coinsEl.textContent = String(coins);
    this.listEl.innerHTML = '';
    for (const r of UPGRADE_RECIPES) {
      const owned = toolTiers[r.tool] === r.targetTier;
      const haveOre = inventory.ores[r.oreId] ?? 0;
      const canForge = !owned && coins >= r.coinCost && haveOre >= r.oreQty;
      const oreDef = ORE_DEFS[r.oreId];

      const row = document.createElement('div');
      row.className = `shop-item${owned ? '' : ' shop-item-featured'}`;
      row.innerHTML = `
        <div class="shop-item-icon" style="font-size:24px;">${r.icon}</div>
        <div class="shop-item-info">
          <div class="shop-item-name">${r.name} ${owned ? '<span class="shop-owned">✓ Forged</span>' : ''}</div>
          <div class="shop-item-desc">${r.benefit}</div>
          <div class="shop-item-desc" style="opacity:0.85;">Cost: ${r.coinCost}g + ${r.oreQty} ${oreDef.name} (Have: ${haveOre})</div>
        </div>
        <button type="button" class="btn ${owned ? 'btn-secondary' : 'btn-amber'} shop-buy-btn" ${canForge ? '' : 'disabled'}>
          ${owned ? 'Upgraded' : 'Forge!'}
        </button>
      `;
      row.querySelector('.shop-buy-btn')!.addEventListener('click', (e) => {
        e.stopPropagation();
        if (canForge) this.callbacks.onUpgrade(r);
      });
      this.listEl.appendChild(row);
    }

    if (this.callbacks.onBuyDetector) {
      const dRow = document.createElement('div');
      const canBuy = !detectorOwned && coins >= 150;
      dRow.className = `shop-item${detectorOwned ? '' : ' shop-item-featured'}`;
      dRow.innerHTML = `
        <div class="shop-item-icon" style="font-size:24px;">📡</div>
        <div class="shop-item-info">
          <div class="shop-item-name">Treasure Detector ${detectorOwned ? '<span class="shop-owned">✓ Owned</span>' : ''}</div>
          <div class="shop-item-desc">Beeps faster near buried relics & coins in Beach/Woods!</div>
          <div class="shop-item-desc" style="opacity:0.85;">Cost: 150g</div>
        </div>
        <button type="button" class="btn ${detectorOwned ? 'btn-secondary' : 'btn-amber'} shop-buy-btn" ${canBuy ? '' : 'disabled'}>
          ${detectorOwned ? 'Owned' : 'Buy · 150g'}
        </button>
      `;
      dRow.querySelector('.shop-buy-btn')!.addEventListener('click', (e) => {
        e.stopPropagation();
        if (canBuy) this.callbacks.onBuyDetector?.();
      });
      this.listEl.appendChild(dRow);
    }
  }

  public close(): void {
    this.isOpen = false;
    this.backdrop.classList.remove('open');
  }
}
