import type { DishId, InventoryState } from '../types';
import { canCookRecipe, DISH_DEFS, getIngredientHave, RECIPES } from '../systems/ShopSystem';

export class CookingModal {
  private readonly backdrop: HTMLElement;
  private readonly listEl: HTMLElement;
  public isOpen = false;

  constructor(
    root: HTMLElement,
    private readonly callbacks: {
      onCook: (dishId: DishId) => void;
      onClose: () => void;
    },
  ) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'cooking-modal';
    this.backdrop.innerHTML = `
      <div class="shop-card" role="dialog" aria-modal="true" aria-labelledby="cooking-title">
        <div class="shop-header">
          <div>
            <h2 class="shop-title" id="cooking-title">Campfire Cooking Pot</h2>
            <p class="shop-subtitle">Turn harvests & catches into cozy dishes</p>
          </div>
          <button type="button" class="icon-btn" id="cooking-close-btn" aria-label="Close cooking modal">✕</button>
        </div>
        <div class="shop-list" id="cooking-list"></div>
      </div>
    `;
    root.appendChild(this.backdrop);

    this.listEl = this.backdrop.querySelector('#cooking-list')!;
    this.backdrop.querySelector('#cooking-close-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onClose();
    });
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) callbacks.onClose();
    });
  }

  public open(inventory: InventoryState): void {
    this.isOpen = true;
    this.render(inventory);
    this.backdrop.classList.add('open');
  }

  public render(inventory: InventoryState): void {
    this.listEl.innerHTML = '';
    for (const recipe of RECIPES) {
      const def = DISH_DEFS[recipe.dishId];
      const ready = canCookRecipe(recipe, inventory);
      const owned = inventory.dishes[recipe.dishId] ?? 0;
      const ingText = recipe.ingredients
        .map((ing) => `${ing.label} (${getIngredientHave(ing, inventory)}/${ing.qty})`)
        .join(' + ');

      const row = document.createElement('div');
      row.className = 'shop-item';
      row.innerHTML = `
        <div class="shop-item-icon" style="font-size:22px;">${def.icon}</div>
        <div class="shop-item-info">
          <div class="shop-item-name">${def.name} <span class="shop-owned">Own: ${owned}</span></div>
          <div class="shop-item-desc">${ingText} · Sells for ${def.sellPrice}g</div>
        </div>
        <button type="button" class="btn btn-amber shop-buy-btn" ${ready ? '' : 'disabled'}>Cook!</button>
      `;
      row.querySelector('.shop-buy-btn')!.addEventListener('click', (e) => {
        e.stopPropagation();
        if (ready) this.callbacks.onCook(recipe.dishId);
      });
      this.listEl.appendChild(row);
    }
  }

  public close(): void {
    this.isOpen = false;
    this.backdrop.classList.remove('open');
  }
}
