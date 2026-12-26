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
  DISH_DEFS,
  DISH_ORDER,
  FISH_DEFS,
  FISH_ORDER,
} from '../systems/ShopSystem';

type JournalTab = 'crops' | 'fish' | 'bugs' | 'curiosities' | 'dishes' | 'artisan';

const CROP_EMOJI: Record<string, string> = {
  turnip: '🥕',
  strawberry: '🍓',
  pumpkin: '🎃',
};

const FISH_EMOJI: Record<string, string> = {
  minnow: '🐟',
  riverTrout: '🐟',
  salmon: '🐠',
  koi: '🐠',
  goldenCarp: '🐡',
  seaBass: '🐟',
  redSnapper: '🐠',
  blueMarlin: '🦈',
  caveGoby: '🐟',
  crystalEel: '🐍',
  ghostfish: '👻',
  clownfish: '🐠',
  mantaRay: '🦈',
  parrotfish: '🐡',
};

export const TOTAL_JOURNAL_ITEMS =
  CROP_ORDER.length + FISH_ORDER.length + BUG_ORDER.length + CURIOSITY_ORDER.length + DISH_ORDER.length + ARTISAN_ORDER.length;

export class JournalModal {
  private readonly backdrop: HTMLElement;
  private readonly progressEl: HTMLElement;
  private readonly listEl: HTMLElement;
  private readonly tabBtns: Record<JournalTab, HTMLButtonElement>;
  private activeTab: JournalTab = 'crops';
  private discovered = new Set<string>();
  public isOpen = false;

  constructor(root: HTMLElement, onClose?: () => void) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'journal-modal';
    this.backdrop.innerHTML = `
      <div class="shop-card" role="dialog" aria-modal="true" aria-labelledby="journal-title">
        <div class="shop-header">
          <div>
            <h2 class="shop-title" id="journal-title">Collection Journal</h2>
            <p class="shop-subtitle" id="journal-progress">0 / ${TOTAL_JOURNAL_ITEMS} Discovered</p>
          </div>
          <button type="button" class="icon-btn" id="journal-close-btn" aria-label="Close journal">✕</button>
        </div>
        <div class="shop-tabs">
          <button type="button" class="shop-tab active" data-jtab="crops">Crops</button>
          <button type="button" class="shop-tab" data-jtab="fish">Fish</button>
          <button type="button" class="shop-tab" data-jtab="bugs">Bugs</button>
          <button type="button" class="shop-tab" data-jtab="curiosities">Curiosities</button>
          <button type="button" class="shop-tab" data-jtab="dishes">Dishes</button>
          <button type="button" class="shop-tab" data-jtab="artisan">Artisan</button>
        </div>
        <div class="shop-list" id="journal-list"></div>
      </div>
    `;
    root.appendChild(this.backdrop);

    this.progressEl = this.backdrop.querySelector('#journal-progress')!;
    this.listEl = this.backdrop.querySelector('#journal-list')!;
    this.tabBtns = {
      crops: this.backdrop.querySelector('[data-jtab="crops"]')!,
      fish: this.backdrop.querySelector('[data-jtab="fish"]')!,
      bugs: this.backdrop.querySelector('[data-jtab="bugs"]')!,
      curiosities: this.backdrop.querySelector('[data-jtab="curiosities"]')!,
      dishes: this.backdrop.querySelector('[data-jtab="dishes"]')!,
      artisan: this.backdrop.querySelector('[data-jtab="artisan"]')!,
    };

    for (const tab of ['crops', 'fish', 'bugs', 'curiosities', 'dishes', 'artisan'] as JournalTab[]) {
      this.tabBtns[tab].addEventListener('click', (e) => {
        e.stopPropagation();
        this.activeTab = tab;
        this.syncTabHighlight();
        this.render();
      });
    }

    this.backdrop.querySelector('#journal-close-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.close();
      onClose?.();
    });
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) {
        this.close();
        onClose?.();
      }
    });
  }

  private syncTabHighlight(): void {
    for (const k of ['crops', 'fish', 'bugs', 'curiosities', 'dishes', 'artisan'] as JournalTab[]) {
      this.tabBtns[k].classList.toggle('active', k === this.activeTab);
    }
  }

  public open(discovered: Set<string>): void {
    this.discovered = discovered;
    this.isOpen = true;
    this.syncTabHighlight();
    this.render();
    this.backdrop.classList.add('open');
  }

  private render(): void {
    this.progressEl.textContent = `${this.discovered.size} / ${TOTAL_JOURNAL_ITEMS} Discovered`;
    this.listEl.innerHTML = '';

    const addEntry = (key: string, icon: string, name: string, desc: string, sellPrice: number): void => {
      const unlocked = this.discovered.has(key);
      const row = document.createElement('div');
      row.className = `shop-item${unlocked ? '' : ' journal-locked'}`;
      row.innerHTML = `
        <div class="shop-item-icon" style="font-size:21px;${unlocked ? '' : 'filter:grayscale(1) opacity(0.35);'}">${unlocked ? icon : '❓'}</div>
        <div class="shop-item-info">
          <div class="shop-item-name">${unlocked ? name : '???'}</div>
          <div class="shop-item-desc">${unlocked ? `${desc} · Sells for ${sellPrice}g` : desc}</div>
        </div>
        ${unlocked ? '<span class="shop-owned">✓ Found</span>' : ''}
      `;
      this.listEl.appendChild(row);
    };

    if (this.activeTab === 'crops') {
      for (const id of CROP_ORDER) {
        const d = CROP_DEFS[id];
        addEntry(`crop:${id}`, CROP_EMOJI[id], d.name, d.description, d.sellPrice);
      }
    } else if (this.activeTab === 'fish') {
      for (const id of FISH_ORDER) {
        const d = FISH_DEFS[id];
        const unlocked = this.discovered.has(`fish:${id}`);
        addEntry(
          `fish:${id}`,
          FISH_EMOJI[id] ?? '🐟',
          d.name,
          unlocked ? `${BIOME_LABELS[d.biome]} catch${d.isRare ? ' · Rare' : ''}` : `Habitat: ${BIOME_LABELS[d.biome]}`,
          d.sellPrice,
        );
      }
    } else if (this.activeTab === 'bugs') {
      for (const id of BUG_ORDER) {
        const d = BUG_DEFS[id];
        addEntry(`bug:${id}`, d.icon, d.name, d.description, d.sellPrice);
      }
    } else if (this.activeTab === 'curiosities') {
      for (const id of CURIOSITY_ORDER) {
        const d = CURIOSITY_DEFS[id];
        addEntry(`curiosity:${id}`, d.icon, d.name, d.description, d.sellPrice);
      }
    } else if (this.activeTab === 'dishes') {
      for (const id of DISH_ORDER) {
        const d = DISH_DEFS[id];
        addEntry(`dish:${id}`, d.icon, d.name, d.description, d.sellPrice);
      }
    } else {
      for (const id of ARTISAN_ORDER) {
        const d = ARTISAN_DEFS[id];
        addEntry(`artisan:${id}`, d.icon, d.name, d.description, d.sellPrice);
      }
    }
  }

  public close(): void {
    this.isOpen = false;
    this.backdrop.classList.remove('open');
  }
}
