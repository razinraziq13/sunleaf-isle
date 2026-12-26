export type LibraryTab = 'history' | 'crops' | 'secrets';

const LIBRARY_CONTENT: Record<LibraryTab, Array<{ icon: string; title: string; body: string }>> = {
  history: [
    {
      icon: '🏝️',
      title: 'The Founding of Sunleaf Isle',
      body: 'Generations ago, travelers followed golden lantern-light across the calm southern lagoon and settled the flat meadow west of the river.',
    },
    {
      icon: '🏘️',
      title: 'Sunlit Town Square',
      body: 'Pip’s General Store, Nora’s Bakery, Flora’s Flower Stall, and the Village School grew up around the animated stone fountain—a gathering spot for all neighbors.',
    },
    {
      icon: '🏛️',
      title: 'The Curator’s Promise',
      body: 'Donate 10 unique fish, bugs, fossils, gems, or crops to the Town Museum to restore the Farm Greenhouse where crops grow even through winter snow.',
    },
  ],
  crops: [
    {
      icon: '🌱',
      title: 'Turnips, Strawberries & Pumpkins',
      body: 'Turnips mature fast in 1 day, Strawberries regrow after every harvest, and Pumpkins fetch top coins for Autumn Harvest Market ribbons.',
    },
    {
      icon: '💧',
      title: 'Morning Dew & Sprinklers',
      body: 'Rainy days water every tilled tile automatically. On sunny mornings, Copper and Iron Sprinklers save energy by misting your fields at dawn.',
    },
    {
      icon: '🍯',
      title: 'Artisan Goods',
      body: 'Placing a Bee House within 3 tiles of a Flower Bed upgrades its harvest to fragrant Flower Honey for bonus gold.',
    },
  ],
  secrets: [
    {
      icon: '🎣',
      title: 'Waters of the Isle',
      body: 'Each water biome hides different fish—cast into the river, koi pond, southern ocean pier, glowing cave pool, and secret reef lagoon!',
    },
    {
      icon: '⛏️',
      title: 'Whispering Cave Depths',
      body: 'Climb the NE Lookout Cliff to enter Whispering Cave. Copper veins shine on Floors 1–3, Iron on 4–6, and Gold & rare gems deep below on Floors 7–10.',
    },
    {
      icon: '⛵',
      title: 'The Broken Pier Rowboat',
      body: 'Bring 20 Wood, 5 Iron Ore, and 200g to the rowboat at the tip of the Golden Coast pier to sail to the tropical Secret Reef Island.',
    },
  ],
};

export class LibraryModal {
  private readonly backdrop: HTMLElement;
  private readonly bodyEl: HTMLElement;
  private readonly tabBtns = new Map<LibraryTab, HTMLButtonElement>();
  public isOpen = false;
  private activeTab: LibraryTab = 'history';
  private readonly onClose?: () => void;

  constructor(root: HTMLElement, onClose?: () => void) {
    this.onClose = onClose;
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'library-modal';
    this.backdrop.innerHTML = `
      <div class="shop-card" role="dialog" aria-modal="true" aria-labelledby="library-title">
        <div class="shop-header">
          <div>
            <div class="shop-title" id="library-title">📚 Sunlit Town Library</div>
            <div class="shop-sub">Island lore, farming guides & fishing secrets</div>
          </div>
          <button type="button" class="icon-btn" id="library-close-btn" aria-label="Close library">✕</button>
        </div>
        <div class="shop-tabs" role="tablist">
          <button type="button" class="shop-tab active" data-ltab="history">History</button>
          <button type="button" class="shop-tab" data-ltab="crops">Farming</button>
          <button type="button" class="shop-tab" data-ltab="secrets">Secrets</button>
        </div>
        <div class="shop-list" id="library-body"></div>
      </div>
    `;
    root.appendChild(this.backdrop);
    this.bodyEl = this.backdrop.querySelector('#library-body')!;

    for (const tab of ['history', 'crops', 'secrets'] as LibraryTab[]) {
      const btn = this.backdrop.querySelector<HTMLButtonElement>(`[data-ltab="${tab}"]`)!;
      btn.addEventListener('click', () => {
        this.activeTab = tab;
        this.render();
      });
      this.tabBtns.set(tab, btn);
    }

    this.backdrop.querySelector('#library-close-btn')!.addEventListener('click', () => this.close());
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.close();
    });
  }

  public open(tab: LibraryTab = 'history'): void {
    this.activeTab = tab;
    this.isOpen = true;
    this.render();
    this.backdrop.classList.add('open');
  }

  public close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.backdrop.classList.remove('open');
    this.onClose?.();
  }

  private render(): void {
    for (const [tab, btn] of this.tabBtns.entries()) {
      btn.classList.toggle('active', tab === this.activeTab);
    }
    this.bodyEl.innerHTML = LIBRARY_CONTENT[this.activeTab]
      .map(
        (entry) => `
          <div class="shop-item">
            <div class="shop-item-icon">${entry.icon}</div>
            <div class="shop-item-info">
              <div class="shop-item-name">${entry.title}</div>
              <div class="shop-item-desc">${entry.body}</div>
            </div>
          </div>
        `,
      )
      .join('');
  }
}
