import { Achievement } from '../models/achievement';

/**
 * Default achievements for the League of Legends checklist
 */
export const DEFAULT_ACHIEVEMENTS: Achievement[] = [
  {
    id: 1,
    name: '0 Deaths',
    icon: '💀',
    gameMode: 'Rift'
  },
  {
    id: 2,
    name: '10 Mastery',
    icon: '⭐',
    gameMode: 'Rift'
  },
  {
    id: 3,
    name: 'Earn S+',
    icon: '🏆',
    gameMode: 'Rift'
  }
];
