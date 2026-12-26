export interface PetModalCallbacks {
  onRenamePuppy: (name: string) => void;
  onFeedTreat: () => void;
  onAdoptCat: (name: string) => void;
  onClose: () => void;
}

export class PetModal {
  private readonly backdrop: HTMLElement;
  private readonly bodyEl: HTMLElement;
  private readonly callbacks: PetModalCallbacks;
  public isOpen = false;

  constructor(root: HTMLElement, callbacks: PetModalCallbacks) {
    this.callbacks = callbacks;
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'pet-modal';
    this.backdrop.innerHTML = `
      <div class="shop-card" role="dialog" aria-modal="true" aria-labelledby="pet-title">
        <div class="shop-header">
          <div>
            <div class="shop-title" id="pet-title">🐾 Pet Companion</div>
            <div class="shop-sub">Name, treat & befriend your island pets</div>
          </div>
          <button type="button" class="icon-btn" id="pet-close-btn" aria-label="Close pet menu">✕</button>
        </div>
        <div id="pet-body" class="shop-list"></div>
      </div>
    `;
    root.appendChild(this.backdrop);
    this.bodyEl = this.backdrop.querySelector('#pet-body')!;
    this.backdrop.querySelector('#pet-close-btn')!.addEventListener('click', () => this.close());
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.close();
    });
  }

  public open(opts: {
    puppyName: string;
    catAdopted: boolean;
    catName: string;
    petHearts: number;
    treatCount: number;
    coins: number;
  }): void {
    this.isOpen = true;
    const hearts = '♥'.repeat(Math.min(5, opts.petHearts)) + '♡'.repeat(Math.max(0, 5 - opts.petHearts));
    this.bodyEl.innerHTML = `
      <div class="shop-item">
        <div class="shop-item-icon">🐶</div>
        <div class="shop-item-info">
          <div class="shop-item-name">${opts.puppyName} <span class="shop-owned">${hearts}</span></div>
          <div class="shop-item-desc">${opts.petHearts >= 2 ? 'Sniffs out nearby buried Dig Spots!' : 'Reach 2 hearts to unlock Dig Spot sniffing.'}</div>
          <div style="display:flex;gap:6px;margin-top:6px;">
            <input id="puppy-name-input" maxlength="16" value="${opts.puppyName}" style="padding:4px 8px;border-radius:8px;border:1.5px solid #d5be98;max-width:150px;" />
            <button type="button" class="btn btn-secondary" id="puppy-rename-btn" style="padding:4px 10px;font-size:12px;">Save Name</button>
          </div>
        </div>
      </div>
      <div class="shop-item">
        <div class="shop-item-icon">🦴</div>
        <div class="shop-item-info">
          <div class="shop-item-name">Feed Pet Treat <span class="shop-owned">×${opts.treatCount}</span></div>
          <div class="shop-item-desc">Grants +1 Pet Heart! Buy treats at Pip's Store or Nora's Bakery.</div>
        </div>
        <button type="button" class="btn btn-primary shop-buy-btn" id="pet-feed-btn" ${opts.treatCount <= 0 ? 'disabled' : ''}>Feed</button>
      </div>
      <div class="shop-item ${opts.catAdopted ? 'shop-item-featured' : ''}">
        <div class="shop-item-icon">🐱</div>
        <div class="shop-item-info">
          <div class="shop-item-name">${opts.catAdopted ? `${opts.catName} (Adopted!)` : 'Adopt Cozy Island Cat'}</div>
          <div class="shop-item-desc">${opts.catAdopted ? 'Your calico kitty wanders happily beside you!' : 'Cost: 120g · Needs 2 Pet Hearts'}</div>
        </div>
        <button type="button" class="btn btn-amber shop-buy-btn" id="adopt-cat-btn" ${(opts.catAdopted || opts.coins < 120 || opts.petHearts < 2) ? 'disabled' : ''}>
          ${opts.catAdopted ? 'Adopted ✓' : 'Adopt (120g)'}
        </button>
      </div>
    `;

    this.bodyEl.querySelector('#puppy-rename-btn')?.addEventListener('click', () => {
      const val = (this.bodyEl.querySelector('#puppy-name-input') as HTMLInputElement).value.trim().replace(/[<>]/g, '');
      if (val) this.callbacks.onRenamePuppy(val);
    });
    this.bodyEl.querySelector('#pet-feed-btn')?.addEventListener('click', () => this.callbacks.onFeedTreat());
    this.bodyEl.querySelector('#adopt-cat-btn')?.addEventListener('click', () => this.callbacks.onAdoptCat('Mochi'));
    this.backdrop.classList.add('open');
  }

  public close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.backdrop.classList.remove('open');
    this.callbacks.onClose();
  }
}
