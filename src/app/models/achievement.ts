/**
 * Represents the game mode category for an achievement
 */
export type GameMode = 'Rift' | 'ARAM' | 'Custom';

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

  /**
   * Game mode category this achievement belongs to
   */
  gameMode: GameMode;
}
