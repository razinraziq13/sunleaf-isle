import { listSlots, type SlotFile } from '../systems/SaveSystem';
import type { Settings } from '../systems/SettingsSystem';
import { settingsModal } from './SettingsModal';
import { saveSlots, type Start } from './SaveSlotsModal';
import { setupNewGame } from './NewGameModal';
import type { CharacterPreview } from '../player/CharacterPreview';
import { t } from '../i18n/translations';
import { pauseModal, type PauseActions } from './PauseModal';
import './menu.css';

const controls = [
  ['WASD / Arrows', 'Move around'], ['Shift', 'Hold to sprint'], ['Q / E', 'Rotate camera · E interacts first'],
  ['Wheel', 'Zoom in or out'], ['E', 'Talk, collect, or enter'], ['Space / F / Click', 'Use tool or reel in'],
  ['1 – 4', 'Hoe, water, seeds, hand'], ['5 – 9', 'Decor, rod, pickaxe, machine, net'],
  ['I / J / M', 'Backpack, journal, map'], ['B / R', 'Decorate indoors / rotate or cycle'],
  ['X / Right-click', 'Pick up furniture or decor'], ['Esc', 'Close menu or pause'],
];

export class MainMenu {
  private title = document.createElement('main');
  private dialog = document.createElement('dialog');
  private back = () => this.close();
  private recent?: SlotFile;

  constructor(
    private start: Start,
    private settings: Settings,
    private change: (s: Settings) => boolean,
    private preview: CharacterPreview,
  ) {
    this.title.className = 'sunleaf title-screen';
    this.dialog.className = 'sunleaf';
    this.title.innerHTML = `<div class="title-board">
      <h1 aria-label="Sunleaf Isle"><svg viewBox="0 0 150 69" aria-hidden="true">
        <g fill="none" stroke="#ffcf65" stroke-width="5" stroke-linecap="round">
          <path d="M75 4v8M52 10l4 7M35 26l8 4M98 10l-4 7M115 26l-8 4"/></g>
        <circle cx="75" cy="44" r="24" fill="#ffc459" stroke="#fff2bf" stroke-width="4"/>
        <path d="M8 42Q40 21 94 56L68 65Q31 64 8 42" fill="#89b55c" stroke="#fff3d6" stroke-width="4"/>
        <path d="M53 62Q104 25 142 40Q120 64 77 65Z" fill="#48845c" stroke="#fff3d6" stroke-width="4"/>
      </svg>Sunleaf<span>Isle</span></h1>
      <nav class="menu-list"><button>Continue</button><button>New Game</button><button>Load Game</button>
      <button>Settings</button><div class="menu-pair"><button>Controls</button><button>Credits</button></div></nav>
      <div role="alert"></div></div>`;
    document.body.append(this.title, this.dialog);
    this.dialog.oncancel = e => { e.preventDefault(); this.back(); };
    const handlers = [
      () => { if (this.recent) this.start(this.recent); }, () => this.newFarm(), () => this.manager(),
      () => this.preferences(), () => this.guide(), () => {
        this.panel('Credits').innerHTML = '<p class="about">Sunleaf Isle is a little farming adventure built with Three.js.<br><br>From the first turnip to the last firefly, thank you for making this island home.</p>';
      },
    ];
    this.title.querySelectorAll('button').forEach((button, i) => button.onclick = handlers[i]);
  }

  show(warning = '') {
    this.close();
    this.title.hidden = false;
    try {
      this.recent = listSlots().filter(f => f.data).sort((a,b) => b.data!.lastPlayed - a.data!.lastPlayed || b.data!.lastSaved - a.data!.lastSaved)[0];
    } catch { warning = 'Browser storage is unavailable. Enable it to play.'; }
    const btns = this.title.querySelectorAll('button');
    const lang = this.settings.language;
    btns[0].textContent = t('continue', lang);
    btns[1].textContent = t('newGame', lang);
    btns[2].textContent = t('loadGame', lang);
    btns[3].textContent = t('settings', lang);
    btns[4].textContent = t('controls', lang);
    btns[5].textContent = t('credits', lang);
    const [resume, create] = btns;
    resume.hidden = !this.recent;
    resume.classList.toggle('primary', !!this.recent);
    create.classList.toggle('primary', !this.recent);
    this.title.querySelector('[role=alert]')!.textContent = warning;
  }

  close() {
    this.preview.detach();
    this.dialog.close();
    this.dialog.replaceChildren();
    this.title.hidden = true;
  }

  private panel(heading: string, back = () => this.show(), wide = false) {
    this.back = back;
    this.dialog.classList.toggle('wide', wide);
    this.dialog.innerHTML = '<header><h2></h2><button aria-label="Back">×</button></header><section></section>';
    this.dialog.querySelector('h2')!.textContent = heading;
    this.dialog.querySelector('button')!.onclick = back;
    if (!this.dialog.open) this.dialog.showModal();
    this.dialog.scrollTop = 0;
    this.dialog.querySelector('button')!.focus();
    return this.dialog.querySelector('section')!;
  }

  private manager() {
    const root = this.panel('Load Game', undefined, true);
    try { saveSlots(root, this.start, file => this.newFarm(file), () => this.manager()); }
    catch { root.textContent = 'Enable browser storage to manage farms.'; }
  }

  private newFarm(file?: SlotFile) {
    const root = this.panel('New Game', file ? () => this.manager() : undefined, true);
    try { setupNewGame(root, this.start, this.preview, file); }
    catch { root.textContent = 'Enable browser storage to start a farm.'; }
  }

  private preferences(back?: () => void) {
    settingsModal(this.panel('Settings', back), this.settings, this.change);
  }

  private guide(back?: () => void) {
    this.panel('Controls', back).innerHTML = controls.map(([key, action]) => `<div class="guide-row"><kbd>${key}</kbd>${action}</div>`).join('');
  }

  pause(slot: number, actions: PauseActions) {
    const goBack = () => this.pause(slot, actions);
    pauseModal(this.panel('Game Paused', actions.resume), slot, actions,
      () => this.preferences(goBack), () => this.guide(goBack));
  }
}
