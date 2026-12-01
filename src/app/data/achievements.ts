import { Achievement } from '../models/achievement';

/**
 * Default achievements for the League of Legends checklist
 */
export const DEFAULT_ACHIEVEMENTS: Achievement[] = [
  
  {
    id: 3,
    name: 'Earn S+',
    icon: '⭐',
    iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Style-_Rank_S_Emote.png',
    gameMode: 'Rift'
  },
  {
    id: 1,
    name: '0 Deaths',
    icon: '💀',
    iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Guardian_Angels_buff_old.png',
    gameMode: 'Rift'
  },
  {
    id: 2,
    name: '10 Mastery',
    icon: '🏆',
    iconUrl: 'https://wiki.leagueoflegends.com/en-us/images/Mark_of_Mastery.svg',
    gameMode: 'Rift'
  }
];
