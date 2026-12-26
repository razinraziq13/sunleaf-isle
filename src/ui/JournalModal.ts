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

import { renderScrapbook } from './ScrapbookModal';
import type { ScrapbookPhoto } from '../types';

type JournalTab = 'crops' | 'fish' | 'bugs' | 'curiosities' | 'dishes' | 'artisan' | 'photos' | 'scrapbook';

export interface ScrapbookData {
  unlocked: Set<string>;
  unlockedTitles: string[];
  activeTitle: string;
  day: number;
  cropsHarvested: number;
  fishCaught: number;
  dishesCooked: number;
  bugsCaught: number;
  closestFriend: string;
  photos: ScrapbookPhoto[];
  onSelectTitle: (title: string) => void;
}

const PHOTO_SUBJECTS: { id: string; icon: string; name: string; desc: string }[] = [
  { id: 'wildlife_deer', icon: '🦌', name: 'Woodland Deer', desc: 'Whispering Pine Woods' },
  { id: 'wildlife_squirrel', icon: '🐿️', name: 'Pine Squirrel', desc: 'Whispering Pine Woods' },
  { id: 'wildlife_crab', icon: '🦀', name: 'Sand Crab', desc: 'Golden Coast shoreline' },
  { id: 'wildlife_seagull', icon: '🕊️', name: 'Coastal Seagull', desc: 'Circling over the ocean' },
  { id: 'wildlife_fox', icon: '🦊', name: 'Red Fox', desc: 'Wildflower Meadow / Riverlands' },
  { id: 'wildlife_frog', icon: '🐸', name: 'Pond Frog', desc: 'Near river & pond banks' },
  { id: 'wildlife_bunny', icon: '🐰', name: 'Meadow Bunny', desc: 'Hopping around grassy clearings' },
  { id: 'wildlife_duck', icon: '🦆', name: 'River Duck', desc: 'Waddling near water edges' },
  { id: 'landmark_lighthouse', icon: '🚨', name: 'Cliffside Lighthouse', desc: 'Repair on Lookout Cliff' },
  { id: 'landmark_waterfall', icon: '💦', name: 'Island Waterfall', desc: 'Lookout Cliff cascade' },
];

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
  private scrapbookData?: ScrapbookData;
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
          <button type="button" class="shop-tab" data-jtab="photos">Photos</button>
          <button type="button" class="shop-tab" data-jtab="scrapbook">Scrapbook</button>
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
      photos: this.backdrop.querySelector('[data-jtab="photos"]')!,
      scrapbook: this.backdrop.querySelector('[data-jtab="scrapbook"]')!,
    };

    for (const tab of ['crops', 'fish', 'bugs', 'curiosities', 'dishes', 'artisan', 'photos', 'scrapbook'] as JournalTab[]) {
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
    for (const k of ['crops', 'fish', 'bugs', 'curiosities', 'dishes', 'artisan', 'photos', 'scrapbook'] as JournalTab[]) {
      this.tabBtns[k].classList.toggle('active', k === this.activeTab);
    }
  }

  public open(discovered: Set<string>, scrapbook?: ScrapbookData): void {
    this.discovered = discovered;
    this.scrapbookData = scrapbook;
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
    } else if (this.activeTab === 'artisan') {
      for (const id of ARTISAN_ORDER) {
        const d = ARTISAN_DEFS[id];
        addEntry(`artisan:${id}`, d.icon, d.name, d.description, d.sellPrice);
      }
    } else if (this.activeTab === 'photos') {
      for (const p of PHOTO_SUBJECTS) {
        const key = `photo:${p.id}`;
        const unlocked = this.discovered.has(key);
        const row = document.createElement('div');
        row.className = `shop-item${unlocked ? '' : ' journal-locked'}`;
        row.innerHTML = `
          <div class="shop-item-icon" style="font-size:21px;${unlocked ? '' : 'filter:grayscale(1) opacity(0.35);'}">${unlocked ? p.icon : '📷'}</div>
          <div class="shop-item-info">
            <div class="shop-item-name">${unlocked ? p.name : 'Unphotographed'}</div>
            <div class="shop-item-desc">${p.desc}</div>
          </div>
          ${unlocked ? '<span class="shop-owned">✓ Snapped</span>' : ''}
        `;
        this.listEl.appendChild(row);
      }
    } else if (this.scrapbookData) {
      renderScrapbook(this.listEl, this.scrapbookData);
    }
  }

  public close(): void {
    this.isOpen = false;
    this.backdrop.classList.remove('open');
  }
}
