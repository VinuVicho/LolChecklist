import { CompletedEasterEgg, EasterEgg } from '../models/achievement';

/**
 * Per-champion achievement icon overrides. Just add entries here; the lookup index is built from it.
 */
const EASTER_EGGS: EasterEgg[] = [
  // Achievment 2 = Mastery 10
  { championName: 'Twitch', achievementId: 2, iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Twitch_Shadowfoot_Max_Deadly_Venom_Mark.png' },
  { championName: 'Garen', achievementId: 2, iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Demacian_Justice_2.png' },
  { championName: 'Cassiopeia', achievementId: 2, iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Poison_icon.png' },
  { championName: 'Shaco', achievementId: 2, iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Set_piece.png' },
  { championName: 'Twisted Fate', achievementId: 2, iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Arena_Augment_selection.png' },
  { championName: 'Talon', achievementId: 2, iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Stormraider%27s_Surge_rune.png' },
  { championName: 'Zilean', achievementId: 2, iconUrl: 'https://i.redd.it/hwo68ueftd2c1.png' },
  { championName: 'Fiddlesticks', achievementId: 2, iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Fear_icon_WR.png' },
  // { championName: 'Seraphine', achievementId: 2, iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Beat_Drop_5.png' },
  { championName: 'Sona', achievementId: 2, iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Beat_Drop_4.png' },
  { championName: 'Ahri', achievementId: 2, iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Thrill_of_the_Hunt_3.png' },
  { championName: 'Xin Zhao', achievementId: 2, iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Xin_Zhao_Challenged_Mark.png' },
  { championName: 'Darius', achievementId: 2, iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Hemorrhage_3.png' },
  { championName: 'Brand', achievementId: 2, iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Arena_Ring_of_Fire_icon.png' },
  // { championName: '', achievementId: 2, iconUrl: '' },
];

/**
 * Lookup index built once at module load: lowercase champion name -> (achievement id -> icon URL).
 * Makes each card's check two O(1) map reads instead of scanning the list.
 */
const EASTER_EGG_INDEX: ReadonlyMap<string, ReadonlyMap<number, string>> = (() => {
  const index = new Map<string, Map<number, string>>();
  for (const egg of EASTER_EGGS) {
    const key = egg.championName.toLowerCase();
    const byAchievement = index.get(key) ?? new Map<number, string>();
    byAchievement.set(egg.achievementId, egg.iconUrl);
    index.set(key, byAchievement);
  }
  return index;
})();

/**
 * Per-champion portrait overrides shown once the champion's card is completed.
 */
const COMPLETED_EASTER_EGGS: CompletedEasterEgg[] = [
  { championName: 'Ziggs', iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Doom_Icon_of_Doom_profileicon.jpg' },
  { championName: 'Teemo', iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Breaking_stealth_icon.png' },
  { championName: 'Heimerdinger', iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Eureka%21_buff_HD.png' },
  // { championName: '', iconUrl: '' },
  // { championName: '', iconUrl: '' },
];

/**
 * Lookup index: lowercase champion name -> portrait URL shown when the card is completed.
 */
const COMPLETED_EASTER_EGG_INDEX: ReadonlyMap<string, string> = new Map(
  COMPLETED_EASTER_EGGS.map(egg => [egg.championName.toLowerCase(), egg.iconUrl])
);

/**
 * Returns the portrait URL to show for a completed card of this champion, or undefined if it has none
 */
export function getCompletedEasterEggIcon(championName: string): string | undefined {
  return COMPLETED_EASTER_EGG_INDEX.get(championName.toLowerCase());
}

/**
 * Returns the icon overrides (achievement id -> icon URL) for a champion, or undefined if it has none
 */
export function getEasterEggIcons(championName: string): ReadonlyMap<number, string> | undefined {
  return EASTER_EGG_INDEX.get(championName.toLowerCase());
}
