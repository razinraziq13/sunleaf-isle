import type { MailLetter } from '../types';

export class MailboxModal {
  private readonly backdrop: HTMLElement;
  private readonly listEl: HTMLElement;
  public isOpen = false;

  constructor(
    root: HTMLElement,
    private readonly callbacks: {
      onClaim: (id: string) => void;
      onClose: () => void;
    },
  ) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'mailbox-modal';
    this.backdrop.innerHTML = `
      <div class="shop-card" role="dialog" aria-modal="true" aria-labelledby="mailbox-title">
        <div class="shop-header">
          <div>
            <h2 class="shop-title" id="mailbox-title">Cottage Mailbox</h2>
            <p class="shop-subtitle">Letters & gifts from Sunleaf Isle neighbors</p>
          </div>
          <button type="button" class="icon-btn" id="mailbox-close-btn" aria-label="Close mailbox">✕</button>
        </div>
        <div class="shop-list" id="mailbox-list"></div>
      </div>
    `;
    root.appendChild(this.backdrop);
    this.listEl = this.backdrop.querySelector('#mailbox-list')!;

    this.backdrop.querySelector('#mailbox-close-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onClose();
    });
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.callbacks.onClose();
    });
  }

  public open(letters: MailLetter[]): void {
    this.isOpen = true;
    this.render(letters);
    this.backdrop.classList.add('open');
  }

  public render(letters: MailLetter[]): void {
    this.listEl.innerHTML = '';
    if (letters.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'shop-empty';
      empty.textContent = 'No mail today! Keep exploring & befriending villagers.';
      this.listEl.appendChild(empty);
      return;
    }

    for (const l of letters) {
      const row = document.createElement('div');
      row.className = `shop-item${!l.read || (l.reward && !l.claimed) ? ' shop-item-featured' : ''}`;
      row.innerHTML = `
        <div class="shop-item-icon" style="font-size:22px;">✉️</div>
        <div class="shop-item-info">
          <div class="shop-item-name">${l.title} ${!l.read ? '<span class="shop-owned">NEW</span>' : ''}</div>
          <div class="shop-item-desc" style="font-weight:700;">From: ${l.sender}</div>
          <div class="shop-item-desc" style="margin-top:3px;">${l.body}</div>
        </div>
        ${
          l.reward && !l.claimed
            ? `<button type="button" class="btn btn-amber shop-buy-btn">Claim ${l.reward.label}</button>`
            : l.reward
              ? `<span class="shop-owned">✓ Claimed</span>`
              : ''
        }
      `;
      row.querySelector('.shop-buy-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.callbacks.onClaim(l.id);
      });
      this.listEl.appendChild(row);
    }
  }

  public close(): void {
    this.isOpen = false;
    this.backdrop.classList.remove('open');
  }
}
