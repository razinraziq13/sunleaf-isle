import type { MailLetter, NpcId, SeasonId } from '../types';
import { getSeasonDay } from './SeasonSystem';

export interface MilestoneContext {
  day: number;
  season: SeasonId;
  friendship: Record<NpcId, number>;
  museumCount: number;
}

const FESTIVAL_NAMES: Record<SeasonId, string> = {
  spring: 'Blossom Fair',
  summer: 'Beach Luau',
  autumn: 'Harvest Market',
  winter: 'Starlight Night',
};

export class MailboxSystem {
  public letters: MailLetter[] = [];

  public load(letters: MailLetter[]): void {
    this.letters = letters.map((l) => ({ ...l }));
  }

  public hasUnread(): boolean {
    return this.letters.some((l) => !l.read || (!l.claimed && !!l.reward));
  }

  private addIfMissing(letter: MailLetter): boolean {
    if (this.letters.some((l) => l.id === letter.id)) return false;
    this.letters.unshift(letter);
    return true;
  }

  public deliverMilestones(ctx: MilestoneContext): boolean {
    let added = false;

    // Day 1 Welcome Letter
    added =
      this.addIfMissing({
        id: 'welcome_day1',
        sender: 'Mayor Willow',
        title: 'Welcome to Sunleaf Isle!',
        body: 'So glad you moved in! Here are a few Turnip Seeds to start your Farm Plot. Visit Cozy Town east of your arch anytime!',
        read: false,
        claimed: false,
        reward: { kind: 'seeds', id: 'turnip', qty: 3, label: '3 Turnip Seeds' },
      }) || added;

    // Day 6 Festival Eve Reminder (per season)
    if (getSeasonDay(ctx.day) === 6) {
      const fName = FESTIVAL_NAMES[ctx.season];
      added =
        this.addIfMissing({
          id: `eve_${ctx.season}_${ctx.day}`,
          sender: 'Town Bulletin',
          title: `Tomorrow: ${fName}!`,
          body: `Cozy Town Plaza is decorating for the ${fName} tomorrow (Day 7). Drop by for a fun mini-activity, coins, and a special Festival Hat!`,
          read: false,
          claimed: false,
        }) || added;
    }

    // Friendship thank-you letters
    for (const npcId of ['milo', 'pip', 'luna'] as NpcId[]) {
      if ((ctx.friendship[npcId] ?? 0) >= 1) {
        const cap = npcId.charAt(0).toUpperCase() + npcId.slice(1);
        added =
          this.addIfMissing({
            id: `friend_${npcId}_1`,
            sender: cap,
            title: `Thank you from ${cap}!`,
            body: `I really appreciate our chats and your help around the island! Here's a little Warm Bread for your adventures.`,
            read: false,
            claimed: false,
            reward: { kind: 'snack', id: 'bread', qty: 1, label: '1 Warm Bread' },
          }) || added;
      }
    }

    // First Museum donation thank-you note
    if (ctx.museumCount >= 1) {
      added =
        this.addIfMissing({
          id: 'museum_first_donation',
          sender: 'Museum Curator',
          title: 'A Grand Addition!',
          body: 'Thank you for your first donation to the Town Museum! Reach 10 donations to unlock the Farm Greenhouse. Enjoy this small grant!',
          read: false,
          claimed: false,
          reward: { kind: 'coins', qty: 50, label: '50g Grant' },
        }) || added;
    }

    return added;
  }

  public markAllRead(): void {
    for (const l of this.letters) l.read = true;
  }

  public claim(id: string): MailLetter | null {
    const letter = this.letters.find((l) => l.id === id);
    if (!letter || letter.claimed || !letter.reward) return null;
    letter.read = true;
    letter.claimed = true;
    return letter;
  }

  public serialize(): MailLetter[] {
    return this.letters.map((l) => ({ ...l }));
  }
}
