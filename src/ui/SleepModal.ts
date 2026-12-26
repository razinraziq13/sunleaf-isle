import { COTTAGE_UPGRADE_COST } from '../types';

export class SleepModal {
  private readonly backdrop: HTMLElement;
  private readonly titleEl: HTMLElement;
  private readonly summaryEl: HTMLElement;
  private readonly upgradeBtn: HTMLButtonElement;
  private readonly nightOverlay: HTMLElement;
  private readonly nightTextEl: HTMLElement;
  public isOpen = false;
  public isSleeping = false;

  constructor(
    root: HTMLElement,
    callbacks: {
      onConfirmSleep: () => void;
      onUpgradeCottage: () => void;
      onCancel: () => void;
    },
  ) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'sleep-modal';
    this.backdrop.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="sleep-modal-title">
        <div class="modal-icon">🛏️</div>
        <h2 class="modal-title" id="sleep-modal-title">Rest for the night?</h2>
        <p class="modal-desc">
          Sleep until tomorrow morning to grow watered crops, roll new weather, refresh daily requests, and collect Shipping Bin coins.
        </p>
        <div class="modal-summary" id="sleep-modal-summary"></div>
        <div class="modal-actions">
          <button type="button" class="btn btn-amber" id="sleep-upgrade-btn" style="display:none;">Upgrade Cottage (${COTTAGE_UPGRADE_COST}g)</button>
          <button type="button" class="btn btn-secondary" id="sleep-cancel-btn">Stay awake</button>
          <button type="button" class="btn btn-primary" id="sleep-confirm-btn">Sleep until tomorrow</button>
        </div>
      </div>
    `;

    this.nightOverlay = document.createElement('div');
    this.nightOverlay.className = 'night-fade';
    this.nightOverlay.id = 'night-fade';
    this.nightOverlay.innerHTML = `
      <div class="night-moon">🌙</div>
      <div id="night-fade-text">Sweet dreams...</div>
    `;

    root.appendChild(this.backdrop);
    root.appendChild(this.nightOverlay);

    this.titleEl = this.backdrop.querySelector('#sleep-modal-title')!;
    this.summaryEl = this.backdrop.querySelector('#sleep-modal-summary')!;
    this.upgradeBtn = this.backdrop.querySelector('#sleep-upgrade-btn')!;
    this.nightTextEl = this.nightOverlay.querySelector('#night-fade-text')!;

    this.upgradeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onUpgradeCottage();
    });
    this.backdrop.querySelector('#sleep-confirm-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!this.isSleeping) callbacks.onConfirmSleep();
    });
    this.backdrop.querySelector('#sleep-cancel-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onCancel();
    });
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) callbacks.onCancel();
    });
  }

  public open(
    currentDay: number,
    shippingItems: number,
    shippingPayout: number,
    showUpgradeOption = false,
    canAffordUpgrade = false,
  ): void {
    this.isOpen = true;
    this.titleEl.textContent = `End Day ${currentDay}?`;
    if (shippingItems > 0) {
      this.summaryEl.textContent = `Shipping Bin: ${shippingItems} item${shippingItems === 1 ? '' : 's'} (+${shippingPayout} Coins)`;
    } else {
      this.summaryEl.textContent = 'Shipping Bin is empty tonight.';
    }
    this.upgradeBtn.style.display = showUpgradeOption ? 'inline-flex' : 'none';
    this.upgradeBtn.disabled = !canAffordUpgrade;
    this.backdrop.classList.add('open');
  }

  public close(): void {
    this.isOpen = false;
    this.backdrop.classList.remove('open');
  }

  public async playNightTransition(nextDay: number, onMidnight: () => void): Promise<void> {
    this.isSleeping = true;
    this.close();
    this.nightTextEl.textContent = `Dreaming of Day ${nextDay}...`;
    this.nightOverlay.classList.add('active');

    await this.wait(560);
    onMidnight();
    await this.wait(420);

    this.nightOverlay.classList.remove('active');
    await this.wait(450);
    this.isSleeping = false;
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }
}
