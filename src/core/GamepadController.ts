export interface GamepadActions {
  onMove: (x: number, z: number, sprint: boolean) => void;
  onInteract: () => void;
  onTool: () => void;
  onCycleHotbar: (delta: number) => void;
  onBackOrSprint: () => void;
  onJournal: () => void;
  onPause: () => void;
}

export class GamepadController {
  private prevButtons = new Map<number, boolean>();
  public active = false;
  private readonly deadzone = 0.18;

  constructor() {
    window.addEventListener('touchstart', () => {
      if (this.active) {
        this.active = false;
        document.body.classList.remove('gamepad-active');
      }
    }, { passive: true });
  }

  private pressedOnce(pad: Gamepad, idx: number): boolean {
    const cur = Boolean(pad.buttons[idx]?.pressed);
    const prev = this.prevButtons.get(idx) ?? false;
    this.prevButtons.set(idx, cur);
    return cur && !prev;
  }

  public poll(actions: GamepadActions): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = Array.from(pads).find((p): p is Gamepad => p !== null && p.connected);
    if (!pad) return;

    let lx = pad.axes[0] ?? 0;
    let ly = pad.axes[1] ?? 0;
    if (Math.hypot(lx, ly) < this.deadzone) { lx = 0; ly = 0; }
    // D-pad support (standard mapping 12..15)
    if (pad.buttons[12]?.pressed) ly = -1;
    if (pad.buttons[13]?.pressed) ly = 1;
    if (pad.buttons[14]?.pressed) lx = -1;
    if (pad.buttons[15]?.pressed) lx = 1;

    const anyInput = lx !== 0 || ly !== 0 || pad.buttons.some((b) => b.pressed);
    if (anyInput && !this.active) {
      this.active = true;
      document.body.classList.add('gamepad-active');
    }

    const sprint = Boolean(pad.buttons[1]?.pressed || pad.buttons[10]?.pressed);
    actions.onMove(lx, ly, sprint);

    if (this.pressedOnce(pad, 0)) actions.onInteract();       // A / Cross
    if (this.pressedOnce(pad, 2)) actions.onTool();           // X / Square
    if (this.pressedOnce(pad, 4)) actions.onCycleHotbar(-1);  // LB
    if (this.pressedOnce(pad, 5)) actions.onCycleHotbar(1);   // RB
    if (this.pressedOnce(pad, 1)) actions.onBackOrSprint();   // B / Circle
    if (this.pressedOnce(pad, 3)) actions.onJournal();        // Y / Triangle
    if (this.pressedOnce(pad, 9)) actions.onPause();          // Start
  }
}
