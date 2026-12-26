const MATCH_ICONS = ['🥕', '🐠', '☕', '🌿', '🍯', '🍓'];

export class CafeGameModal {
  private readonly backdrop: HTMLElement;
  private readonly gridEl: HTMLElement;
  private readonly timerEl: HTMLElement;
  public isOpen = false;
  private timerId?: number;
  private timeLeft = 45;
  private flipped: number[] = [];
  private matched = new Set<number>();
  private deck: string[] = [];
  private locked = false;

  constructor(
    root: HTMLElement,
    private readonly onWin: (coinsEarned: number) => void,
    private readonly onClose: () => void,
  ) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'cafe-game-modal';
    this.backdrop.innerHTML = `
      <div class="shop-card" role="dialog" aria-modal="true" aria-labelledby="cafegame-title" style="max-width:460px;">
        <div class="shop-header">
          <div>
            <h2 class="shop-title" id="cafegame-title">☕ Cozy Match</h2>
            <p class="shop-subtitle">Match all 6 pairs before time runs out!</p>
          </div>
          <div class="shop-header-right">
            <span class="shop-coins">⏱ <span id="cg-timer">45</span>s</span>
            <button type="button" class="icon-btn" id="cg-close" aria-label="Close mini-game">✕</button>
          </div>
        </div>
        <div class="match-grid" id="cg-grid"></div>
      </div>
    `;
    root.appendChild(this.backdrop);
    this.gridEl = this.backdrop.querySelector('#cg-grid')!;
    this.timerEl = this.backdrop.querySelector('#cg-timer')!;
    this.backdrop.querySelector('#cg-close')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.close();
      this.onClose();
    });
  }

  public open(): void {
    this.isOpen = true;
    this.timeLeft = 45;
    this.flipped = [];
    this.matched.clear();
    this.locked = false;
    this.deck = [...MATCH_ICONS, ...MATCH_ICONS].sort(() => Math.random() - 0.5);
    this.render();
    this.backdrop.classList.add('open');
    if (this.timerId) window.clearInterval(this.timerId);
    this.timerId = window.setInterval(() => {
      if (!this.isOpen) return;
      this.timeLeft--;
      this.timerEl.textContent = String(this.timeLeft);
      if (this.timeLeft <= 0) {
        this.close();
        this.onClose();
      }
    }, 1000);
  }

  private render(): void {
    this.timerEl.textContent = String(this.timeLeft);
    this.gridEl.innerHTML = '';
    this.deck.forEach((icon, i) => {
      const shown = this.flipped.includes(i) || this.matched.has(i);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `match-card${shown ? ' flipped' : ''}${this.matched.has(i) ? ' matched' : ''}`;
      btn.textContent = shown ? icon : '✿';
      btn.onclick = () => this.flip(i);
      this.gridEl.appendChild(btn);
    });
  }

  private flip(idx: number): void {
    if (this.locked || this.matched.has(idx) || this.flipped.includes(idx)) return;
    this.flipped.push(idx);
    this.render();
    if (this.flipped.length < 2) return;
    const [a, b] = this.flipped;
    if (this.deck[a] === this.deck[b]) {
      this.matched.add(a);
      this.matched.add(b);
      this.flipped = [];
      this.render();
      if (this.matched.size === this.deck.length) {
        const reward = Math.max(30, Math.min(80, 30 + this.timeLeft));
        window.setTimeout(() => {
          this.close();
          this.onWin(reward);
        }, 320);
      }
    } else {
      this.locked = true;
      window.setTimeout(() => {
        this.flipped = [];
        this.locked = false;
        this.render();
      }, 550);
    }
  }

  public close(): void {
    this.isOpen = false;
    if (this.timerId) {
      window.clearInterval(this.timerId);
      this.timerId = undefined;
    }
    this.backdrop.classList.remove('open');
  }
}
