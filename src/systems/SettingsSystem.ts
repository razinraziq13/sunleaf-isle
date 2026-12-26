import { detectPlatform, type QualityPreset } from '../core/Platform';

const defaultQuality = detectPlatform().defaultQuality;
export const defaults = {
  master: 100, music: 80, sfx: 100, muted: false,
  quality: defaultQuality as QualityPreset,
  shadows: (defaultQuality === 'High' ? 'High' : 'Medium') as 'High' | 'Medium' | 'Off',
  particles: true, zoom: 100, minimap: true, hints: true,
  forceTouch: false,
  showFps: false,
  language: 'en' as 'en' | 'ms',
};
export type Settings = typeof defaults;
const key = 'cozy_game_settings';

export function readSettings(): Settings {
  const settings = { ...defaults };
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? '{}');
    for (const field of Object.keys(defaults) as (keyof Settings)[]) {
      const value = raw[field];
      if (typeof value !== typeof defaults[field]) continue;
      if (field === 'shadows' && !['High', 'Medium', 'Off'].includes(value)) continue;
      if (field === 'quality' && !['Low', 'Balanced', 'High'].includes(value)) continue;
      if (field === 'language' && !['en', 'ms'].includes(value)) continue;
      if (typeof value === 'number' && !(value >= (field === 'zoom' ? 25 : 0) && value <= (field === 'zoom' ? 200 : 100))) continue;
      Object.assign(settings, { [field]: value });
    }
  } catch { /* Storage may be disabled. Keep the in-memory defaults. */ }
  return settings;
}

export function storeSettings(settings: Settings): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(settings));
    return true;
  } catch { return false; }
}
