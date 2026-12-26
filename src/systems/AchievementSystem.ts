export interface AchievementDef {
  id: string;
  icon: string;
  name: string;
  desc: string;
  titleReward: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_harvest', icon: '🥕', name: 'First Harvest', desc: 'Harvest your first crop', titleReward: 'Green Thumb' },
  { id: 'crop_10', icon: '🌾', name: 'Budding Farmer', desc: 'Harvest 10 crops', titleReward: 'Harvest Helper' },
  { id: 'crop_50', icon: '🚜', name: 'Meadow Keeper', desc: 'Harvest 50 crops', titleReward: 'Meadow Keeper' },
  { id: 'first_fish', icon: '🐟', name: 'First Catch', desc: 'Catch your first fish', titleReward: 'Pier Angler' },
  { id: 'fish_15', icon: '🎣', name: 'Master Angler', desc: 'Catch 15 fish', titleReward: 'Master Angler' },
  { id: 'bug_5', icon: '🦋', name: 'Bug Spotter', desc: 'Catch 5 bugs', titleReward: 'Butterfly Friend' },
  { id: 'first_dish', icon: '🍲', name: 'Cozy Cook', desc: 'Cook your first dish', titleReward: 'Home Chef' },
  { id: 'dish_10', icon: '🥧', name: 'Golden Chef', desc: 'Cook 10 dishes', titleReward: 'Golden Chef' },
  { id: 'first_photo', icon: '📷', name: 'Island Snapper', desc: 'Take your first wildlife photo', titleReward: 'Shuttlerbug' },
  { id: 'photo_5', icon: '🦌', name: 'Wildlife Photographer', desc: 'Snap 5 unique subjects', titleReward: 'Wildlife Photographer' },
  { id: 'checklist_done', icon: '✅', name: 'Settled In', desc: 'Finish the 5-step Starter Checklist', titleReward: 'Island Resident' },
  { id: 'cottage_t1', icon: '🏠', name: 'Cozy Homeowner', desc: 'Upgrade tent to Tier 1 Cottage', titleReward: 'Homeowner' },
  { id: 'cottage_t2', icon: '🏡', name: 'Homestead Builder', desc: 'Expand Cottage to Tier 2', titleReward: 'Homestead Builder' },
  { id: 'cottage_t3', icon: '🏰', name: 'Villa Owner', desc: 'Build the Grand Island Villa', titleReward: 'Villa Owner' },
  { id: 'town_bestie', icon: '❤️', name: 'Town Bestie', desc: 'Reach 5 hearts with any villager', titleReward: 'Town Bestie' },
  { id: 'coop_built', icon: '🐔', name: 'Coop Keeper', desc: 'Build the Chicken Coop', titleReward: 'Feather Friend' },
  { id: 'barn_built', icon: '🐄', name: 'Ranch Hand', desc: 'Build the Cozy Barn', titleReward: 'Ranch Hand' },
  { id: 'cave_explorer', icon: '⛏️', name: 'Cave Explorer', desc: 'Reach Floor 3 in Whispering Cave', titleReward: 'Cave Explorer' },
  { id: 'lighthouse', icon: '🚨', name: 'Beacon Keeper', desc: 'Repair the Cliffside Lighthouse', titleReward: 'Beacon Keeper' },
  { id: 'windmill', icon: '🌬️', name: 'Miller', desc: 'Build the Farm Windmill', titleReward: 'Master Miller' },
  { id: 'merchant_fan', icon: '⚓', name: 'Captain’s Mate', desc: 'Shop with Captain Koko', titleReward: 'Voyager' },
  { id: 'kalimba_player', icon: '🎶', name: 'Melody Maker', desc: 'Play the Pocket Kalimba', titleReward: 'Island Bard' },
  { id: 'cafe_champ', icon: '☕', name: 'Café Champion', desc: 'Win Nora’s Cozy Match game', titleReward: 'Pastry Pro' },
  { id: 'night_stargazer', icon: '🌙', name: 'Night Stargazer', desc: 'Roast a marshmallow by twilight', titleReward: 'Night Stargazer' },
];

export class AchievementSystem {
  public readonly unlocked: Set<string>;
  constructor(initial: string[] = []) {
    this.unlocked = new Set(initial);
  }

  public unlock(id: string): AchievementDef | null {
    if (this.unlocked.has(id)) return null;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return null;
    this.unlocked.add(id);
    return def;
  }

  public getUnlockedTitles(): string[] {
    const out = ['Island Newcomer'];
    for (const a of ACHIEVEMENTS) {
      if (this.unlocked.has(a.id) && !out.includes(a.titleReward)) out.push(a.titleReward);
    }
    return out;
  }

  public serialize(): string[] {
    return Array.from(this.unlocked);
  }
}
