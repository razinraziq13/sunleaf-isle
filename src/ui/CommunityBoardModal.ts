import type { InventoryState, SeasonId } from '../types';
import {
  COMMUNITY_BUNDLES,
  LIGHTHOUSE_COST,
  WINDMILL_COST,
  type CommunityProjectSystem,
} from '../systems/CommunityProjectSystem';

export interface CommunityBoardCallbacks {
  onBuildLighthouse: () => void;
  onBuildWindmill: () => void;
  onDonateBundle: (season: SeasonId) => void;
  onClose: () => void;
}

export class CommunityBoardModal {
  private readonly backdrop: HTMLElement;
  private readonly listEl: HTMLElement;
  private readonly callbacks: CommunityBoardCallbacks;
  public isOpen = false;

  constructor(root: HTMLElement, callbacks: CommunityBoardCallbacks) {
    this.callbacks = callbacks;
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'community-modal';
    this.backdrop.innerHTML = `
      <div class="shop-card" role="dialog" aria-modal="true" aria-labelledby="community-title">
        <div class="shop-header">
          <div>
            <div class="shop-title" id="community-title">🏛️ Town Hall Community Board</div>
            <div class="shop-sub">Fund island landmarks & seasonal bundles for permanent perks</div>
          </div>
          <button type="button" class="icon-btn" id="community-close-btn" aria-label="Close board">✕</button>
        </div>
        <div class="shop-list" id="community-list"></div>
      </div>
    `;
    root.appendChild(this.backdrop);
    this.listEl = this.backdrop.querySelector('#community-list')!;
    this.backdrop.querySelector('#community-close-btn')!.addEventListener('click', () => this.close());
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.close();
    });
  }

  public open(projects: CommunityProjectSystem, inv: InventoryState, coins: number): void {
    this.isOpen = true;
    this.render(projects, inv, coins);
    this.backdrop.classList.add('open');
  }

  public close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.backdrop.classList.remove('open');
    this.callbacks.onClose();
  }

  public render(projects: CommunityProjectSystem, inv: InventoryState, coins: number): void {
    const canLH = !projects.lighthouseBuilt
      && inv.wood >= LIGHTHOUSE_COST.wood
      && (inv.ores.iron ?? 0) >= LIGHTHOUSE_COST.iron
      && coins >= LIGHTHOUSE_COST.coins;
    const canWM = !projects.windmillBuilt
      && inv.wood >= WINDMILL_COST.wood
      && (inv.ores.copper ?? 0) >= WINDMILL_COST.copper
      && coins >= WINDMILL_COST.coins;

    const bundleRows = COMMUNITY_BUNDLES.map((b) => {
      const done = projects.completedBundles.has(b.id);
      const ready = !done && b.canDonate(inv);
      return `
        <div class="shop-item ${done ? 'shop-item-featured' : ''}">
          <div class="shop-item-icon">${b.icon}</div>
          <div class="shop-item-info">
            <div class="shop-item-name">${b.label} ${done ? '<span class="shop-owned">Completed</span>' : ''}</div>
            <div class="shop-item-desc">Needs: ${b.requirementText} · Perk: ${b.rewardLabel}</div>
          </div>
          <button type="button" class="btn btn-primary shop-buy-btn" data-bundle="${b.id}" ${!ready ? 'disabled' : ''}>
            ${done ? 'Done ✓' : 'Donate'}
          </button>
        </div>
      `;
    }).join('');

    this.listEl.innerHTML = `
      <div class="shop-item ${projects.lighthouseBuilt ? 'shop-item-featured' : ''}">
        <div class="shop-item-icon">🗼</div>
        <div class="shop-item-info">
          <div class="shop-item-name">Cliffside Lighthouse ${projects.lighthouseBuilt ? '<span class="shop-owned">Built</span>' : ''}</div>
          <div class="shop-item-desc">30 Wood · 10 Iron Ore · 400g — Unlocks Moonfish & Lantern Squid at night</div>
        </div>
        <button type="button" class="btn btn-amber shop-buy-btn" id="build-lh-btn" ${!canLH ? 'disabled' : ''}>
          ${projects.lighthouseBuilt ? 'Built ✓' : 'Build'}
        </button>
      </div>
      <div class="shop-item ${projects.windmillBuilt ? 'shop-item-featured' : ''}">
        <div class="shop-item-icon">🌾</div>
        <div class="shop-item-info">
          <div class="shop-item-name">Farm Windmill ${projects.windmillBuilt ? '<span class="shop-owned">Built</span>' : ''}</div>
          <div class="shop-item-desc">25 Wood · 8 Copper Ore · 350g — Mills crops overnight into Artisan Flour (145g)</div>
        </div>
        <button type="button" class="btn btn-amber shop-buy-btn" id="build-wm-btn" ${!canWM ? 'disabled' : ''}>
          ${projects.windmillBuilt ? 'Built ✓' : 'Build'}
        </button>
      </div>
      ${bundleRows}
    `;

    this.listEl.querySelector('#build-lh-btn')?.addEventListener('click', () => this.callbacks.onBuildLighthouse());
    this.listEl.querySelector('#build-wm-btn')?.addEventListener('click', () => this.callbacks.onBuildWindmill());
    this.listEl.querySelectorAll<HTMLButtonElement>('[data-bundle]').forEach((btn) => {
      btn.addEventListener('click', () => this.callbacks.onDonateBundle(btn.dataset.bundle as SeasonId));
    });
  }
}
