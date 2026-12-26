import type { SeasonId } from '../types';
import { FESTIVAL_INFO } from '../systems/FestivalSystem';

export class FestivalModal {
  private readonly backdrop: HTMLElement;
  private readonly titleEl: HTMLElement;
  private readonly bodyEl: HTMLElement;
  public isOpen = false;

  constructor(
    root: HTMLElement,
    private readonly callbacks: {
      onStartSummerContest: () => void;
      onSubmitAutumnEntry: () => void;
      onOpenWinterGift: () => void;
      onClose: () => void;
    },
  ) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'festival-modal';
    this.backdrop.innerHTML = `
      <div class="shop-card" role="dialog" aria-modal="true" aria-labelledby="fest-title">
        <div class="shop-header">
          <div>
            <h2 class="shop-title" id="fest-title">Seasonal Festival</h2>
            <p class="shop-subtitle">Day 7 celebration in Sunleaf Isle!</p>
          </div>
          <button type="button" class="icon-btn" id="fest-close-btn" aria-label="Close festival modal">✕</button>
        </div>
        <div class="shop-list" id="fest-body"></div>
      </div>
    `;
    root.appendChild(this.backdrop);
    this.titleEl = this.backdrop.querySelector('#fest-title')!;
    this.bodyEl = this.backdrop.querySelector('#fest-body')!;

    this.backdrop.querySelector('#fest-close-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onClose();
    });
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.callbacks.onClose();
    });
  }

  public open(
    season: SeasonId,
    completed: boolean,
    tokensCollected: number,
    hasAutumnEntry: boolean,
    contestActive: boolean,
  ): void {
    this.isOpen = true;
    this.render(season, completed, tokensCollected, hasAutumnEntry, contestActive);
    this.backdrop.classList.add('open');
  }

  public render(
    season: SeasonId,
    completed: boolean,
    tokensCollected: number,
    hasAutumnEntry: boolean,
    contestActive: boolean,
  ): void {
    const info = FESTIVAL_INFO[season];
    this.titleEl.textContent = `${info.icon} ${info.name}`;
    this.bodyEl.innerHTML = '';

    const card = document.createElement('div');
    card.className = 'shop-item shop-item-featured';
    let actionHtml = '';
    if (completed) {
      actionHtml = `<span class="shop-owned">✓ Won!</span>`;
    } else if (season === 'spring') {
      actionHtml = `<span class="shop-owned">${tokensCollected} / 5 Found</span>`;
    } else if (season === 'summer') {
      actionHtml = `<button type="button" class="btn btn-amber shop-buy-btn" id="fest-summer-btn" ${contestActive ? 'disabled' : ''}>${contestActive ? 'Contest Active!' : 'Start 60s Contest'}</button>`;
    } else if (season === 'autumn') {
      actionHtml = `<button type="button" class="btn btn-amber shop-buy-btn" id="fest-autumn-btn" ${hasAutumnEntry ? '' : 'disabled'}>${hasAutumnEntry ? 'Submit Best Entry' : 'Need Crop / Dish'}</button>`;
    } else {
      actionHtml = `<button type="button" class="btn btn-amber shop-buy-btn" id="fest-winter-btn">Open Secret Gift!</button>`;
    }

    card.innerHTML = `
      <div class="shop-item-icon" style="font-size:28px;">${info.icon}</div>
      <div class="shop-item-info">
        <div class="shop-item-name">${info.name}</div>
        <div class="shop-item-desc">${info.summary}</div>
        <div class="shop-item-desc" style="font-weight:800;margin-top:4px;">Prize: ${info.rewardLabel}</div>
      </div>
      ${actionHtml}
    `;
    card.querySelector('#fest-summer-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onStartSummerContest();
    });
    card.querySelector('#fest-autumn-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onSubmitAutumnEntry();
    });
    card.querySelector('#fest-winter-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onOpenWinterGift();
    });
    this.bodyEl.appendChild(card);
  }

  public close(): void {
    this.isOpen = false;
    this.backdrop.classList.remove('open');
  }
}
