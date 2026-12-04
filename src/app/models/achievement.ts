/**
 * Achievement model for League of Legends pre-game checklist
 */
export interface Achievement {
  /**
   * Unique numeric identifier for the achievement
   */
  id: number;

  /**
   * Display name of the achievement
   */
  name: string;

  /**
   * Emoji or icon character to represent the achievement
   */
  icon: string;

  /**
   * Optional image URL for a custom achievement icon. Not every achievement
   * has one; when absent, `icon` is used instead.
   */
  iconUrl?: string;
}

/**
 * Fields the user fills in to create a custom achievement; the ID is assigned on creation
 */
export type NewAchievement = Omit<Achievement, 'id'>;

/**
 * Easter egg: replaces one achievement's icon on one specific champion's card
 */
export interface EasterEgg {
  /**
   * Champion display name the override applies to (case-insensitive)
   */
  championName: string;

  /**
   * ID of the achievement whose icon is replaced
   */
  achievementId: number;

  /**
   * Image URL shown instead of the achievement's normal icon
   */
  iconUrl: string;
}

/**
 * Completion easter egg: replaces one champion's portrait once all its tracked achievements are checked
 */
export interface CompletedEasterEgg {
  /**
   * Champion display name the override applies to (case-insensitive)
   */
  championName: string;

  /**
   * Image URL shown instead of the champion's normal portrait while the card is completed
   */
  iconUrl: string;
}

/**
 * A named, ready-made selection of achievements shown as a button above the checklist
 */
export interface AchievementPreset {
  /**
   * Stable identifier, persisted to localStorage
   */
  id: string;

  /**
   * Button label
   */
  label: string;

  /**
   * IDs of the achievements this preset tracks. Omitted for the custom preset,
   * whose selection is chosen by the user.
   */
  achievementIds?: number[];
}
