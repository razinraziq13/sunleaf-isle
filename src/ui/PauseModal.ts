export interface PauseActions {
  resume(): void;
  save(): boolean;
  title(): void;
}

export function pauseModal(root: HTMLElement, slot: number, actions: PauseActions, settings: () => void, controls: () => void) {
  root.innerHTML = `<div class="menu-list">
    <button class="primary">Resume Game</button><button>Save Game</button>
    <button>Settings</button><button>Controls</button><button>Save &amp; Return to Title</button>
    <div role="status" class="pause-toast"></div></div>`;
  const status = root.querySelector<HTMLElement>('[role=status]')!;
  const save = () => {
    const ok = actions.save();
    status.textContent = ok ? '🌱 Saved to Slot ' + slot + '!' : 'Save failed. Check storage and other game tabs.';
    return ok;
  };
  const handlers = [actions.resume, save, settings, controls, () => { if (save()) actions.title(); }];
  root.querySelectorAll('button').forEach((button, i) => button.onclick = handlers[i]);
}
