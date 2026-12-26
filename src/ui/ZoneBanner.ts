import type { ZoneMeta } from '../systems/ZoneSystem';

export class ZoneBanner {
  private readonly el: HTMLElement;
  private readonly iconEl: HTMLElement;
  private readonly nameEl: HTMLElement;
  private readonly subEl: HTMLElement;
  private hideTimer = 0;

  constructor(root: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'zone-banner';
    this.el.setAttribute('role', 'status');
    this.el.setAttribute('aria-live', 'polite');
    this.el.innerHTML = `
      <span class="zone-banner-icon" aria-hidden="true"></span>
      <div class="zone-banner-text">
        <div class="zone-banner-name"></div>
        <div class="zone-banner-sub"></div>
      </div>
    `;
    root.appendChild(this.el);

    this.iconEl = this.el.querySelector('.zone-banner-icon')!;
    this.nameEl = this.el.querySelector('.zone-banner-name')!;
    this.subEl = this.el.querySelector('.zone-banner-sub')!;
  }

  public show(zone: ZoneMeta): void {
    this.iconEl.textContent = zone.icon;
    this.nameEl.textContent = zone.name;
    this.subEl.textContent = zone.subtitle;
    this.el.style.borderColor = zone.accent;
    this.el.classList.remove('visible');
    // Force reflow so rapid scene transitions replay the slide cleanly
    void this.el.offsetWidth;
    this.el.classList.add('visible');
    window.clearTimeout(this.hideTimer);
    this.hideTimer = window.setTimeout(() => {
      this.el.classList.remove('visible');
    }, 2500);
  }
}
