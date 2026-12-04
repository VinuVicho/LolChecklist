import { Achievement, AchievementPreset } from '../models/achievement';

/**
 * Default achievements for the League of Legends checklist
 */
export const DEFAULT_ACHIEVEMENTS: Achievement[] = [

  {
    id: 3,
    name: 'Earn S+',
    icon: '⭐',
    iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Style-_Rank_S_Emote.png'
  },
  {
    id: 1,
    name: '0 Deaths',
    icon: '💀',
    iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Guardian_Angels_buff_old.png'
  },
  {
    id: 2,
    name: '10 Mastery',
    icon: '🏅',
    iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Mark_of_Mastery.svg'
  },
  {
    id: 0,
    name: '',
    icon: '🏆',
    iconUrl: ''
  },
  {
    id: 4,
    name: 'ARAM Earn S-',
    icon: '🏆',
    iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Reward_icon.png'
  },
  {
    id: 5,
    name: 'Win vs AI',
    icon: '🤖',
    iconUrl: ''
  },
];

/**
 * ID of the plain "Simple" checkbox achievement. It only belongs to the Simple
 * Checklist preset and can't be picked for the custom list.
 */
export const SIMPLE_ACHIEVEMENT_ID = 0;

/**
 * Custom (user-created) achievement IDs start here, leaving room for new built-in ones
 */
export const CUSTOM_ACHIEVEMENT_ID_START = 100;

/**
 * Maximum length of a custom achievement's name
 */
export const MAX_ACHIEVEMENT_NAME_LENGTH = 30;

/**
 * ID of the preset whose achievements are picked by the user
 */
export const CUSTOM_PRESET_ID = 'custom';

/**
 * Maximum number of achievements tracked at once
 */
export const MAX_SELECTED_ACHIEVEMENTS = 3;

/**
 * Preset achievement selections, in button order. The first one is the default.
 */
export const ACHIEVEMENT_PRESETS: AchievementPreset[] = [
  { id: 'rift', label: 'Standard Rift', achievementIds: [1, 2, 3] },
  { id: 'simple', label: 'Simple Checklist', achievementIds: [0] },
  { id: 'other', label: 'Other Achievements', achievementIds: [4, 5] },
  { id: CUSTOM_PRESET_ID, label: 'Custom List' }
];
