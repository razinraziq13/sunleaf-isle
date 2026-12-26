export class NoteModal {
  private readonly backdrop: HTMLElement;
  private readonly iconEl: HTMLElement;
  private readonly titleEl: HTMLElement;
  private readonly bodyEl: HTMLElement;
  private readonly badgeEl: HTMLElement;
  public isOpen = false;

  constructor(root: HTMLElement, onClose?: () => void) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'note-modal';
    this.backdrop.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="note-title">
        <div class="modal-icon" id="note-icon">📜</div>
        <h2 class="modal-title" id="note-title">Cozy Note</h2>
        <p class="modal-desc" id="note-body"></p>
        <div class="modal-summary" id="note-badge" style="display:none;"></div>
        <div class="modal-actions">
          <button type="button" class="btn btn-primary" id="note-close-btn">Got it!</button>
        </div>
      </div>
    `;
    root.appendChild(this.backdrop);

    this.iconEl = this.backdrop.querySelector('#note-icon')!;
    this.titleEl = this.backdrop.querySelector('#note-title')!;
    this.bodyEl = this.backdrop.querySelector('#note-body')!;
    this.badgeEl = this.backdrop.querySelector('#note-badge')!;

    this.backdrop.querySelector('#note-close-btn')!.addEventListener('click', (e) => {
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

  public open(icon: string, title: string, body: string, badge?: string): void {
    this.isOpen = true;
    this.iconEl.textContent = icon;
    this.titleEl.textContent = title;
    this.bodyEl.textContent = body;
    if (badge) {
      this.badgeEl.style.display = 'block';
      this.badgeEl.textContent = badge;
    } else {
      this.badgeEl.style.display = 'none';
    }
    this.backdrop.classList.add('open');
  }

  public close(): void {
    this.isOpen = false;
    this.backdrop.classList.remove('open');
  }
}
