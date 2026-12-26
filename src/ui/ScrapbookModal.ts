import { ACHIEVEMENTS } from '../systems/AchievementSystem';
import type { ScrapbookPhoto } from '../types';

export function renderScrapbook(
  container: HTMLElement,
  opts: {
    unlocked: Set<string>;
    unlockedTitles: string[];
    activeTitle: string;
    day: number;
    cropsHarvested: number;
    fishCaught: number;
    dishesCooked: number;
    bugsCaught: number;
    closestFriend: string;
    photos: ScrapbookPhoto[];
    onSelectTitle: (title: string) => void;
  },
): void {
  container.innerHTML = '';

  const titleWrap = document.createElement('div');
  titleWrap.className = 'scrap-section';
  titleWrap.innerHTML = `
    <div class="backpack-heading">🏷️ Active Player Title</div>
    <select id="scrap-title-sel" style="width:100%;padding:7px 10px;border-radius:10px;border:1px solid #c4905e;background:#fffdf4;">
      ${opts.unlockedTitles.map((t) => `<option value="${t}" ${t === opts.activeTitle ? 'selected' : ''}>${t}</option>`).join('')}
    </select>
  `;
  titleWrap.querySelector<HTMLSelectElement>('#scrap-title-sel')!.onchange = (e) => {
    opts.onSelectTitle((e.target as HTMLSelectElement).value);
  };
  container.appendChild(titleWrap);

  const statsWrap = document.createElement('div');
  statsWrap.className = 'scrap-section';
  statsWrap.innerHTML = `
    <div class="backpack-heading">📊 Island Stats</div>
    <div class="scrap-stats-grid">
      <div><b>${opts.day}</b><small>Days</small></div>
      <div><b>${opts.cropsHarvested}</b><small>Crops</small></div>
      <div><b>${opts.fishCaught}</b><small>Fish</small></div>
      <div><b>${opts.dishesCooked}</b><small>Dishes</small></div>
      <div><b>${opts.bugsCaught}</b><small>Bugs</small></div>
      <div><b>${opts.closestFriend}</b><small>Bestie</small></div>
    </div>
  `;
  container.appendChild(statsWrap);

  if (opts.photos.length > 0) {
    const pWrap = document.createElement('div');
    pWrap.className = 'scrap-section';
    pWrap.innerHTML = `
      <div class="backpack-heading">📸 Saved Snapshots (${opts.photos.length}/6)</div>
      <div class="scrap-photo-grid">
        ${opts.photos.map((p) => `<figure><img src="${p.dataUrl}" alt="${p.label}"><figcaption>${p.label} · D${p.day}</figcaption></figure>`).join('')}
      </div>
    `;
    container.appendChild(pWrap);
  }

  const aWrap = document.createElement('div');
  aWrap.className = 'scrap-section';
  aWrap.innerHTML = `<div class="backpack-heading">🏆 Achievements (${opts.unlocked.size}/${ACHIEVEMENTS.length})</div>`;
  for (const a of ACHIEVEMENTS) {
    const done = opts.unlocked.has(a.id);
    const row = document.createElement('div');
    row.className = `shop-item${done ? '' : ' journal-locked'}`;
    row.innerHTML = `
      <div class="shop-item-icon" style="font-size:20px;${done ? '' : 'filter:grayscale(1) opacity(0.35);'}">${done ? a.icon : '🔒'}</div>
      <div class="shop-item-info">
        <div class="shop-item-name">${a.name}</div>
        <div class="shop-item-desc">${a.desc} · Title: <i>${a.titleReward}</i></div>
      </div>
      ${done ? '<span class="shop-owned">✓</span>' : ''}
    `;
    aWrap.appendChild(row);
  }
  container.appendChild(aWrap);
}
