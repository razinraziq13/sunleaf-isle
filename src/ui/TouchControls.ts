import type { ToolId } from '../types';

export type SmartContextMode = 'decor' | 'next' | 'wave';

export interface TouchControlsCallbacks {
  onMove: (dx: number, dz: number, sprinting: boolean) => void;
  onAction: () => void;
  onInteract: () => void;
  onSmartContext: (mode: SmartContextMode) => void;
  onQuickSnack: () => void;
}

const TOOL_TOUCH_META: Record<ToolId, { icon: string; label: string }> = {
  hoe: { icon: '⛏', label: 'Hoe' },
  water: { icon: '💧', label: 'Water' },
  seeds: { icon: '🌱', label: 'Plant' },
  hand: { icon: '🧺', label: 'Hand' },
  decor: { icon: '🪵', label: 'Place' },
  rod: { icon: '🎣', label: 'Cast' },
  pickaxe: { icon: '⚒', label: 'Mine' },
  machine: { icon: '🐝', label: 'Place' },
  net: { icon: '🦋', label: 'Catch' },
};

const INTERACT_VERBS: Array<[RegExp, string]> = [
  [/\bstep outside\b|\bexit\b|\bleave\b|\bclimb exit\b|\bsail back\b/i, '🚪 Exit'],
  [/\btalk\b|\bspeak\b|\bchat\b/i, 'Talk'],
  [/\bshop\b|\bbuy\b|\bstore\b|\bupgrade\b|\bflora\b/i, 'Shop'],
  [/\blibrary\b|\bread\b|\bbooks\b/i, 'Read'],
  [/\bcook\b|\bcampfire\b|\bbake\b/i, 'Cook'],
  [/\bsleep\b|\bbed\b|\brest\b/i, 'Sleep'],
  [/\benter\b|\bgo inside\b|\bcottage\b|\bmuseum\b|\bcave\b|\bdescend\b/i, 'Enter'],
  [/\bpet\b|\bcuddle\b|\bchicken\b|\bcow\b|\bsheep\b/i, 'Pet'],
  [/\bsit\b|\bbench\b|\blog\b/i, 'Sit'],
  [/\bharvest\b|\bpick\b|\bcollect\b|\begg\b|\bmilk\b|\bwool\b|\bshake\b|\bpearl\b|\bcoconut\b/i, 'Grab'],
  [/\bmail\b|\bletter\b|\bboard\b|\bnote\b|\bbottle\b/i, 'Read'],
  [/\btravel\b|\bsail\b|\bboat\b|\bpier\b/i, 'Travel'],
  [/\bdeposit\b|\bship\b|\bbin\b/i, 'Ship'],
  [/\bwardrobe\b|\bmirror\b|\bwear\b|\bcustomize\b/i, 'Mirror'],
  [/\bshrine\b|\bbless\b/i, 'Pray'],
  [/\bdonate\b|\bcurator\b/i, 'Donate'],
  [/\bfestival\b|\bcontest\b|\bluau\b|\bmarket\b|\bblossom\b|\bgift\b/i, 'Join'],
  [/\bfish\b|\bcast\b|\breel\b/i, 'Fish'],
  [/\bmine\b|\brock\b/i, 'Mine'],
  [/\bwater\b/i, 'Water'],
  [/\bplant\b|\bseed\b/i, 'Plant'],
  [/\btill\b|\bhoe\b/i, 'Till'],
];

function extractInteractVerb(prompt: string | null): string | null {
  if (!prompt) return null;
  for (const [re, verb] of INTERACT_VERBS) {
    if (re.test(prompt)) return verb;
  }
  return 'Use';
}

export class TouchControls {
  private readonly root: HTMLElement;
  private readonly joyBase: HTMLElement;
  private readonly joyKnob: HTMLElement;
  private readonly actionBtn: HTMLButtonElement;
  private readonly actionIcon: HTMLElement;
  private readonly actionLabel: HTMLElement;
  private readonly interactBtn: HTMLButtonElement;
  private readonly interactLabel: HTMLElement;
  private readonly smartBtn: HTMLButtonElement;
  private readonly smartIcon: HTMLElement;
  private readonly smartLabel: HTMLElement;
  private readonly snackBtn: HTMLButtonElement;
  private readonly snackCount: HTMLElement;
  private readonly callbacks: TouchControlsCallbacks;

  private activePointerId: number | null = null;
  private baseCenterX = 0;
  private baseCenterY = 0;
  private readonly maxRadius = 44;
  private readonly deadzone = 0.14;
  private readonly sprintThreshold = 0.82;

  private lastTool: ToolId | null = null;
  private lastVerb: string | null = '__init__';
  private lastDisabled = false;
  private smartMode: SmartContextMode = 'wave';
  private lastSmartMode: SmartContextMode | null = null;
  private lastSnackKey = '';
  private hidden = false;

  constructor(container: HTMLElement, callbacks: TouchControlsCallbacks) {
    this.callbacks = callbacks;
    this.root = document.createElement('div');
    this.root.className = 'touch-controls';
    this.root.setAttribute('aria-label', 'Touch controls');
    this.root.innerHTML = `
      <div class="touch-left">
        <div class="touch-joy-base" id="touch-joy-base" role="application" aria-label="Movement joystick">
          <div class="touch-joy-knob" id="touch-joy-knob"></div>
        </div>
      </div>
      <div class="touch-right">
        <div class="touch-cam-row">
          <button type="button" class="touch-btn touch-smart-btn" id="touch-smart-btn" aria-label="Wave">
            <span class="touch-btn-icon" id="touch-smart-icon" aria-hidden="true">👋</span>
            <span class="touch-btn-label" id="touch-smart-label">Wave</span>
          </button>
          <button type="button" class="touch-btn touch-snack-btn" id="touch-snack-btn" aria-label="Eat snack">
            <span class="touch-btn-icon" aria-hidden="true">🍎</span>
            <span class="touch-btn-label" id="touch-snack-count">0</span>
          </button>
        </div>
        <div class="touch-action-row">
          <button type="button" class="touch-btn touch-interact-btn" id="touch-interact-btn" aria-label="Interact">
            <span class="touch-btn-icon" aria-hidden="true">✋</span>
            <span class="touch-btn-label" id="touch-interact-label">Use</span>
          </button>
          <button type="button" class="touch-btn touch-action-btn" id="touch-action-btn" aria-label="Use tool">
            <span class="touch-btn-icon" id="touch-action-icon" aria-hidden="true">⛏</span>
            <span class="touch-btn-label" id="touch-action-label">Hoe</span>
          </button>
        </div>
      </div>
    `;
    container.appendChild(this.root);

    this.joyBase = this.root.querySelector('#touch-joy-base')!;
    this.joyKnob = this.root.querySelector('#touch-joy-knob')!;
    this.actionBtn = this.root.querySelector('#touch-action-btn')!;
    this.actionIcon = this.root.querySelector('#touch-action-icon')!;
    this.actionLabel = this.root.querySelector('#touch-action-label')!;
    this.interactBtn = this.root.querySelector('#touch-interact-btn')!;
    this.interactLabel = this.root.querySelector('#touch-interact-label')!;
    this.smartBtn = this.root.querySelector('#touch-smart-btn')!;
    this.smartIcon = this.root.querySelector('#touch-smart-icon')!;
    this.smartLabel = this.root.querySelector('#touch-smart-label')!;
    this.snackBtn = this.root.querySelector('#touch-snack-btn')!;
    this.snackCount = this.root.querySelector('#touch-snack-count')!;

    this.joyBase.addEventListener('pointerdown', this.onJoyDown);
    this.joyBase.addEventListener('pointermove', this.onJoyMove);
    this.joyBase.addEventListener('pointerup', this.onJoyEnd);
    this.joyBase.addEventListener('pointercancel', this.onJoyEnd);
    this.joyBase.addEventListener('lostpointercapture', this.onJoyEnd);

    const stop = (e: Event) => e.stopPropagation();
    const bindTap = (btn: HTMLButtonElement, fn: () => void) => {
      btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (!this.hidden) fn();
      });
      btn.addEventListener('click', stop);
    };

    bindTap(this.actionBtn, () => this.callbacks.onAction());
    bindTap(this.interactBtn, () => this.callbacks.onInteract());
    bindTap(this.smartBtn, () => this.callbacks.onSmartContext(this.smartMode));
    bindTap(this.snackBtn, () => this.callbacks.onQuickSnack());
  }

  private readonly onJoyDown = (e: PointerEvent): void => {
    if (this.activePointerId !== null || this.hidden) return;
    e.stopPropagation();
    e.preventDefault();
    this.activePointerId = e.pointerId;
    this.joyBase.setPointerCapture?.(e.pointerId);
    const rect = this.joyBase.getBoundingClientRect();
    this.baseCenterX = rect.left + rect.width * 0.5;
    this.baseCenterY = rect.top + rect.height * 0.5;
    this.joyBase.classList.add('active');
    this.updateKnob(e.clientX, e.clientY);
  };

  private readonly onJoyMove = (e: PointerEvent): void => {
    if (e.pointerId !== this.activePointerId) return;
    e.stopPropagation();
    e.preventDefault();
    this.updateKnob(e.clientX, e.clientY);
  };

  private readonly onJoyEnd = (e: PointerEvent): void => {
    if (e.pointerId !== this.activePointerId) return;
    e.stopPropagation();
    this.resetJoystick();
  };

  private updateKnob(clientX: number, clientY: number): void {
    let dx = clientX - this.baseCenterX;
    let dy = clientY - this.baseCenterY;
    const dist = Math.hypot(dx, dy);
    if (dist > this.maxRadius) {
      const s = this.maxRadius / dist;
      dx *= s;
      dy *= s;
    }
    this.joyKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;

    const norm = Math.min(1, dist / this.maxRadius);
    if (norm < this.deadzone) {
      this.joyBase.classList.remove('sprinting');
      this.callbacks.onMove(0, 0, false);
      return;
    }
    const nx = dx / this.maxRadius;
    const nz = dy / this.maxRadius;
    const sprinting = norm >= this.sprintThreshold;
    this.joyBase.classList.toggle('sprinting', sprinting);
    this.callbacks.onMove(nx, nz, sprinting);
  }

  public resetJoystick(): void {
    this.activePointerId = null;
    this.joyBase.classList.remove('active', 'sprinting');
    this.joyKnob.style.transform = 'translate(0px, 0px)';
    this.callbacks.onMove(0, 0, false);
  }

  public setModalHidden(hide: boolean): void {
    if (this.hidden === hide) return;
    this.hidden = hide;
    this.root.classList.toggle('modal-hidden', hide);
    if (hide) this.resetJoystick();
  }

  public updateTool(tool: ToolId, isFishing: boolean, toolLocked: boolean): void {
    const locked = !isFishing && toolLocked;
    if (this.lastTool === tool && this.lastDisabled === locked) return;
    this.lastTool = tool;
    this.lastDisabled = locked;
    const meta = isFishing ? { icon: '🎣', label: 'Reel' } : TOOL_TOUCH_META[tool];
    this.actionIcon.textContent = meta.icon;
    this.actionLabel.textContent = meta.label;
    this.actionBtn.classList.toggle('locked', locked);
  }

  public updateSmartContext(mode: SmartContextMode): void {
    if (mode === this.lastSmartMode) return;
    this.lastSmartMode = mode;
    this.smartMode = mode;
    if (mode === 'decor') {
      this.smartIcon.textContent = '🛋️';
      this.smartLabel.textContent = 'Decor';
      this.smartBtn.setAttribute('aria-label', 'Toggle Decor Mode');
    } else if (mode === 'next') {
      this.smartIcon.textContent = '⇄';
      this.smartLabel.textContent = 'Next';
      this.smartBtn.setAttribute('aria-label', 'Cycle item');
    } else {
      this.smartIcon.textContent = '👋';
      this.smartLabel.textContent = 'Wave';
      this.smartBtn.setAttribute('aria-label', 'Wave to neighbors');
    }
  }

  public updateQuickSnack(count: number, energyFull: boolean): void {
    const key = `${count}:${energyFull}`;
    if (key === this.lastSnackKey) return;
    this.lastSnackKey = key;
    this.snackCount.textContent = String(count);
    this.snackBtn.classList.toggle('dimmed', count <= 0 || energyFull);
  }

  public updateInteractPrompt(prompt: string | null): void {
    const verb = extractInteractVerb(prompt);
    if (verb === this.lastVerb) return;
    this.lastVerb = verb;
    if (verb) {
      this.interactBtn.classList.add('ready');
      this.interactLabel.textContent = verb;
    } else {
      this.interactBtn.classList.remove('ready');
      this.interactLabel.textContent = 'Use';
    }
  }

  public dispose(): void {
    this.resetJoystick();
    this.root.remove();
  }
}
