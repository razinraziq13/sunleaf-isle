import { defaults, type Settings } from '../systems/SettingsSystem';

export function settingsModal(root: HTMLElement, settings: Settings, change: (s: Settings) => boolean) {
  const slider = (key: 'master' | 'music' | 'sfx' | 'zoom', label: string) =>
    `<label>${label}<input type="range" name="${key}" min="${key === 'zoom' ? 25 : 0}" max="${key === 'zoom' ? 200 : 100}" value="${settings[key]}"><output>${settings[key]}%</output></label>`;
  const toggle = (key: 'muted' | 'particles' | 'minimap' | 'hints' | 'forceTouch' | 'showFps', label: string) =>
    `<label>${label}<input type="checkbox" name="${key}" ${settings[key] ? 'checked' : ''}></label>`;
  root.innerHTML = `<div class="preferences">
    <h3>Audio</h3>
    ${slider('master', 'Master volume')}${slider('music', 'Music volume')}${slider('sfx', 'SFX volume')}
    ${toggle('muted', 'Quick mute')}
    <h3>Graphics</h3>
    <label>Graphics quality<select name="quality"><option>Low</option><option>Balanced</option><option>High</option></select></label>
    <label>Shadows<select name="shadows"><option>High</option><option>Medium</option><option>Off</option></select></label>
    ${toggle('particles', 'Weather & ambient particles')}${slider('zoom', 'Camera zoom sensitivity')}
    <h3>Interface</h3>
    <label>Language / Bahasa<select name="language"><option value="en">English</option><option value="ms">Bahasa Melayu</option></select></label>
    ${toggle('minimap', 'Show minimap')}${toggle('hints', 'Show control hints')}
    ${toggle('forceTouch', 'Force touch controls')}${toggle('showFps', 'Show FPS counter')}
    <button class="quiet">Reset Defaults</button><small role="status"></small></div>`;
  const qualitySel = root.querySelector<HTMLSelectElement>('select[name="quality"]')!;
  const shadowSel = root.querySelector<HTMLSelectElement>('select[name="shadows"]')!;
  const langSel = root.querySelector<HTMLSelectElement>('select[name="language"]')!;
  qualitySel.value = settings.quality;
  shadowSel.value = settings.shadows;
  langSel.value = settings.language;
  function apply(next: Settings) {
    root.querySelector('small')!.textContent = change(next) ? '' : 'Settings will only apply for this session.';
  }
  root.querySelector<HTMLElement>('.preferences')!.oninput = event => {
    const input = event.target as HTMLInputElement;
    const value = input.type === 'range' ? input.valueAsNumber : input.type === 'checkbox' ? input.checked : input.value;
    if (input.type === 'range') input.nextElementSibling!.textContent = value + '%';
    if (input.name === 'quality') {
      const nextShadow = value === 'Low' ? 'Off' : value === 'Balanced' ? 'Medium' : 'High';
      shadowSel.value = nextShadow;
      apply({ ...settings, quality: value as Settings['quality'], shadows: nextShadow });
      return;
    }
    apply({ ...settings, [input.name]: value });
  };
  root.querySelector('button')!.onclick = () => {
    apply({ ...defaults });
    const message = root.querySelector('small')!.textContent;
    settingsModal(root, settings, change);
    root.querySelector('small')!.textContent = message;
  };
}
