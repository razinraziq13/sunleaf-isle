import type { DailyQuest, NpcId } from '../types';
import { NPC_META } from '../systems/QuestSystem';

export interface DialogueViewData {
  npcId: NpcId;
  hearts: number;
  quest: DailyQuest;
  itemLabel: string;
  progress: number;
  canGive: boolean;
  justCompleted?: boolean;
}

export class DialogueModal {
  private readonly backdrop: HTMLElement;
  private readonly nameEl: HTMLElement;
  private readonly roleEl: HTMLElement;
  private readonly heartsEl: HTMLElement;
  private readonly textEl: HTMLElement;
  private readonly questBoxEl: HTMLElement;
  private readonly questPromptEl: HTMLElement;
  private readonly questMetaEl: HTMLElement;
  private readonly giveBtn: HTMLButtonElement;
  private readonly shopBtn: HTMLButtonElement;
  public isOpen = false;
  public activeNpcId: NpcId | null = null;

  constructor(
    root: HTMLElement,
    callbacks: {
      onGiveItems: (npcId: NpcId) => void;
      onOpenShop: () => void;
      onClose: () => void;
    },
  ) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'dialogue-overlay';
    this.backdrop.id = 'dialogue-modal';
    this.backdrop.innerHTML = `
      <div class="dialogue-card" role="dialog" aria-modal="true" aria-labelledby="dialogue-name">
        <div class="dialogue-header">
          <div>
            <span class="dialogue-name" id="dialogue-name">Milo</span>
            <span class="dialogue-role" id="dialogue-role">Farmer Neighbor</span>
          </div>
          <div class="dialogue-hearts" id="dialogue-hearts" aria-label="Friendship hearts">♡♡♡♡♡</div>
        </div>
        <p class="dialogue-text" id="dialogue-text"></p>
        <div class="dialogue-quest" id="dialogue-quest">
          <div class="quest-prompt" id="dialogue-quest-prompt"></div>
          <div class="quest-meta" id="dialogue-quest-meta"></div>
        </div>
        <div class="dialogue-actions">
          <button type="button" class="btn btn-primary" id="dialogue-give-btn" style="display:none;">Give Items</button>
          <button type="button" class="btn btn-amber" id="dialogue-shop-btn" style="display:none;">Browse Shop</button>
          <button type="button" class="btn btn-secondary" id="dialogue-close-btn">Close</button>
        </div>
      </div>
    `;

    root.appendChild(this.backdrop);

    this.nameEl = this.backdrop.querySelector('#dialogue-name')!;
    this.roleEl = this.backdrop.querySelector('#dialogue-role')!;
    this.heartsEl = this.backdrop.querySelector('#dialogue-hearts')!;
    this.textEl = this.backdrop.querySelector('#dialogue-text')!;
    this.questBoxEl = this.backdrop.querySelector('#dialogue-quest')!;
    this.questPromptEl = this.backdrop.querySelector('#dialogue-quest-prompt')!;
    this.questMetaEl = this.backdrop.querySelector('#dialogue-quest-meta')!;
    this.giveBtn = this.backdrop.querySelector('#dialogue-give-btn')!;
    this.shopBtn = this.backdrop.querySelector('#dialogue-shop-btn')!;

    this.giveBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.activeNpcId) callbacks.onGiveItems(this.activeNpcId);
    });
    this.shopBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onOpenShop();
    });
    this.backdrop.querySelector('#dialogue-close-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onClose();
    });
  }

  public open(data: DialogueViewData): void {
    this.isOpen = true;
    this.activeNpcId = data.npcId;
    const meta = NPC_META[data.npcId];
    this.nameEl.textContent = meta.name;
    this.roleEl.textContent = meta.role;

    const filled = '♥'.repeat(data.hearts);
    const empty = '♡'.repeat(Math.max(0, 5 - data.hearts));
    this.heartsEl.innerHTML = `<span class="hearts-filled">${filled}</span><span class="hearts-empty">${empty}</span>`;

    this.textEl.textContent = data.justCompleted ? meta.thanksLine : meta.greeting;

    if (data.quest.completed) {
      this.questBoxEl.classList.add('completed');
      this.questPromptEl.textContent = '✓ Daily Request Complete!';
      this.questMetaEl.textContent = 'Thank you for helping out today.';
      this.giveBtn.style.display = 'none';
    } else {
      this.questBoxEl.classList.remove('completed');
      this.questPromptEl.textContent = `Request: ${data.quest.prompt}`;
      this.questMetaEl.textContent = `Have ${Math.min(data.progress, data.quest.required)}/${data.quest.required} (${data.itemLabel}) · Reward: ${data.quest.rewardCoins}g + 1 Heart`;
      this.giveBtn.style.display = data.canGive ? 'inline-flex' : 'none';
      this.giveBtn.textContent = `Give Items (${data.itemLabel})`;
    }

    this.shopBtn.style.display = data.npcId === 'pip' ? 'inline-flex' : 'none';
    this.backdrop.classList.add('open');
  }

  public close(): void {
    this.isOpen = false;
    this.activeNpcId = null;
    this.backdrop.classList.remove('open');
  }
}
