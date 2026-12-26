import { createDefaultAppearance, type IslandArchetype, type MapSize, type PlayerAppearance } from '../types';
import { decodeSaveCode, encodeSaveCode, listSlots, parseSave, writeSlot, type SlotFile, type FarmSave } from '../systems/SaveSystem';

export interface NewFarm {
  playerName: string;
  farmName: string;
  appearance: PlayerAppearance;
  mapSize?: MapSize;
  archetype?: IslandArchetype;
}
export type Start = (file: SlotFile, setup?: NewFarm) => void;

function replaceAllowed(file: SlotFile) {
  return file.raw === null || window.confirm('Replace Slot ' + file.slot + ' (' + (file.data?.farmName ?? 'unreadable save') + ')? This cannot be undone.');
}

export function setupFarm(root: HTMLElement, start: Start, selected?: SlotFile) {
  const files = listSlots();
  const first = selected ?? files.find(f => f.raw === null) ?? files[0];
  root.innerHTML = `<form class="farm-setup">
    <label>Player Name<input required name="player" maxlength="20" value="Farmer"></label>
    <label>Farm Name<input required name="farm" maxlength="32" value="Sunnybrook Farm"></label>
    <div class="outfit"><label>Hair Color<input type="color" name="hair" value="#6b442a"></label>
    <label>Shirt Color<input type="color" name="shirt" value="#fff5e4"></label>
    <label>Hat<select name="hat"><option value="sunHat">Sun Hat</option><option value="strawHat">Straw Hat</option><option value="frogHood">Frog Hood</option></select></label></div>
    <fieldset><legend>Save slot</legend>${files.map(f => `<label><input type="radio" name="slot" value="${f.slot}" ${first.slot === f.slot ? 'checked' : ''}>Slot ${f.slot}<small></small></label>`).join('')}</fieldset>
    <button class="primary">Start Farm</button></form>`;
  root.querySelectorAll('small').forEach((tag, i) => tag.textContent = files[i].data?.farmName ?? (files[i].raw === null ? 'Empty' : 'Unreadable'));
  root.querySelector('form')!.onsubmit = e => {
    e.preventDefault();
    const values = new FormData(e.target as HTMLFormElement);
    const get = (name: string) => String(values.get(name)).trim();
    const playerName = get('player'), farmName = get('farm');
    if (!playerName || !farmName || /[<>]/.test(playerName + farmName)) return alert('Enter both names without angle brackets.');
    const file = files[Number(get('slot')) - 1];
    if (replaceAllowed(file)) start(file, { playerName, farmName, appearance: {
      ...createDefaultAppearance(), hairColor: get('hair'), shirtColor: get('shirt'), hat: get('hat') as PlayerAppearance['hat'],
    } });
  };
}

function exportSave(file: SlotFile) {
  const url = URL.createObjectURL(new Blob([file.raw!], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Sunleaf-Slot-' + file.slot + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function saveSlots(root: HTMLElement, start: Start, setup: (file: SlotFile) => void, refresh: () => void) {
  const files = listSlots();
  root.innerHTML = '<div class="slot-grid"></div><div class="import-row"><button class="quiet" id="import-json-btn">Import Save (.json)</button><button class="quiet" id="paste-code-btn">Paste Save Code</button><input hidden type="file" accept=".json,application/json"><span role="status"></span></div>';
  const message = root.querySelector('span')!;
  let incoming: FarmSave | undefined;
  const input = root.querySelector('input')!;
  root.querySelector<HTMLButtonElement>('#import-json-btn')!.onclick = () => input.click();
  root.querySelector<HTMLButtonElement>('#paste-code-btn')!.onclick = () => {
    const pasted = window.prompt('Paste your SUNLEAF1: save code here:');
    if (!pasted) return;
    const decoded = decodeSaveCode(pasted);
    if (!decoded) {
      message.textContent = 'Invalid save code. Please copy the full SUNLEAF1: string.';
      return;
    }
    incoming = decoded;
    message.textContent = 'Choose a slot for ' + incoming.farmName;
    root.querySelectorAll<HTMLButtonElement>('.slot-choice').forEach((b, i) => b.textContent = 'Import to Slot ' + files[i].slot);
  };
  input.onchange = async () => {
    const source = input.files?.[0];
    if (!source) return;
    input.value = '';
    incoming = undefined;
    try {
      if (source.size > 5_000_000) throw Error();
      incoming = parseSave(await source.text());
      if (!incoming) throw Error();
      message.textContent = 'Choose a slot for ' + incoming.farmName;
      root.querySelectorAll<HTMLButtonElement>('.slot-choice').forEach((b, i) => b.textContent = 'Import to Slot ' + files[i].slot);
    } catch {
      root.querySelectorAll<HTMLButtonElement>('.slot-choice').forEach((b, i) => {
        b.textContent = files[i].data ? 'Load' : files[i].raw === null ? 'Empty Slot — Start New Farm' : 'Replace unreadable save';
      });
      message.textContent = 'Choose a valid Sunleaf save under 5 MB.';
    }
  };
  files.forEach(file => {
    const card = document.createElement('article');
    const data = file.data;
    card.className = 'slot-card' + (file.raw === null ? ' empty' : '');
    card.innerHTML = `<h3>Slot ${file.slot}</h3><strong></strong><p></p><button class="slot-choice primary"></button>`;
    root.querySelector('.slot-grid')!.append(card);
    const choose = card.querySelector('button')!;
    if (data) {
      card.querySelector('strong')!.textContent = data.farmName;
      const minutes = Math.floor(data.playtime / 60);
      card.querySelector('p')!.textContent = [
        data.playerName + (data.v3?.activeTitle ? ` · ${data.v3.activeTitle}` : ''),
        data.season[0].toUpperCase() + data.season.slice(1) + ' · Day ' + data.day,
        data.coins + ' coins', 'Playtime ' + (minutes ? Math.floor(minutes / 60) + 'h ' + minutes % 60 + 'm' : Math.floor(data.playtime) + 's'),
        'Last saved', data.lastSaved ? new Date(data.lastSaved).toLocaleString() : 'Original save',
      ].join('\n');
      choose.textContent = 'Load';
    } else {
      choose.textContent = file.raw === null ? 'Empty Slot — Start New Farm' : 'Replace unreadable save';
    }
    choose.onclick = () => {
      if (!incoming) return data ? start(file) : setup(file);
      if (!replaceAllowed(file)) return;
      if (writeSlot(file, { ...incoming, lastSaved: Date.now(), lastPlayed: 0 })) refresh();
      else message.textContent = 'Import failed. Reopen the manager and check storage.';
    };
    if (file.raw !== null) {
      const options = document.createElement('div');
      options.innerHTML = '<button class="quiet">Copy Code</button><button class="quiet">Export (.json)</button><button class="quiet danger">Delete</button>';
      card.append(options);
      const [copyCode, download, remove] = options.querySelectorAll('button');
      copyCode.onclick = async () => {
        const code = encodeSaveCode(file.raw!);
        try {
          await navigator.clipboard.writeText(code);
          message.textContent = `Slot ${file.slot} save code copied!`;
        } catch {
          window.prompt('Copy your save code:', code);
        }
      };
      download.onclick = () => exportSave(file);
      remove.onclick = () => {
        if (!confirm('Permanently delete Slot ' + file.slot + '? This cannot be undone.')) return;
        if (writeSlot(file, null)) refresh();
        else message.textContent = 'Delete failed. Reopen the manager and check storage.';
      };
    }
  });
}
