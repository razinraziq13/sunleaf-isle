import type { IndoorFurnitureId, InventoryState } from '../types';
import { INDOOR_DEFS, INDOOR_ORDER } from '../systems/ShopSystem';
import { INDOOR_ICONS } from './ShopModal';

export class InteriorDecorBar {
  private readonly wrap: HTMLElement;
  private readonly buttons = new Map<IndoorFurnitureId, HTMLButtonElement>();
  private readonly badges = new Map<IndoorFurnitureId, HTMLElement>();

  constructor(
    root: HTMLElement,
    callbacks: {
      onSelectFurniture: (id: IndoorFurnitureId) => void;
      onPlace: () => void;
      onRotate: () => void;
      onPickup: () => void;
      onDone: () => void;
    },
  ) {
    this.wrap = document.createElement('div');
    this.wrap.className = 'decor-bar-wrap';
    this.wrap.id = 'interior-decor-bar';

    const hints = document.createElement('div');
    hints.className = 'decor-bar-hints';
    hints.innerHTML = `
      <button type="button" class="decor-action-pill primary" id="decor-place-btn">Place</button>
      <button type="button" class="decor-action-pill" id="decor-rotate-btn">Rotate 90°<span class="key-hint"> [R]</span></button>
      <button type="button" class="decor-action-pill" id="decor-pickup-btn">Pick Up<span class="key-hint"> [X]</span></button>
      <button type="button" class="decor-action-pill" id="decor-done-btn">Done<span class="key-hint"> [B]</span></button>
    `;
    this.wrap.appendChild(hints);

    const row = document.createElement('div');
    row.className = 'hotbar-wrap static';

    for (const id of INDOOR_ORDER) {
      const def = INDOOR_DEFS[id];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hotbar-slot';
      btn.dataset.furniture = id;
      btn.innerHTML = `
        <span class="slot-badge" data-fbadge="${id}">0</span>
        <span class="slot-icon">${INDOOR_ICONS[id]}</span>
        <span class="slot-label">${def.shortName}</span>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        callbacks.onSelectFurniture(id);
      });
      row.appendChild(btn);
      this.buttons.set(id, btn);
      this.badges.set(id, btn.querySelector(`[data-fbadge="${id}"]`)!);
    }

    this.wrap.appendChild(row);
    root.appendChild(this.wrap);

    hints.querySelector('#decor-place-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onPlace();
    });
    hints.querySelector('#decor-rotate-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onRotate();
    });
    hints.querySelector('#decor-pickup-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onPickup();
    });
    hints.querySelector('#decor-done-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onDone();
    });
  }

  public update(visible: boolean, activeId: IndoorFurnitureId, inventory: InventoryState): void {
    this.wrap.classList.toggle('visible', visible);
    if (!visible) return;
    for (const id of INDOOR_ORDER) {
      this.buttons.get(id)!.classList.toggle('active', id === activeId);
      const count = inventory.indoor[id] ?? 0;
      this.badges.get(id)!.textContent = count > 0 ? `×${count}` : `${INDOOR_DEFS[id].price}g`;
    }
  }
}
