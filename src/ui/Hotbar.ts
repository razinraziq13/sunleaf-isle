import type { CropType, DecorKind, InventoryState, MachineKind, ToolId, ToolTiers } from '../types';
import { CROP_DEFS, DECOR_DEFS, MACHINE_DEFS } from '../systems/ShopSystem';
import type { ZoneId } from '../systems/ZoneSystem';
import { getToolLockLabel, isToolAllowedInZone } from '../player/ToolVisibility';

const DECOR_SVGS: Record<DecorKind, string> = {
  fence: `<svg class="hotbar-svg-icon" viewBox="0 0 28 24" aria-hidden="true">
    <rect x="2" y="7" width="24" height="3.2" rx="1.2" fill="#c99562" stroke="#7c5033" stroke-width="1.4"/>
    <rect x="2" y="14" width="24" height="3.2" rx="1.2" fill="#c99562" stroke="#7c5033" stroke-width="1.4"/>
    <rect x="4.5" y="3" width="4.4" height="18" rx="1.4" fill="#a87447" stroke="#6b4428" stroke-width="1.4"/>
    <rect x="19.1" y="3" width="4.4" height="18" rx="1.4" fill="#a87447" stroke="#6b4428" stroke-width="1.4"/>
  </svg>`,
  path: `<svg class="hotbar-svg-icon" viewBox="0 0 28 24" aria-hidden="true">
    <ellipse cx="9" cy="8.5" rx="6" ry="4" fill="#d5cfc2" stroke="#7f796d" stroke-width="1.4"/>
    <ellipse cx="19.5" cy="9.5" rx="5" ry="3.4" fill="#c2bbb0" stroke="#7f796d" stroke-width="1.4"/>
    <ellipse cx="12" cy="16.8" rx="6.8" ry="4" fill="#c7c0b3" stroke="#7f796d" stroke-width="1.4"/>
    <ellipse cx="21.5" cy="17.5" rx="4" ry="2.8" fill="#dad4c7" stroke="#7f796d" stroke-width="1.4"/>
  </svg>`,
  flowerBed: `<svg class="hotbar-svg-icon" viewBox="0 0 28 24" aria-hidden="true">
    <rect x="3" y="13" width="22" height="8" rx="2" fill="#a87447" stroke="#6b4428" stroke-width="1.4"/>
    <circle cx="9" cy="10.5" r="3.6" fill="#ff96b0"/>
    <circle cx="14.5" cy="8.2" r="3.6" fill="#ffe066"/>
    <circle cx="20" cy="10.5" r="3.4" fill="#c3b1f0"/>
  </svg>`,
  bench: `<svg class="hotbar-svg-icon" viewBox="0 0 28 24" aria-hidden="true">
    <rect x="5" y="16" width="3" height="6" fill="#5c4030"/>
    <rect x="20" y="16" width="3" height="6" fill="#5c4030"/>
    <rect x="3" y="7" width="22" height="5" rx="1.4" fill="#c28e5a" stroke="#6f4a2e" stroke-width="1.4"/>
    <rect x="2" y="13.5" width="24" height="3.8" rx="1.2" fill="#b07b47" stroke="#6f4a2e" stroke-width="1.4"/>
  </svg>`,
  lantern: `<svg class="hotbar-svg-icon" viewBox="0 0 28 24" aria-hidden="true">
    <rect x="9" y="19" width="9" height="3.4" rx="1" fill="#5b4536"/>
    <rect x="12" y="5" width="3" height="15" fill="#7a5234"/>
    <rect x="12" y="5" width="9" height="2.4" fill="#7a5234"/>
    <polygon points="20,7 16,10.5 24,10.5" fill="#543e30"/>
    <circle cx="20" cy="14" r="3.7" fill="#ffe28a" stroke="#d98c2b" stroke-width="1.4"/>
  </svg>`,
};

const SEED_SVGS: Record<CropType, string> = {
  turnip: `<svg class="hotbar-svg-icon" viewBox="0 0 28 24" aria-hidden="true">
    <path d="M14 7c-2-3-4-4-5-2s2 3 5 3 6-1 5-3-3-1-5 2z" fill="#67bd5c"/>
    <circle cx="14" cy="15" r="6.4" fill="#fff6f0" stroke="#a66bc9" stroke-width="1.7"/>
    <path d="M8.5 12.6a6.4 6.4 0 0 1 11 0c-1.8 1.7-9.2 1.7-11 0z" fill="#a66bc9"/>
  </svg>`,
  strawberry: `<svg class="hotbar-svg-icon" viewBox="0 0 28 24" aria-hidden="true">
    <path d="M14 7c-2-2.5-4.5-2.5-5-1s3.5 2.5 5 2.5 5.5-1 5-2.5-3-1.5-5 1z" fill="#5fb354"/>
    <path d="M14 21.5c-4.2 0-6.8-4.2-6-8.4s3.5-4.2 6-4.2 5.2 0 6 4.2-1.8 8.4-6 8.4z" fill="#eb5360" stroke="#b9323e" stroke-width="1.4"/>
  </svg>`,
  pumpkin: `<svg class="hotbar-svg-icon" viewBox="0 0 28 24" aria-hidden="true">
    <path d="M14 7c0-2.5 1.8-4 3.5-4" stroke="#5b8b42" stroke-width="2.2" stroke-linecap="round" fill="none"/>
    <ellipse cx="14" cy="14.5" rx="7.8" ry="6" fill="#f29235" stroke="#bd621a" stroke-width="1.4"/>
    <ellipse cx="14" cy="14.5" rx="3.8" ry="6" fill="#f7a44d" stroke="#bd621a" stroke-width="1.1"/>
  </svg>`,
  melon: `<svg class="hotbar-svg-icon" viewBox="0 0 28 24" aria-hidden="true">
    <circle cx="14" cy="12.5" r="8.2" fill="#63bf6b" stroke="#387d3f" stroke-width="1.6"/>
    <path d="M9.5 6.8Q14 12.5 9.5 18.2M18.5 6.8Q14 12.5 18.5 18.2" stroke="#387d3f" stroke-width="1.2" fill="none"/>
  </svg>`,
  yam: `<svg class="hotbar-svg-icon" viewBox="0 0 28 24" aria-hidden="true">
    <ellipse cx="14" cy="13" rx="5.6" ry="7.8" transform="rotate(-18 14 13)" fill="#a85ca8" stroke="#6c346c" stroke-width="1.5"/>
  </svg>`,
  frostberry: `<svg class="hotbar-svg-icon" viewBox="0 0 28 24" aria-hidden="true">
    <circle cx="14" cy="13" r="6.8" fill="#82d4ff" stroke="#3d82b8" stroke-width="1.6"/>
    <path d="M14 4.5l1.8 2.8h-3.6z" fill="#e8f8ff"/>
  </svg>`,
};

const ROD_SVG = `<svg class="hotbar-svg-icon" viewBox="0 0 28 24" aria-hidden="true">
  <path d="M4 20 L19 4" stroke="#9b6b43" stroke-width="3" stroke-linecap="round"/>
  <path d="M19 4 Q23 7 21.5 14" stroke="#6c8fa8" stroke-width="1.4" fill="none"/>
  <circle cx="21.5" cy="16.5" r="2.8" fill="#e84848" stroke="#6b2222" stroke-width="1.2"/>
  <path d="M18.7 16.5 a2.8 2.8 0 0 0 5.6 0 z" fill="#ffffff"/>
</svg>`;

const PICKAXE_SVG = `<svg class="hotbar-svg-icon" viewBox="0 0 28 24" aria-hidden="true">
  <path d="M6 21 L18 7" stroke="#8f5d38" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M11 4 Q19 3 24 10 L21 12 Q18 7 12 7.5 Z" fill="#b4bec9" stroke="#57606b" stroke-width="1.4" stroke-linejoin="round"/>
</svg>`;

const HOE_SVG = `<svg class="hotbar-svg-icon" viewBox="0 0 28 24" aria-hidden="true">
  <path d="M5 20 L19 6" stroke="#8f5d38" stroke-width="3" stroke-linecap="round"/>
  <path d="M16 4 L23 8 L20 12 L14 7 Z" fill="#b4bec9" stroke="#57606b" stroke-width="1.3" stroke-linejoin="round"/>
</svg>`;

const NET_SVG = `<svg class="hotbar-svg-icon" viewBox="0 0 28 24" aria-hidden="true">
  <path d="M4 21 L14 10" stroke="#8f5d38" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="18.5" cy="7.5" rx="6" ry="5.5" fill="rgba(255,255,255,0.72)" stroke="#5fa89f" stroke-width="2"/>
  <path d="M13.5 7.5 Q18.5 11 23.5 7.5" stroke="#5fa89f" stroke-width="1.1" fill="none"/>
</svg>`;

interface SlotConfig {
  id: ToolId;
  key: string;
  icon: string;
  label: string;
  hasBadge?: boolean;
  hasTierBadge?: boolean;
}

const SLOTS: SlotConfig[] = [
  { id: 'hoe', key: '1', icon: HOE_SVG, label: 'Hoe', hasTierBadge: true },
  { id: 'water', key: '2', icon: '💧', label: 'Water', hasTierBadge: true },
  { id: 'seeds', key: '3', icon: SEED_SVGS.turnip, label: 'Turnip', hasBadge: true },
  { id: 'hand', key: '4', icon: '🧺', label: 'Hand' },
  { id: 'decor', key: '5', icon: DECOR_SVGS.fence, label: 'Fence', hasBadge: true },
  { id: 'rod', key: '6', icon: ROD_SVG, label: 'Rod', hasTierBadge: true },
  { id: 'pickaxe', key: '7', icon: PICKAXE_SVG, label: 'Pickaxe', hasTierBadge: true },
  { id: 'machine', key: '8', icon: '🐝', label: 'Machine', hasBadge: true },
  { id: 'net', key: '9', icon: NET_SVG, label: 'Net' },
];

const SHORT_DECOR_LABEL: Record<DecorKind, string> = {
  fence: 'Fence',
  path: 'Path',
  flowerBed: 'Flowers',
  bench: 'Bench',
  lantern: 'Lantern',
};

export class Hotbar {
  private readonly buttons = new Map<ToolId, HTMLButtonElement>();
  private readonly tierBadges = new Map<ToolId, HTMLElement>();
  private readonly seedIconEl: HTMLElement;
  private readonly seedLabelEl: HTMLElement;
  private readonly seedBadgeEl: HTMLElement;
  private readonly seedToggleEl: HTMLElement;
  private readonly decorIconEl: HTMLElement;
  private readonly decorLabelEl: HTMLElement;
  private readonly decorBadgeEl: HTMLElement;
  private readonly decorToggleEl: HTMLElement;
  private readonly machineIconEl: HTMLElement;
  private readonly machineLabelEl: HTMLElement;
  private readonly machineBadgeEl: HTMLElement;
  private readonly machineToggleEl: HTMLElement;

  constructor(
    root: HTMLElement,
    callbacks: {
      onSelectTool: (tool: ToolId) => void;
      onCycleSeedType: () => void;
      onCycleDecorKind: () => void;
      onCycleMachineKind: () => void;
    },
  ) {
    const wrap = document.createElement('div');
    wrap.className = 'hotbar-wrap';
    wrap.id = 'hotbar';

    for (const slot of SLOTS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hotbar-slot';
      btn.dataset.tool = slot.id;
      btn.setAttribute('aria-label', `${slot.label} (Key ${slot.key})`);

      btn.innerHTML = `
        <span class="slot-key">${slot.key}</span>
        ${slot.hasBadge ? `<span class="slot-badge" data-badge="${slot.id}"></span>` : ''}
        ${slot.hasTierBadge ? `<span class="slot-badge slot-tier-badge" data-tier="${slot.id}" style="display:none;"></span>` : ''}
        <span class="slot-icon">${slot.icon}</span>
        <span class="slot-label">${slot.label}</span>
      `;

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        callbacks.onSelectTool(slot.id);
      });

      wrap.appendChild(btn);
      this.buttons.set(slot.id, btn);
      if (slot.hasTierBadge) {
        this.tierBadges.set(slot.id, btn.querySelector(`[data-tier="${slot.id}"]`)!);
      }
    }

    const seedBtn = this.buttons.get('seeds')!;
    const seedToggle = document.createElement('span');
    seedToggle.className = 'decor-toggle-badge';
    seedToggle.id = 'seed-toggle-badge';
    seedToggle.title = 'Click or press R to cycle seed type';
    seedToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onCycleSeedType();
    });
    seedBtn.appendChild(seedToggle);

    const decorBtn = this.buttons.get('decor')!;
    const decorToggle = document.createElement('span');
    decorToggle.className = 'decor-toggle-badge';
    decorToggle.id = 'decor-toggle-badge';
    decorToggle.title = 'Click or press R to cycle decoration';
    decorToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onCycleDecorKind();
    });
    decorBtn.appendChild(decorToggle);

    const machBtn = this.buttons.get('machine')!;
    const machToggle = document.createElement('span');
    machToggle.className = 'decor-toggle-badge';
    machToggle.id = 'machine-toggle-badge';
    machToggle.title = 'Click or press R to cycle machine';
    machToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onCycleMachineKind();
    });
    machBtn.appendChild(machToggle);

    root.appendChild(wrap);

    this.seedIconEl = seedBtn.querySelector('.slot-icon')!;
    this.seedLabelEl = seedBtn.querySelector('.slot-label')!;
    this.seedBadgeEl = seedBtn.querySelector('[data-badge="seeds"]')!;
    this.seedToggleEl = seedToggle;

    this.decorIconEl = decorBtn.querySelector('.slot-icon')!;
    this.decorLabelEl = decorBtn.querySelector('.slot-label')!;
    this.decorBadgeEl = decorBtn.querySelector('[data-badge="decor"]')!;
    this.decorToggleEl = decorToggle;

    this.machineIconEl = machBtn.querySelector('.slot-icon')!;
    this.machineLabelEl = machBtn.querySelector('.slot-label')!;
    this.machineBadgeEl = machBtn.querySelector('[data-badge="machine"]')!;
    this.machineToggleEl = machToggle;
  }

  public update(
    activeTool: ToolId,
    inventory: InventoryState,
    activeSeedType: CropType,
    activeDecorKind: DecorKind,
    toolTiers?: ToolTiers,
    activeMachineKind: MachineKind = 'copperSprinkler',
    zoneId: ZoneId = 'farm',
  ): void {
    for (const [id, btn] of this.buttons.entries()) {
      const allowed = isToolAllowedInZone(id, zoneId);
      btn.classList.toggle('active', id === activeTool && allowed);
      btn.classList.toggle('locked', !allowed);
      btn.disabled = !allowed;
      btn.setAttribute('aria-disabled', String(!allowed));
      const slotMeta = SLOTS.find((s) => s.id === id)!;
      btn.title = allowed ? `${slotMeta.label} [${slotMeta.key}]` : `${slotMeta.label} — ${getToolLockLabel(id)}`;
      let lockEl = btn.querySelector<HTMLElement>('.slot-lock-badge');
      if (!allowed) {
        if (!lockEl) {
          lockEl = document.createElement('span');
          lockEl.className = 'slot-lock-badge';
          lockEl.setAttribute('aria-hidden', 'true');
          lockEl.textContent = '🔒';
          btn.appendChild(lockEl);
        }
        lockEl.style.display = 'inline-flex';
      } else if (lockEl) {
        lockEl.style.display = 'none';
      }
    }

    if (toolTiers) {
      const tierText: Record<string, string> = { copper: 'Cu', iron: 'Fe', gold: 'Au' };
      const applyTier = (tool: keyof ToolTiers) => {
        const el = this.tierBadges.get(tool);
        if (!el) return;
        const t = toolTiers[tool];
        if (t === 'basic') {
          el.style.display = 'none';
        } else {
          el.style.display = 'inline-block';
          el.textContent = tierText[t] ?? '';
          el.dataset.material = t;
        }
      };
      applyTier('hoe');
      applyTier('water');
      applyTier('pickaxe');
      applyTier('rod');
    }

    const seedDef = CROP_DEFS[activeSeedType];
    const seedCount = inventory.seeds[activeSeedType] ?? 0;
    this.seedIconEl.innerHTML = SEED_SVGS[activeSeedType];
    this.seedLabelEl.textContent = seedDef.name;
    this.seedBadgeEl.textContent = seedCount > 0 ? `×${seedCount}` : `${seedDef.seedPrice}g`;
    this.seedToggleEl.textContent = '⇄';

    const decorDef = DECOR_DEFS[activeDecorKind];
    const decorCount = inventory.decors[activeDecorKind] ?? 0;
    this.decorIconEl.innerHTML = DECOR_SVGS[activeDecorKind];
    this.decorLabelEl.textContent = SHORT_DECOR_LABEL[activeDecorKind];
    this.decorBadgeEl.textContent = decorCount > 0 ? `×${decorCount}` : `${decorDef.price}g`;
    this.decorToggleEl.textContent = '⇄';

    const machDef = MACHINE_DEFS[activeMachineKind];
    const machCount = inventory.machines[activeMachineKind] ?? 0;
    this.machineIconEl.textContent = machDef.icon;
    this.machineLabelEl.textContent = machDef.shortName;
    this.machineBadgeEl.textContent = `×${machCount}`;
    this.machineToggleEl.textContent = '⇄';
  }
}
