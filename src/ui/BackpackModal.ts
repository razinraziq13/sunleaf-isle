import type {
  ArtisanProductId,
  CropType,
  CuriosityId,
  DecorKind,
  DishId,
  IndoorFurnitureId,
  InventoryState,
  MachineKind,
  SnackId,
} from '../types';
import {
  ARTISAN_DEFS,
  ARTISAN_ORDER,
  BIOME_LABELS,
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
  SNACK_DEFS,
  SNACK_ORDER,
} from '../systems/ShopSystem';

export class BackpackModal {
  private readonly backdrop: HTMLElement;
  private readonly bodyEl: HTMLElement;
  public isOpen = false;

  constructor(
    root: HTMLElement,
    private readonly callbacks: {
      onSelectSeed: (type: CropType) => void;
      onSelectDecor: (kind: DecorKind) => void;
      onSelectMachine: (kind: MachineKind) => void;
      onSelectIndoor: (id: IndoorFurnitureId) => void;
      onEatSnack: (id: SnackId) => void;
      onEatDish: (id: DishId) => void;
      onEatFruit: (id: CuriosityId) => void;
      onEatArtisan: (id: ArtisanProductId) => void;
      onClose: () => void;
    },
  ) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'backpack-modal';
    this.backdrop.innerHTML = `
      <div class="shop-card" role="dialog" aria-modal="true" aria-labelledby="backpack-title">
        <div class="shop-header">
          <div>
            <h2 class="shop-title" id="backpack-title">Backpack</h2>
            <p class="shop-subtitle">Click seeds/decor to equip, or snacks/dishes to eat (+⚡)</p>
          </div>
          <button type="button" class="icon-btn" id="backpack-close-btn" aria-label="Close backpack">✕</button>
        </div>
        <div class="backpack-body" id="backpack-body"></div>
      </div>
    `;
    root.appendChild(this.backdrop);

    this.bodyEl = this.backdrop.querySelector('#backpack-body')!;
    this.backdrop.querySelector('#backpack-close-btn')!.addEventListener('click', (e) => {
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
    this.bodyEl.innerHTML = '';

    // 1. Café Snacks (click to eat!)
    const snackSec = this.makeSection('Café Snacks (Eat for Energy)');
    for (const id of SNACK_ORDER) {
      const def = SNACK_DEFS[id];
      const qty = inventory.snacks[id] ?? 0;
      snackSec.grid.appendChild(
        this.makeChip(`${def.icon} ${def.name} (+${def.energyRestore}⚡)`, `×${qty}`, qty > 0, qty > 0 ? () => this.callbacks.onEatSnack(id) : undefined),
      );
    }
    this.bodyEl.appendChild(snackSec.wrap);

    // 2. Ores & Gems
    const oreSec = this.makeSection('Cave Ores, Wood & Gems');
    oreSec.grid.appendChild(this.makeChip('Timber Wood', `×${inventory.wood ?? 0}`, (inventory.wood ?? 0) > 0));
    for (const id of ORE_ORDER) {
      const def = ORE_DEFS[id];
      const qty = inventory.ores[id] ?? 0;
      oreSec.grid.appendChild(this.makeChip(`${def.icon} ${def.name}`, `×${qty}`, qty > 0));
    }
    this.bodyEl.appendChild(oreSec.wrap);

    // 2a. Caught Bugs
    const bugSec = this.makeSection('Caught Bugs');
    for (const id of BUG_ORDER) {
      const def = BUG_DEFS[id];
      const qty = inventory.bugs[id] ?? 0;
      bugSec.grid.appendChild(this.makeChip(`${def.icon} ${def.name}`, `×${qty}`, qty > 0));
    }
    this.bodyEl.appendChild(bugSec.wrap);

    // 2b. Farm Machines & Sprinklers
    const machSec = this.makeSection('Machines & Sprinklers');
    for (const id of MACHINE_ORDER) {
      const def = MACHINE_DEFS[id];
      const qty = inventory.machines[id] ?? 0;
      machSec.grid.appendChild(
        this.makeChip(`${def.icon} ${def.shortName}`, `×${qty}`, qty > 0, qty > 0 ? () => {
          this.callbacks.onSelectMachine(id);
          this.callbacks.onClose();
        } : undefined),
      );
    }
    this.bodyEl.appendChild(machSec.wrap);

    // 2c. Artisan & Ranch Goods
    const artSec = this.makeSection('Artisan & Ranch Goods');
    for (const id of ARTISAN_ORDER) {
      const def = ARTISAN_DEFS[id];
      const qty = inventory.artisan[id] ?? 0;
      const edible = qty > 0 && !!def.energyRestore;
      artSec.grid.appendChild(
        this.makeChip(
          `${def.icon} ${def.name}${def.energyRestore ? ` (+${def.energyRestore}⚡)` : ''}`,
          `×${qty}`,
          qty > 0,
          edible ? () => this.callbacks.onEatArtisan(id) : undefined,
        ),
      );
    }
    this.bodyEl.appendChild(artSec.wrap);

    // 3. Seeds
    const seedSec = this.makeSection('Seeds');
    for (const id of CROP_ORDER) {
      const qty = inventory.seeds[id] ?? 0;
      seedSec.grid.appendChild(
        this.makeChip(`${CROP_DEFS[id].name}`, `×${qty}`, qty > 0, () => {
          this.callbacks.onSelectSeed(id);
          this.callbacks.onClose();
        }),
      );
    }
    this.bodyEl.appendChild(seedSec.wrap);

    // 4. Harvested Crops
    const cropSec = this.makeSection('Harvested Crops');
    for (const id of CROP_ORDER) {
      const def = CROP_DEFS[id];
      const qty = inventory.crops[id] ?? 0;
      cropSec.grid.appendChild(this.makeChip(`${def.name} (${def.sellPrice}g)`, `×${qty}`, qty > 0));
    }
    this.bodyEl.appendChild(cropSec.wrap);

    // 5. Caught Fish
    const fishSec = this.makeSection('Caught Fish');
    for (const id of FISH_ORDER) {
      const def = FISH_DEFS[id];
      const qty = inventory.fish[id] ?? 0;
      if (qty <= 0) continue;
      fishSec.grid.appendChild(this.makeChip(`${def.name} · ${BIOME_LABELS[def.biome]}`, `×${qty}`, true));
    }
    if (fishSec.grid.children.length === 0) {
      fishSec.grid.appendChild(this.makeChip('No fish yet', '0', false));
    }
    this.bodyEl.appendChild(fishSec.wrap);

    // 6. Curiosities & Fruit (fruit is edible!)
    const curSec = this.makeSection('Fruit, Eggs & Curiosities');
    for (const id of CURIOSITY_ORDER) {
      const def = CURIOSITY_DEFS[id];
      const qty = inventory.curiosities[id] ?? 0;
      const edible = qty > 0 && !!def.energyRestore;
      curSec.grid.appendChild(
        this.makeChip(
          `${def.icon} ${def.name}${def.energyRestore ? ` (+${def.energyRestore}⚡)` : ''}`,
          `×${qty}`,
          qty > 0,
          edible ? () => this.callbacks.onEatFruit(id) : undefined,
        ),
      );
    }
    this.bodyEl.appendChild(curSec.wrap);

    // 7. Cooked Dishes (click to eat!)
    const dishSec = this.makeSection('Cooked Dishes (Eat for Energy)');
    for (const id of DISH_ORDER) {
      const def = DISH_DEFS[id];
      const qty = inventory.dishes[id] ?? 0;
      dishSec.grid.appendChild(
        this.makeChip(`${def.icon} ${def.name} (+${def.energyRestore}⚡)`, `×${qty}`, qty > 0, qty > 0 ? () => this.callbacks.onEatDish(id) : undefined),
      );
    }
    this.bodyEl.appendChild(dishSec.wrap);

    // 8. Outdoor & Indoor Decor
    const decorSec = this.makeSection('Outdoor Decor');
    for (const id of DECOR_ORDER) {
      const qty = inventory.decors[id] ?? 0;
      decorSec.grid.appendChild(
        this.makeChip(DECOR_DEFS[id].name, `×${qty}`, qty > 0, () => {
          this.callbacks.onSelectDecor(id);
          this.callbacks.onClose();
        }),
      );
    }
    this.bodyEl.appendChild(decorSec.wrap);

    const indoorSec = this.makeSection('Indoor Furniture');
    for (const id of INDOOR_ORDER) {
      const qty = inventory.indoor[id] ?? 0;
      indoorSec.grid.appendChild(
        this.makeChip(INDOOR_DEFS[id].shortName, `×${qty}`, qty > 0, () => {
          this.callbacks.onSelectIndoor(id);
          this.callbacks.onClose();
        }),
      );
    }
    this.bodyEl.appendChild(indoorSec.wrap);
  }

  private makeSection(title: string): { wrap: HTMLElement; grid: HTMLElement } {
    const wrap = document.createElement('div');
    wrap.className = 'backpack-section';
    const heading = document.createElement('div');
    heading.className = 'backpack-heading';
    heading.textContent = title;
    const grid = document.createElement('div');
    grid.className = 'backpack-grid';
    wrap.append(heading, grid);
    return { wrap, grid };
  }

  private makeChip(label: string, count: string, hasSome: boolean, onClick?: () => void): HTMLElement {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = `backpack-chip${hasSome ? '' : ' empty'}${onClick ? ' clickable' : ''}`;
    el.innerHTML = `<span class="bp-name">${label}</span><span class="bp-qty">${count}</span>`;
    if (onClick) {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        onClick();
      });
    } else {
      el.disabled = true;
    }
    return el;
  }

  public close(): void {
    this.isOpen = false;
    this.backdrop.classList.remove('open');
  }
}
