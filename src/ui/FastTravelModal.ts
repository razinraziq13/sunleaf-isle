import type { FastTravelId } from '../types';
import type { FastTravelSignpost } from '../world/IslandGenerator';

const SIGNPOST_ICONS: Record<FastTravelId, string> = {
  homestead: '🏡',
  plaza: '🏪',
  pineWoods: '🌲',
  goldenCoast: '🏖️',
  westCove: '🌊',
  eastWilds: '🌿',
  beachPier: '⛴️',
  townSquare: '🏘️',
  grandpaFarm: '🌾',
  forestEdge: '🌲',
  minesBase: '⛰️',
  monsterOutpost: '⚔️',
  watchTower: '🚨',
};

export class FastTravelModal {
  private readonly backdrop: HTMLElement;
  private readonly listEl: HTMLElement;
  public isOpen = false;

  constructor(
    root: HTMLElement,
    private readonly callbacks: {
      onWarp: (id: FastTravelId) => void;
      onClose: () => void;
    },
  ) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'fast-travel-modal';
    this.backdrop.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="ft-title">
        <div class="modal-icon">🧭</div>
        <h2 class="modal-title" id="ft-title">Fast Travel</h2>
        <p class="modal-desc">Choose a signpost to travel to right away.</p>
        <div class="shop-list" id="ft-list" style="margin-bottom:14px;"></div>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" id="ft-close-btn">Cancel</button>
        </div>
      </div>
    `;
    root.appendChild(this.backdrop);
    this.listEl = this.backdrop.querySelector('#ft-list')!;

    this.backdrop.querySelector('#ft-close-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.close();
      callbacks.onClose();
    });
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) {
        this.close();
        callbacks.onClose();
      }
    });
  }

  public open(signposts: FastTravelSignpost[], currentId: FastTravelId): void {
    this.isOpen = true;
    this.listEl.innerHTML = '';
    for (const sp of signposts) {
      const isHere = sp.id === currentId;
      const row = document.createElement('div');
      row.className = 'shop-item';
      row.innerHTML = `
        <div class="shop-item-icon" style="font-size:21px;">${SIGNPOST_ICONS[sp.id]}</div>
        <div class="shop-item-info">
          <div class="shop-item-name">${sp.label} ${isHere ? '<span class="shop-owned">Here</span>' : ''}</div>
        </div>
        <button type="button" class="btn ${isHere ? 'btn-secondary' : 'btn-primary'} shop-buy-btn" ${isHere ? 'disabled' : ''}>
          ${isHere ? 'Current' : 'Go!'}
        </button>
      `;
      row.querySelector('button')!.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!isHere) {
          this.close();
          this.callbacks.onWarp(sp.id);
        }
      });
      this.listEl.appendChild(row);
    }
    this.backdrop.classList.add('open');
  }

  public close(): void {
    this.isOpen = false;
    this.backdrop.classList.remove('open');
  }
}
