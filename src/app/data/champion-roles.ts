export type Role = 'top' | 'jungle' | 'middle' | 'bottom' | 'support';

export type RoleFilter = Role | 'unsorted';

export interface RoleFilterOption {
  id: RoleFilter;
  label: string;
  iconUrl: string;
}

const WIKI_ICON_BASE = 'https://wiki.leagueoflegends.com/en-us/images/thumb';

export const ROLE_FILTER_OPTIONS: readonly RoleFilterOption[] = [
  { id: 'top', label: 'Top', iconUrl: `${WIKI_ICON_BASE}/Top_icon.png/40px-Top_icon.png` },
  { id: 'jungle', label: 'Jungle', iconUrl: `${WIKI_ICON_BASE}/Jungle_icon.png/40px-Jungle_icon.png` },
  { id: 'middle', label: 'Mid', iconUrl: `${WIKI_ICON_BASE}/Middle_icon.png/40px-Middle_icon.png` },
  { id: 'bottom', label: 'Bottom', iconUrl: `${WIKI_ICON_BASE}/Bottom_icon.png/40px-Bottom_icon.png` },
  { id: 'support', label: 'Support', iconUrl: `${WIKI_ICON_BASE}/Support_icon.png/40px-Support_icon.png` },
  { id: 'unsorted', label: 'Unsorted', iconUrl: `${WIKI_ICON_BASE}/Unplayed_icon.png/40px-Unplayed_icon.png` }
];

/**
 * Champion names (as in Data Dragon) that can be played in each role
 */
export const CHAMPION_NAMES_BY_ROLE: Record<Role, readonly string[]> = {
  top: [
    'Aatrox', 'Akali', 'Ambessa', 'Aurora', 'Camille', "Cho'Gath", 'Darius', 'Dr. Mundo', 'Fiora',
    'Gangplank', 'Garen', 'Gnar', 'Gragas', 'Gwen', 'Heimerdinger', 'Illaoi', 'Irelia', 'Jax', 'Jayce',
    "K'Sante", 'Karma', 'Kayle', 'Kennen', 'Kled', 'Kled & Skaarl', 'Malphite', 'Maokai', 'Mega Gnar',
    'Mordekaiser', 'Nasus', 'Olaf', 'Ornn', 'Pantheon', 'Poppy', 'Quinn', 'Renekton', 'Rengar', 'Riven',
    'Rumble', 'Sett', 'Shen', 'Singed', 'Sion', 'Skarner', 'Smolder', 'Sylas', 'Tahm Kench', 'Teemo',
    'Trundle', 'Tryndamere', 'Twisted Fate', 'Udyr', 'Urgot', 'Vayne', 'Vladimir', 'Volibear', 'Warwick',
    'Wukong', 'Yasuo', 'Yone', 'Yorick', 'Zaahen', 'Zac'
  ],
  jungle: [
    'Ambessa', 'Amumu', 'Brand', 'Briar', "Bel'Veth", 'Diana', 'Dr. Mundo', 'Ekko', 'Elise', 'Evelynn', 'Fiddlesticks', 'Gragas',
    'Graves', 'Gwen', 'Hecarim', 'Ivern', 'Jarvan IV', 'Jax', 'Karthus', 'Kayn', "Kha'Zix", 'Kindred',
    'Lee Sin', 'Lillia', 'Maokai', 'Master Yi', 'Nidalee', 'Nocturne', 'Nunu & Willump', 'Pantheon', 'Poppy',
    'Rammus', "Rek'Sai", 'Rengar', 'Sejuani', 'Shaco', 'Shyvana', 'Skarner', 'Taliyah', 'Talon', 'Teemo',
    'Trundle', 'Udyr', 'Vi', 'Viego', 'Volibear', 'Warwick', 'Wukong', 'Xin Zhao', 'Zac', 'Zed'
  ],
  middle: [
    'Ahri', 'Akali', 'Akshan', 'Anivia', 'Annie', 'Aurelion Sol', 'Aurora', 'Azir', 'Brand', 'Cassiopeia',
    'Corki', 'Diana', 'Ekko', 'Fizz', 'Galio', 'Gragas', 'Heimerdinger', 'Hwei', 'Irelia', 'Jayce', 'Karma',
    'Kassadin', 'Katarina', 'LeBlanc', 'Lissandra', 'Locke', 'Lux', 'Malphite', 'Malzahar', 'Mel', 'Morgana',
    'Naafiri', 'Neeko', 'Orianna', 'Pantheon', 'Qiyana', 'Rumble', 'Ryze', 'Smolder', 'Swain', 'Sylas',
    'Syndra', 'Taliyah', 'Taric', 'Tristana', 'Twisted Fate', "Vel'Koz", 'Veigar', 'Vex', 'Viktor',
    'Vladimir', 'Xerath', 'Yasuo', 'Yone', 'Zed', 'Ziggs', 'Zoe'
  ],
  bottom: [
    'Aphelios', 'Ashe', 'Caitlyn', 'Corki', 'Draven', 'Ezreal', 'Jhin', 'Jinx', "Kai'Sa", 'Kalista',
    "Kog'Maw", 'Lucian', 'Miss Fortune', 'Nilah', 'Samira', 'Senna', 'Seraphine', 'Sivir', 'Smolder', 'Swain',
    'Tristana', 'Twitch', 'Twisted Fate', 'Varus', 'Vayne', 'Xayah', 'Yasuo', 'Yunara', 'Zeri', 'Ziggs'
  ],
  support: [
    'Alistar', 'Amumu', 'Ashe', 'Bard', 'Blitzcrank', 'Brand', 'Braum', 'Camille', 'Galio', 'Heimerdinger',
    'Hwei', 'Janna', 'Karma', 'Leona', 'Lulu', 'Lux', 'Malphite', 'Maokai', 'Mel', 'Milio', 'Morgana', 'Nami',
    'Nautilus', 'Neeko', 'Pantheon', 'Pyke', 'Rakan', 'Rell', 'Renata Glasc', 'Senna', 'Seraphine', 'Shaco',
    'Shen', 'Sona', 'Soraka', 'Swain', 'Tahm Kench', 'Taric', 'Teemo', 'Thresh', 'Twitch', 'Veigar',
    "Vel'Koz", 'Xerath', 'Yuumi', 'Zac', 'Zilean', 'Zyra'
  ]
};
