import type { StarterChecklistState } from '../types';

export const CHECKLIST_STEPS: { key: keyof Pick<StarterChecklistState, 'tilled' | 'plantedWatered' | 'talkedNpc' | 'caughtFish' | 'slept'>; label: string }[] = [
  { key: 'tilled', label: 'Till 1 soil tile on Farm Plot' },
  { key: 'plantedWatered', label: 'Plant & water a seed' },
  { key: 'talkedNpc', label: 'Say hi to a villager' },
  { key: 'caughtFish', label: 'Catch 1 fish anywhere' },
  { key: 'slept', label: 'Rest in your Cottage bed' },
];

export class StarterChecklist {
  private readonly el: HTMLElement;
  private collapsed = window.matchMedia('(max-width: 900px), (max-height: 500px)').matches;

  constructor(root: HTMLElement, private readonly onDismiss: () => void) {
    this.el = document.createElement('div');
    this.el.className = 'checklist-card';
    this.el.id = 'starter-checklist';
    this.el.hidden = true;
    root.appendChild(this.el);
  }

  public render(state: StarterChecklistState): void {
    const doneCount = CHECKLIST_STEPS.filter((s) => state[s.key]).length;
    if (state.dismissed || doneCount === CHECKLIST_STEPS.length) {
      this.el.hidden = true;
      return;
    }
    this.el.hidden = false;
    this.el.innerHTML = `
      <div class="checklist-head">
        <button type="button" class="checklist-toggle" id="cl-toggle">🌱 Starter Goals (${doneCount}/5) ${this.collapsed ? '▸' : '▾'}</button>
        <button type="button" class="checklist-close" id="cl-close" aria-label="Hide starter checklist">✕</button>
      </div>
      ${this.collapsed ? '' : `<ul class="checklist-list">${CHECKLIST_STEPS.map(
        (s) => `<li class="${state[s.key] ? 'done' : ''}">${state[s.key] ? '✅' : '⬜'} ${s.label}</li>`,
      ).join('')}</ul>`}
    `;
    this.el.querySelector('#cl-toggle')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.collapsed = !this.collapsed;
      this.render(state);
    });
    this.el.querySelector('#cl-close')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.el.hidden = true;
      this.onDismiss();
    });
  }
}
