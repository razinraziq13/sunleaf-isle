import type { CropType, DailyQuest, FishType, InventoryState, NpcId } from '../types';
import { CROP_DEFS, FISH_DEFS, FISH_ORDER } from './ShopSystem';

export const NPC_META: Record<NpcId, { name: string; role: string; greeting: string; thanksLine: string; favGift: string }> = {
  milo: {
    name: 'Milo',
    role: 'Farmer Neighbor',
    greeting: 'Fine soil today! Keep watering your crops before bed and they will flourish.',
    thanksLine: 'Whoa, these look fresh from the garden! Thanks a ton, neighbor!',
    favGift: 'Pumpkin & Turnip',
  },
  pip: {
    name: 'Pip',
    role: 'Shopkeeper',
    greeting: 'Welcome to Sunleaf Market! Fresh seeds and cozy village decor right this way.',
    thanksLine: 'Top quality! Happy to stock these for the island. Here are your coins!',
    favGift: 'Strawberry',
  },
  luna: {
    name: 'Luna',
    role: 'Shoreline Angler',
    greeting: 'The waves sound so peaceful today. Cast near the beach and watch for the "!" splash!',
    thanksLine: 'Ooh, what a lovely catch! The sea really loves you today!',
    favGift: 'Fresh Fish',
  },
  hana: {
    name: 'Ms. Hana',
    role: 'School Teacher',
    greeting: 'The kids love watching butterflies drift past the schoolhouse clocktower!',
    thanksLine: 'What a thoughtful gift! The classroom will treasure this!',
    favGift: 'Apple & Berry',
  },
  idris: {
    name: 'Mr. Idris',
    role: 'Town Librarian',
    greeting: 'Quiet pages and warm tea—step into the library anytime to browse island lore.',
    thanksLine: 'Splendid! I shall press a bookmark right beside my notes.',
    favGift: 'Yam & Coffee',
  },
  flora: {
    name: 'Flora',
    role: 'Island Florist',
    greeting: 'Petals brighten every doorstep! Place Flower Beds near Bee Houses for bonus honey.',
    thanksLine: 'Oh, it smells simply radiant! Thank you so very much!',
    favGift: 'Strawberry & Melon',
  },
};

export const ALL_NPC_IDS: NpcId[] = ['milo', 'pip', 'luna', 'hana', 'idris', 'flora'];

export const HEART_EVENT_REWARDS: Record<NpcId, { heart3: string; heart5: string }> = {
  milo: { heart3: 'Gift: 100g Farmer Bonus', heart5: 'Gift: Cozy Rug Furniture' },
  pip: { heart3: 'Gift: 120g Market Rebate', heart5: 'Gift: Bookshelf Furniture' },
  luna: { heart3: 'Gift: 110g Tide Bonus', heart5: 'Gift: Explorer Hat' },
  hana: { heart3: 'Gift: 100g Classroom Grant', heart5: 'Gift: Flower Crown Hat' },
  idris: { heart3: 'Gift: 125g Archivist Stipend', heart5: 'Gift: Floor Lamp Furniture' },
  flora: { heart3: 'Gift: 115g Blossom Bonus', heart5: 'Gift: Potted Plant Furniture' },
};

export class QuestSystem {
  public friendship: Record<NpcId, number> = { milo: 0, pip: 0, luna: 0, hana: 0, idris: 0, flora: 0 };
  public dailyQuests: Record<NpcId, DailyQuest>;

  constructor() {
    this.dailyQuests = {
      milo: this.generateQuest('milo', 1),
      pip: this.generateQuest('pip', 1),
      luna: this.generateQuest('luna', 1),
      hana: this.generateQuest('hana', 1),
      idris: this.generateQuest('idris', 1),
      flora: this.generateQuest('flora', 1),
    };
  }

  public loadFromSave(
    friendship?: Partial<Record<NpcId, number>>,
    savedQuests?: Partial<Record<NpcId, DailyQuest>>,
    currentDay = 1,
  ): void {
    this.friendship = {
      milo: Math.min(5, Math.max(0, friendship?.milo ?? 0)),
      pip: Math.min(5, Math.max(0, friendship?.pip ?? 0)),
      luna: Math.min(5, Math.max(0, friendship?.luna ?? 0)),
      hana: Math.min(5, Math.max(0, friendship?.hana ?? 0)),
      idris: Math.min(5, Math.max(0, friendship?.idris ?? 0)),
      flora: Math.min(5, Math.max(0, friendship?.flora ?? 0)),
    };
    for (const id of ALL_NPC_IDS) {
      const q = savedQuests?.[id];
      if (q && q.day === currentDay && q.npcId === id) {
        this.dailyQuests[id] = { ...q };
      } else {
        this.dailyQuests[id] = this.generateQuest(id, currentDay);
      }
    }
  }

  public ensureQuestsForDay(day: number): void {
    for (const id of ALL_NPC_IDS) {
      if (!this.dailyQuests[id] || this.dailyQuests[id].day !== day) {
        this.dailyQuests[id] = this.generateQuest(id, day);
      }
    }
  }

  private generateQuest(npcId: NpcId, day: number): DailyQuest {
    if (npcId === 'milo') {
      if (day === 1 || day % 2 === 1) {
        return {
          npcId,
          day,
          itemKind: 'crop',
          itemId: 'turnip',
          required: 2,
          rewardCoins: 65,
          completed: false,
          prompt: 'Bring me 2 Turnips for a cozy stew!',
        };
      }
      return {
        npcId,
        day,
        itemKind: 'crop',
        itemId: 'pumpkin',
        required: 1,
        rewardCoins: 140,
        completed: false,
        prompt: 'Could you spare 1 Pumpkin for the plaza?',
      };
    }

    if (npcId === 'pip') {
      if (day === 1 || day % 2 === 1) {
        return {
          npcId,
          day,
          itemKind: 'crop',
          itemId: 'strawberry',
          required: 1,
          rewardCoins: 75,
          completed: false,
          prompt: 'Looking for 1 sweet Strawberry to taste-test!',
        };
      }
      return {
        npcId,
        day,
        itemKind: 'crop',
        itemId: 'turnip',
        required: 2,
        rewardCoins: 70,
        completed: false,
        prompt: 'Restocking the stand — need 2 Turnips!',
      };
    }

    if (npcId === 'hana') {
      return { npcId, day, itemKind: 'crop', itemId: 'turnip', required: 1, rewardCoins: 55, completed: false, prompt: 'Bring 1 Turnip for our school gardening lesson!' };
    }
    if (npcId === 'idris') {
      return { npcId, day, itemKind: 'crop', itemId: 'yam', required: 1, rewardCoins: 95, completed: false, prompt: 'An Autumn Yam would pair wonderfully with late-night reading.' };
    }
    if (npcId === 'flora') {
      return { npcId, day, itemKind: 'crop', itemId: 'strawberry', required: 1, rewardCoins: 75, completed: false, prompt: 'Could you spare 1 Strawberry for a pastel bouquet?' };
    }

    // Luna
    return {
      npcId,
      day,
      itemKind: 'fish',
      itemId: 'any_fish',
      required: 1,
      rewardCoins: 45,
      completed: false,
      prompt: 'Show me any 1 fresh Fish from the shoreline!',
    };
  }

  public getItemLabel(quest: DailyQuest): string {
    if (quest.itemKind === 'crop') {
      const def = CROP_DEFS[quest.itemId as CropType];
      return `${quest.required} ${def.name}${quest.required === 1 ? '' : 's'}`;
    }
    if (quest.itemId === 'any_fish') {
      return `${quest.required} Fish`;
    }
    const fdef = FISH_DEFS[quest.itemId as FishType];
    return `${quest.required} ${fdef.name}`;
  }

  public getProgress(quest: DailyQuest, inventory: InventoryState): number {
    if (quest.itemKind === 'crop') {
      return inventory.crops[quest.itemId as CropType] ?? 0;
    }
    if (quest.itemId === 'any_fish') {
      return FISH_ORDER.reduce((sum, id) => sum + (inventory.fish[id] ?? 0), 0);
    }
    return inventory.fish[quest.itemId as FishType] ?? 0;
  }

  public canComplete(npcId: NpcId, inventory: InventoryState): boolean {
    const q = this.dailyQuests[npcId];
    if (!q || q.completed) return false;
    return this.getProgress(q, inventory) >= q.required;
  }

  public completeQuest(npcId: NpcId, inventory: InventoryState): { rewardCoins: number; hearts: number } | null {
    const q = this.dailyQuests[npcId];
    if (!q || q.completed) return null;
    if (this.getProgress(q, inventory) < q.required) return null;

    let remaining = q.required;
    if (q.itemKind === 'crop') {
      const id = q.itemId as CropType;
      inventory.crops[id] = Math.max(0, (inventory.crops[id] ?? 0) - remaining);
    } else if (q.itemId === 'any_fish') {
      // Spend cheapest fish first so players keep Golden Carp if they have a Minnow!
      for (const id of FISH_ORDER) {
        if (remaining <= 0) break;
        const have = inventory.fish[id] ?? 0;
        const take = Math.min(have, remaining);
        inventory.fish[id] = have - take;
        remaining -= take;
      }
    } else {
      const id = q.itemId as FishType;
      inventory.fish[id] = Math.max(0, (inventory.fish[id] ?? 0) - remaining);
    }

    q.completed = true;
    this.friendship[npcId] = Math.min(5, (this.friendship[npcId] ?? 0) + 1);
    return { rewardCoins: q.rewardCoins, hearts: this.friendship[npcId] };
  }
}
