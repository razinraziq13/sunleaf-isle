import type { SeasonId, TimeOfDay } from '../types';

export interface HudState {
  day: number;
  season: SeasonId;
  seasonDay: number;
  weatherIcon: string;
  weatherLabel: string;
  timeOfDay: TimeOfDay | 'night';
  coins: number;
  totalSeeds: number;
  totalCrops: number;
  totalFish: number;
  shippingBinItems: number;
  energy: number;
  maxEnergy: number;
  caveFloor: number | null;
  festivalBanner?: string | null;
  locationLabel?: string;
  showExitPill?: boolean;
  isIndoors: boolean;
  isDecorMode: boolean;
}

const SEASON_LABELS: Record<SeasonId, string> = {
  spring: 'Spring',
  summer: 'Summer',
  autumn: 'Autumn',
  winter: 'Winter',
};

const TIME_META: Record<TimeOfDay | 'night', { icon: string; label: string }> = {
  morning: { icon: '🌅', label: 'Morning' },
  afternoon: { icon: '☀️', label: 'Afternoon' },
  golden: { icon: '🌇', label: 'Golden Hour' },
  night: { icon: '🌙', label: 'Night' },
  twilight: { icon: '🌙', label: 'Twilight' },
};

const FISH_SVG = `<svg class="hud-svg-icon" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M18 12l4-4v8l-4-4z" fill="#63b3d6" stroke="#2c6f91" stroke-width="1.4" stroke-linejoin="round"/>
  <ellipse cx="11" cy="12" rx="7.5" ry="5" fill="#77c7e8" stroke="#2c6f91" stroke-width="1.4"/>
  <circle cx="7.4" cy="11" r="1.2" fill="#234559"/>
</svg>`;

export class HUD {
  private readonly dayEl: HTMLElement;
  private readonly weatherChipEl: HTMLElement;
  private readonly timeChipEl: HTMLButtonElement;
  private readonly timeIconEl: HTMLElement;
  private readonly timeLabelEl: HTMLElement;
  private readonly decorToggleBtn: HTMLButtonElement;
  private readonly coinsEl: HTMLElement;
  private readonly seedsEl: HTMLElement;
  private readonly cropsEl: HTMLElement;
  private readonly fishEl: HTMLElement;
  private readonly binWrapEl: HTMLElement;
  private readonly binCountEl: HTMLElement;
  private readonly caveFloorEl: HTMLElement;
  private readonly festivalBadgeEl: HTMLElement;
  private readonly locationPillEl: HTMLElement;
  private readonly exitPillBtn: HTMLButtonElement;
  private readonly energyFillEl: HTMLElement;
  private readonly energyWrapEl: HTMLElement;
  private readonly energyBoltEl: HTMLElement;
  private readonly energyTextEl: HTMLElement;
  private readonly controlsCardEl: HTMLElement;
  private readonly muteBtnEl: HTMLButtonElement;
  private readonly toastEl: HTMLElement;
  private readonly promptEl: HTMLElement;
  private toastTimer = 0;

  constructor(
    root: HTMLElement,
    callbacks: {
      onCycleTimeOfDay: () => void;
      onOpenShop: () => void;
      onOpenBackpack: () => void;
      onOpenJournal: () => void;
      onToggleMap: () => void;
      onTogglePhoto: () => void;
      onToggleMute: () => void;
      onToggleDecorMode: () => void;
      onExitInterior: () => void;
      onPause: () => void;
    },
  ) {
    const top = document.createElement('div');
    top.className = 'hud-top';

    top.innerHTML = `
      <div class="hud-left-group">
        <div class="hud-pill" id="hud-day-pill">
          <span class="day-badge" id="hud-day">Spring • Day 1</span>
          <span class="weather-chip" id="hud-weather-chip" title="Today's weather">☀️</span>
          <button type="button" class="time-chip" id="hud-time-chip" data-phase="morning" title="Click to advance time of day">
            <span id="hud-time-icon">🌅</span>
            <span id="hud-time-label">Morning</span>
          </button>
          <button type="button" class="buy-seed-btn" id="hud-decor-btn" style="display:none;">Decor [B]</button>
          <span class="bin-badge cave-floor-badge" id="hud-cave-floor" style="display:none;">⛏️ Floor 1</span>
          <span class="bin-badge" id="hud-festival-badge" style="display:none;background:#ffe0ec;color:#8c2a54;">🌸 Blossom Fair!</span>
          <div class="energy-bar-wrap" id="hud-energy-wrap" role="progressbar" aria-label="Energy" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100" title="Energy — eat snacks or sleep to restore">
            <span class="energy-bolt" id="hud-energy-bolt" aria-hidden="true">⚡</span>
            <div class="energy-track"><div class="energy-fill" id="hud-energy-fill" style="width:100%;"></div></div>
            <span class="energy-text" id="hud-energy-text">100</span>
          </div>
        </div>
        <div class="location-pill-row">
          <div class="location-pill" id="hud-location-pill" aria-label="Current location">🌾 Homestead Farm</div>
          <button type="button" class="exit-pill-btn" id="hud-exit-btn" style="display:none;" aria-label="Exit to outdoors">🚪 Exit</button>
        </div>
      </div>

      <div class="hud-right-group">
        <div class="hud-pill" id="hud-stats-pill">
          <span class="hud-stat" title="Coins">
            <svg class="hud-svg-icon" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" fill="#f7c948" stroke="#b97a1c" stroke-width="2"/>
              <circle cx="12" cy="12" r="6" fill="none" stroke="#fff2b3" stroke-width="1.6"/>
              <path d="M12 8.2v7.6M9.8 10.6c0-1.1 1-1.8 2.2-1.8s2.2.7 2.2 1.7c0 2-4.4 1.3-4.4 3.3 0 1 1 1.7 2.2 1.7s2.2-.7 2.2-1.8" stroke="#a66814" stroke-width="1.6" stroke-linecap="round" fill="none"/>
            </svg>
            <span id="hud-coins">100</span>
          </span>
          <span class="hud-divider"></span>
          <span class="hud-stat" title="Total Seeds">🌱 <span id="hud-seeds">3</span></span>
          <span class="hud-divider"></span>
          <span class="hud-stat" title="Harvested Crops">🥕 <span id="hud-crops">0</span></span>
          <span class="hud-divider"></span>
          <span class="hud-stat" title="Caught Fish">${FISH_SVG}<span id="hud-fish">0</span></span>
          <span class="bin-badge" id="hud-bin-wrap" style="display:none;" title="Items waiting in Shipping Bin">
            📦 <span id="hud-bin-count">0</span>
          </span>
          <button type="button" class="buy-seed-btn" id="quick-bag-btn" title="Open Backpack [I]">Bag</button>
          <button type="button" class="buy-seed-btn" id="quick-shop-btn" title="Open Village Shop">Shop</button>
          <button type="button" class="icon-btn" id="journal-toggle-btn" title="Collection Journal [J]" aria-label="Open Collection Journal">📖</button>
          <button type="button" class="icon-btn" id="map-toggle-btn" title="Island Map [M]" aria-label="Toggle Island Map">🗺️</button>
          <button type="button" class="icon-btn" id="photo-toggle-btn" title="Photo Mode [P]" aria-label="Open Photo Mode">📷</button>
          <button type="button" class="icon-btn" id="mute-toggle-btn" title="Mute / Unmute Audio" aria-label="Toggle audio mute">🔊</button>
          <button type="button" class="icon-btn" id="controls-toggle-btn" title="Toggle Controls Hint" aria-label="Toggle controls hint">?</button>
          <button type="button" class="icon-btn" id="pause-btn" title="Pause [Esc]" aria-label="Pause game">⚙</button>
        </div>

        <div class="controls-card hidden" id="controls-card">
          <div class="controls-title">
            <span>Controls</span>
            <span>Sunleaf Isle</span>
          </div>
          <div class="controls-grid">
            <span class="kbd">WASD / Shift</span><span>Move / Sprint</span>
            <span class="kbd">E</span><span>Talk / Forge / Café / Cave / Pet</span>
            <span class="kbd">1 – 9</span><span>Tools, Machine & Bug Net</span>
            <span class="kbd">Space / Click</span><span>Use / Cast / Mine</span>
            <span class="kbd">I / J / M</span><span>Bag / Journal / Map</span>
            <span class="kbd">B / R / X</span><span>Decor / Rotate / Pick Up</span>
          </div>
        </div>
      </div>
    `;

    root.appendChild(top);

    this.toastEl = document.createElement('div');
    this.toastEl.className = 'toast-banner';
    this.toastEl.setAttribute('role', 'status');
    this.toastEl.setAttribute('aria-live', 'polite');
    root.appendChild(this.toastEl);

    this.promptEl = document.createElement('div');
    this.promptEl.className = 'action-prompt';
    this.promptEl.setAttribute('role', 'status');
    this.promptEl.setAttribute('aria-live', 'polite');
    root.appendChild(this.promptEl);

    this.dayEl = top.querySelector('#hud-day')!;
    this.weatherChipEl = top.querySelector('#hud-weather-chip')!;
    this.timeChipEl = top.querySelector('#hud-time-chip')!;
    this.timeIconEl = top.querySelector('#hud-time-icon')!;
    this.timeLabelEl = top.querySelector('#hud-time-label')!;
    this.decorToggleBtn = top.querySelector('#hud-decor-btn')!;
    this.coinsEl = top.querySelector('#hud-coins')!;
    this.seedsEl = top.querySelector('#hud-seeds')!;
    this.cropsEl = top.querySelector('#hud-crops')!;
    this.fishEl = top.querySelector('#hud-fish')!;
    this.binWrapEl = top.querySelector('#hud-bin-wrap')!;
    this.binCountEl = top.querySelector('#hud-bin-count')!;
    this.caveFloorEl = top.querySelector('#hud-cave-floor')!;
    this.festivalBadgeEl = top.querySelector('#hud-festival-badge')!;
    this.locationPillEl = top.querySelector('#hud-location-pill')!;
    this.exitPillBtn = top.querySelector('#hud-exit-btn')!;
    this.energyWrapEl = top.querySelector('#hud-energy-wrap')!;
    this.energyBoltEl = top.querySelector('#hud-energy-bolt')!;
    this.energyFillEl = top.querySelector('#hud-energy-fill')!;
    this.energyTextEl = top.querySelector('#hud-energy-text')!;
    this.controlsCardEl = top.querySelector('#controls-card')!;
    this.muteBtnEl = top.querySelector('#mute-toggle-btn')!;

    this.timeChipEl.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onCycleTimeOfDay();
    });
    this.decorToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onToggleDecorMode();
    });
    this.exitPillBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onExitInterior();
    });
    top.querySelector('#quick-bag-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onOpenBackpack();
    });
    top.querySelector('#quick-shop-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onOpenShop();
    });
    top.querySelector('#journal-toggle-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onOpenJournal();
    });
    top.querySelector('#map-toggle-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onToggleMap();
    });
    top.querySelector('#photo-toggle-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onTogglePhoto();
    });
    this.muteBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onToggleMute();
    });
    top.querySelector('#controls-toggle-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.controlsCardEl.classList.toggle('hidden');
    });
    top.querySelector('#pause-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onPause();
    });
  }

  public update(state: HudState): void {
    this.dayEl.textContent = `${SEASON_LABELS[state.season]} • Day ${state.day}`;
    this.weatherChipEl.textContent = state.weatherIcon;
    this.weatherChipEl.title = `${state.weatherLabel}`;

    const meta = TIME_META[state.timeOfDay];
    this.timeChipEl.dataset.phase = state.timeOfDay;
    this.timeIconEl.textContent = meta.icon;
    this.timeLabelEl.textContent = meta.label;

    this.decorToggleBtn.style.display = state.isIndoors ? 'inline-flex' : 'none';
    this.decorToggleBtn.textContent = state.isDecorMode ? 'Done [B]' : 'Decor [B]';

    if (state.caveFloor !== null) {
      this.caveFloorEl.style.display = 'inline-flex';
      this.caveFloorEl.textContent = `⛏️ Floor ${state.caveFloor}`;
    } else {
      this.caveFloorEl.style.display = 'none';
    }

    if (state.festivalBanner) {
      this.festivalBadgeEl.style.display = 'inline-flex';
      this.festivalBadgeEl.textContent = state.festivalBanner;
    } else {
      this.festivalBadgeEl.style.display = 'none';
    }

    if (state.locationLabel) {
      this.locationPillEl.textContent = state.locationLabel;
    }
    this.exitPillBtn.style.display = state.showExitPill ? 'inline-flex' : 'none';

    const epct = Math.max(0, Math.min(100, (state.energy / Math.max(1, state.maxEnergy)) * 100));
    const isLow = epct <= 20;
    this.energyFillEl.style.width = `${epct.toFixed(1)}%`;
    this.energyFillEl.classList.toggle('low', isLow);
    this.energyBoltEl.textContent = isLow ? '⚠️' : '⚡';
    this.energyWrapEl.setAttribute('aria-valuemax', String(state.maxEnergy));
    this.energyWrapEl.setAttribute('aria-valuenow', String(Math.round(state.energy)));
    this.energyTextEl.textContent = `${Math.round(state.energy)}`;

    this.coinsEl.textContent = String(state.coins);
    this.seedsEl.textContent = String(state.totalSeeds);
    this.cropsEl.textContent = String(state.totalCrops);
    this.fishEl.textContent = String(state.totalFish);
    if (state.shippingBinItems > 0) {
      this.binWrapEl.style.display = 'inline-flex';
      this.binCountEl.textContent = String(state.shippingBinItems);
    } else {
      this.binWrapEl.style.display = 'none';
    }
  }

  public setMuted(muted: boolean): void {
    this.muteBtnEl.textContent = muted ? '🔇' : '🔊';
  }

  public setActionPrompt(text: string | null): void {
    if (text) {
      this.promptEl.textContent = text;
      this.promptEl.classList.add('visible');
    } else {
      this.promptEl.classList.remove('visible');
    }
  }

  public showToast(message: string, durationMs = 2800): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.add('visible');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('visible');
    }, durationMs);
  }
}
