export type PhotoFilterId = 'natural' | 'golden' | 'pastel' | 'vintage';

const FILTER_CSS: Record<PhotoFilterId, { label: string; css: string }> = {
  natural: { label: 'Natural', css: 'none' },
  golden: { label: 'Golden Hour', css: 'sepia(0.22) saturate(1.22) contrast(1.04) brightness(1.05)' },
  pastel: { label: 'Pastel Dream', css: 'saturate(0.92) brightness(1.1) contrast(0.95) hue-rotate(-6deg)' },
  vintage: { label: 'Vintage Postcard', css: 'sepia(0.42) contrast(1.08) brightness(0.96)' },
};

export class PhotoMode {
  private readonly bar: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly onToggle: (active: boolean) => void;
  private readonly onBeforeSnap: () => void;
  private readonly onSnap?: () => { subjectLabel: string; reward: number; isNew: boolean } | null;
  private readonly badgeEl: HTMLElement;
  public isActive = false;
  private filter: PhotoFilterId = 'natural';

  constructor(
    container: HTMLElement,
    canvas: HTMLCanvasElement,
    callbacks: {
      onToggle: (active: boolean) => void;
      onBeforeSnap: () => void;
      onSnap?: () => { subjectLabel: string; reward: number; isNew: boolean } | null;
    },
  ) {
    this.canvas = canvas;
    this.onToggle = callbacks.onToggle;
    this.onBeforeSnap = callbacks.onBeforeSnap;
    this.onSnap = callbacks.onSnap;

    this.bar = document.createElement('div');
    this.bar.className = 'photo-mode-bar';
    this.bar.id = 'photo-mode-bar';
    this.bar.hidden = true;
    this.bar.innerHTML = `
      <div class="photo-filters">
        ${(Object.keys(FILTER_CSS) as PhotoFilterId[])
          .map((id) => `<button type="button" class="decor-action-pill ${id === 'natural' ? 'primary' : ''}" data-pfilter="${id}">${FILTER_CSS[id].label}</button>`)
          .join('')}
      </div>
      <div class="photo-actions">
        <button type="button" class="btn btn-amber" id="photo-save-btn">📸 Save Postcard (.png)</button>
        <button type="button" class="btn btn-secondary" id="photo-exit-btn">Exit [P]</button>
      </div>
      <div id="photo-shot-badge" style="color:#fff4c2;font-weight:800;font-size:13px;text-align:center;" hidden></div>
    `;
    container.appendChild(this.bar);
    this.badgeEl = this.bar.querySelector('#photo-shot-badge')!;

    this.bar.querySelectorAll<HTMLButtonElement>('[data-pfilter]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.filter = btn.dataset.pfilter as PhotoFilterId;
        this.applyFilter();
      });
    });
    this.bar.querySelector('#photo-save-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.saveSnapshot();
    });
    this.bar.querySelector('#photo-exit-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggle(false);
    });
  }

  public toggle(next = !this.isActive): void {
    this.isActive = next;
    this.bar.hidden = !next;
    document.body.classList.toggle('photo-mode', next);
    if (!next) {
      this.canvas.style.filter = '';
    } else {
      this.applyFilter();
    }
    this.onToggle(next);
  }

  private applyFilter(): void {
    this.canvas.style.filter = FILTER_CSS[this.filter].css === 'none' ? '' : FILTER_CSS[this.filter].css;
    this.bar.querySelectorAll<HTMLButtonElement>('[data-pfilter]').forEach((btn) => {
      btn.classList.toggle('primary', btn.dataset.pfilter === this.filter);
    });
  }

  private saveSnapshot(): void {
    this.onBeforeSnap();
    const out = document.createElement('canvas');
    out.width = this.canvas.width;
    out.height = this.canvas.height;
    const ctx = out.getContext('2d');
    if (!ctx) return;
    ctx.filter = FILTER_CSS[this.filter].css;
    ctx.drawImage(this.canvas, 0, 0);
    ctx.filter = 'none';
    // Subtle postcard stamp
    ctx.font = `700 ${Math.max(16, Math.round(out.height * 0.03))}px Georgia, serif`;
    ctx.fillStyle = 'rgba(255, 248, 232, 0.9)';
    ctx.shadowColor = 'rgba(46, 30, 14, 0.5)';
    ctx.shadowBlur = 6;
    ctx.fillText('Sunleaf Isle', Math.round(out.width * 0.03), Math.round(out.height * 0.95));

    const link = document.createElement('a');
    link.download = `sunleaf-postcard-${Date.now()}.png`;
    link.href = out.toDataURL('image/png');
    link.click();

    const shot = this.onSnap?.();
    if (shot) {
      this.badgeEl.hidden = false;
      this.badgeEl.textContent = shot.isNew
        ? `🌟 Great Shot! New Photo: ${shot.subjectLabel} (+${shot.reward}g)`
        : `📸 Great Shot! ${shot.subjectLabel} (+${Math.round(shot.reward * 0.4)}g)`;
      setTimeout(() => { this.badgeEl.hidden = true; }, 3200);
    }
  }
}
