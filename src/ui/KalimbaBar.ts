import { KALIMBA_NOTES } from '../systems/InstrumentSystem';

export class KalimbaBar {
  private readonly el: HTMLElement;
  public isOpen = false;

  constructor(
    root: HTMLElement,
    private readonly onPluck: (index: number) => void,
    private readonly onClose: () => void,
  ) {
    this.el = document.createElement('div');
    this.el.className = 'kalimba-bar';
    this.el.id = 'kalimba-bar';
    this.el.hidden = true;
    this.el.innerHTML = `
      <span class="kalimba-title">🎶 Kalimba</span>
      <div class="kalimba-pads">
        ${KALIMBA_NOTES.map(
          (n, i) => `<button type="button" class="kalimba-pad" data-note="${i}" style="background:${n.color};"><b>${n.label}</b><small>${n.key}</small></button>`,
        ).join('')}
      </div>
      <button type="button" class="kalimba-close" id="kalimba-close" aria-label="Close kalimba">✕</button>
    `;
    root.appendChild(this.el);

    this.el.querySelectorAll<HTMLButtonElement>('[data-note]').forEach((btn) => {
      const idx = Number(btn.dataset.note);
      btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        this.pulsePad(idx);
        this.onPluck(idx);
      });
    });
    this.el.querySelector('#kalimba-close')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.close();
      this.onClose();
    });
  }

  public pulsePad(idx: number): void {
    const btn = this.el.querySelector<HTMLButtonElement>(`[data-note="${idx}"]`);
    if (!btn) return;
    btn.classList.add('active');
    setTimeout(() => btn.classList.remove('active'), 160);
  }

  public toggle(next = !this.isOpen): void {
    this.isOpen = next;
    this.el.hidden = !next;
  }

  public close(): void {
    this.isOpen = false;
    this.el.hidden = true;
  }
}
