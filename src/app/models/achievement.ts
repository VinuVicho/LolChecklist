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
