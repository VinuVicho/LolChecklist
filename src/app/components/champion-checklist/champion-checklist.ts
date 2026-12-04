import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { DataDragon } from '../../services/data-dragon';
import { ChampionCard } from '../champion-card/champion-card';
import { AchievementProgressList, AchievementProgress } from '../achievement-progress-list/achievement-progress-list';
import {
  ACHIEVEMENT_PRESETS,
  CUSTOM_PRESET_ID,
  DEFAULT_ACHIEVEMENTS,
  MAX_SELECTED_ACHIEVEMENTS,
  SIMPLE_ACHIEVEMENT_ID
} from '../../data/achievements';
import { Achievement } from '../../models/achievement';
import {
  CHAMPION_NAMES_BY_ROLE,
  ROLE_FILTER_OPTIONS,
  RoleFilter,
  RoleFilterOption
} from '../../data/champion-roles';

const DDRAGON_BASE_URL = 'https://ddragon.leagueoflegends.com';
const STORAGE_KEY = 'lolChecklist.completedChampionIdsByAchievement';
const PRESET_STORAGE_KEY = 'lolChecklist.selectedPresetId';
const CUSTOM_ACHIEVEMENTS_STORAGE_KEY = 'lolChecklist.customAchievementIds';

/**
 * View model combining Data Dragon champion data with a ready-to-use image URL
 */
interface ChampionView {
  id: number;
  name: string;
  imageUrl: string;
}

/**
 * Compact save format: achievement ID -> IDs of champions that completed it
 */
type CompletedChampionIdsByAchievement = Record<number, number[]>;

const loadFromStorage = (): CompletedChampionIdsByAchievement => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return {};
  }
  try {
    return JSON.parse(raw) as CompletedChampionIdsByAchievement;
  } catch {
    return {};
  }
};

/**
 * Achievements the user may add to the custom list (everything except Simple)
 */
const CUSTOM_PICKABLE_ACHIEVEMENTS: Achievement[] = DEFAULT_ACHIEVEMENTS.filter(
  achievement => achievement.id !== SIMPLE_ACHIEVEMENT_ID
);

const loadPresetIdFromStorage = (): string => {
  const stored = localStorage.getItem(PRESET_STORAGE_KEY);
  return ACHIEVEMENT_PRESETS.some(preset => preset.id === stored)
    ? (stored as string)
    : ACHIEVEMENT_PRESETS[0].id;
};

const loadCustomAchievementIdsFromStorage = (): number[] => {
  const raw = localStorage.getItem(CUSTOM_ACHIEVEMENTS_STORAGE_KEY);
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const knownIds = new Set(CUSTOM_PICKABLE_ACHIEVEMENTS.map(achievement => achievement.id));
    return parsed
      .filter((id): id is number => typeof id === 'number' && knownIds.has(id))
      .slice(0, MAX_SELECTED_ACHIEVEMENTS);
  } catch {
    return [];
  }
};

/**
 * Displays the selected achievements alongside a champion-card grid for every
 * champion in the latest Data Dragon dataset
 */
@Component({
  selector: 'app-champion-checklist',
  imports: [ChampionCard, AchievementProgressList],
  templateUrl: './champion-checklist.html',
  styleUrl: './champion-checklist.css'
})
export class ChampionChecklist {
  private readonly dataDragon = inject(DataDragon);

  /**
   * Preset buttons shown above the checklist
   */
  protected readonly presets = ACHIEVEMENT_PRESETS;

  /**
   * Achievements offered by the custom list picker (all except Simple)
   */
  protected readonly customPickableAchievements = CUSTOM_PICKABLE_ACHIEVEMENTS;

  protected readonly maxSelectedAchievements = MAX_SELECTED_ACHIEVEMENTS;

  /**
   * ID of the active preset. Persisted to localStorage.
   */
  protected readonly selectedPresetId = signal<string>(loadPresetIdFromStorage());

  /**
   * Whether the custom list preset is active (shows the achievement picker)
   */
  protected readonly isCustomPreset = computed<boolean>(
    () => this.selectedPresetId() === CUSTOM_PRESET_ID
  );

  /**
   * Achievements picked by the user for the custom list preset (up to 3).
   * Persisted to localStorage.
   */
  protected readonly customAchievementIds = signal<number[]>(loadCustomAchievementIdsFromStorage());

  /**
   * IDs of the achievements tracked across all champions (up to 3), derived
   * from the active preset
   */
  protected readonly selectedAchievementIds = computed<number[]>(() => {
    if (this.isCustomPreset()) {
      return this.customAchievementIds();
    }
    const preset = ACHIEVEMENT_PRESETS.find(p => p.id === this.selectedPresetId());
    return preset?.achievementIds ?? [];
  });

  /**
   * Full achievement data for the currently selected achievement IDs
   */
  protected readonly selectedAchievements = computed<Achievement[]>(() =>
    DEFAULT_ACHIEVEMENTS.filter(achievement =>
      this.selectedAchievementIds().includes(achievement.id)
    )
  );

  /**
   * Progress of each selected achievement across the currently visible (filtered)
   * champions, for the progress bars
   */
  protected readonly achievementProgress = computed<AchievementProgress[]>(() => {
    const visibleIds = new Set(this.filteredChampions().map(champion => champion.id));
    const byAchievement = this.completedChampionIdsByAchievement();
    return this.selectedAchievements().map(achievement => ({
      achievement,
      completed: (byAchievement[achievement.id] ?? []).filter(id => visibleIds.has(id)).length,
      total: visibleIds.size
    }));
  });

  /**
   * Source of truth for completed achievements, keyed by achievement ID, each
   * holding the IDs of champions that have completed it. Persisted to
   * localStorage and used as the compact save/load file format.
   */
  protected readonly completedChampionIdsByAchievement =
    signal<CompletedChampionIdsByAchievement>(loadFromStorage());

  /**
   * Same data re-indexed by champion ID for convenient per-card lookups
   */
  protected readonly completedAchievementIdsByChampion = computed<Record<number, number[]>>(() => {
    const result: Record<number, number[]> = {};
    const byAchievement = this.completedChampionIdsByAchievement();
    for (const [achievementId, championIds] of Object.entries(byAchievement)) {
      for (const championId of championIds) {
        (result[championId] ??= []).push(Number(achievementId));
      }
    }
    return result;
  });

  /**
   * All champions for the latest game version, with a ready-to-use image URL
   */
  protected readonly champions = toSignal(
    this.dataDragon.getLatestChampions().pipe(
      map(champions =>
        champions.map((champion): ChampionView => ({
          id: Number(champion.key),
          name: champion.name,
          imageUrl: `${DDRAGON_BASE_URL}/cdn/${champion.version}/img/champion/${champion.image.full}`
        }))
      )
    ),
    { initialValue: [] }
  );

  /**
   * Currently selected role filter, or null when all champions are shown
   */
  protected readonly selectedRole = signal<RoleFilter | null>(null);

  /**
   * Text typed in the search field; narrows the displayed cards by champion name
   * (does not affect the progress bars)
   */
  protected readonly searchQuery = signal<string>('');

  /**
   * Champions with no role in any of the 5 positions
   */
  private readonly unsortedChampionNames = computed<Set<string>>(() => {
    const sorted = new Set<string>(Object.values(CHAMPION_NAMES_BY_ROLE).flat());
    return new Set(
      this.champions().map(champion => champion.name).filter(name => !sorted.has(name))
    );
  });

  /**
   * Role filter buttons; Unsorted is only shown when some champion has no position
   */
  protected readonly roleFilterOptions = computed<readonly RoleFilterOption[]>(() =>
    ROLE_FILTER_OPTIONS.filter(
      option => option.id !== 'unsorted' || this.unsortedChampionNames().size > 0
    )
  );

  /**
   * Champions matching the selected role filter
   */
  protected readonly filteredChampions = computed<ChampionView[]>(() => {
    const role = this.selectedRole();
    const champions = this.champions();
    if (role === null) {
      return champions;
    }
    if (role === 'unsorted') {
      const unsorted = this.unsortedChampionNames();
      return champions.filter(champion => unsorted.has(champion.name));
    }
    const names = new Set<string>(CHAMPION_NAMES_BY_ROLE[role]);
    return champions.filter(champion => names.has(champion.name));
  });

  /**
   * Random sort rank per champion ID set by Reroll, or null for the default
   * (alphabetical) order
   */
  private readonly shuffleRanks = signal<Record<number, number> | null>(null);

  /**
   * Filtered champions with fully completed ones moved to the end;
   * the order (alphabetical, or shuffled after Reroll) is preserved within each group
   */
  protected readonly displayedChampions = computed<ChampionView[]>(() => {
    const achievementIds = this.selectedAchievementIds();
    const completedByChampion = this.completedAchievementIdsByChampion();
    const isCompleted = (championId: number): boolean => {
      const completedIds = completedByChampion[championId] ?? [];
      return achievementIds.length > 0 && achievementIds.every(id => completedIds.includes(id));
    };
    const shuffleRanks = this.shuffleRanks();
    const query = this.searchQuery().trim().toLowerCase();
    const filtered = query === ''
      ? this.filteredChampions()
      : this.filteredChampions().filter(champion => champion.name.toLowerCase().includes(query));
    const champions = shuffleRanks === null
      ? filtered
      : [...filtered].sort((a, b) => (shuffleRanks[a.id] ?? 0) - (shuffleRanks[b.id] ?? 0));
    return [
      ...champions.filter(champion => !isCompleted(champion.id)),
      ...champions.filter(champion => isCompleted(champion.id))
    ];
  });

  constructor() {
    effect(() => {
      const data = this.completedChampionIdsByAchievement();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    });
    effect(() => {
      localStorage.setItem(PRESET_STORAGE_KEY, this.selectedPresetId());
    });
    effect(() => {
      localStorage.setItem(CUSTOM_ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(this.customAchievementIds()));
    });
  }

  /**
   * Switch to the given achievement preset
   */
  protected selectPreset(presetId: string): void {
    this.selectedPresetId.set(presetId);
  }

  /**
   * Add or remove an achievement from the custom list; adding is ignored once
   * the maximum is reached
   */
  protected toggleCustomAchievement(achievementId: number): void {
    this.customAchievementIds.update(current => {
      if (current.includes(achievementId)) {
        return current.filter(id => id !== achievementId);
      }
      return current.length >= MAX_SELECTED_ACHIEVEMENTS ? current : [...current, achievementId];
    });
  }

  /**
   * Select a role filter; pressing the active one again clears the filter
   */
  protected toggleRole(role: RoleFilter): void {
    this.selectedRole.update(current => (current === role ? null : role));
  }

  /**
   * Update the search query from the search input
   */
  protected onSearchInput(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  /**
   * Shuffle the champion cards into a new random order
   */
  protected reroll(): void {
    const ranks: Record<number, number> = {};
    for (const champion of this.champions()) {
      ranks[champion.id] = Math.random();
    }
    this.shuffleRanks.set(ranks);
  }

  /**
   * Returns the completed achievement IDs for a given champion
   */
  protected completedAchievementIdsFor(championId: number): number[] {
    return this.completedAchievementIdsByChampion()[championId] ?? [];
  }

  /**
   * Toggle a single achievement's completion state for a champion
   */
  protected toggleAchievement(championId: number, achievementId: number): void {
    this.completedChampionIdsByAchievement.update(byAchievement => {
      const championIds = byAchievement[achievementId] ?? [];
      const isCompleted = championIds.includes(championId);
      const updatedChampionIds = isCompleted
        ? championIds.filter(id => id !== championId)
        : [...championIds, championId];
      return { ...byAchievement, [achievementId]: updatedChampionIds };
    });
  }

  /**
   * Toggle every tracked achievement for a champion on or off together
   */
  protected toggleAllAchievements(championId: number): void {
    const achievementIds = this.selectedAchievementIds();
    const completedIds = this.completedAchievementIdsFor(championId);
    const allCompleted = achievementIds.length > 0 &&
      achievementIds.every(id => completedIds.includes(id));

    this.completedChampionIdsByAchievement.update(byAchievement => {
      const updated = { ...byAchievement };
      for (const achievementId of achievementIds) {
        const championIds = updated[achievementId] ?? [];
        if (allCompleted) {
          updated[achievementId] = championIds.filter(id => id !== championId);
        } else if (!championIds.includes(championId)) {
          updated[achievementId] = [...championIds, championId];
        }
      }
      return updated;
    });
  }

  /**
   * Download the current completion state as a compact JSON file
   */
  protected saveToFile(): void {
    const json = JSON.stringify(this.completedChampionIdsByAchievement());
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'lol-checklist.json';
    link.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Load completion state from a user-selected JSON file
   */
  protected loadFromFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string) as CompletedChampionIdsByAchievement;
        this.completedChampionIdsByAchievement.set(parsed);
      } catch {
        console.error('Selected file is not a valid checklist JSON file');
      }
    };
    reader.readAsText(file);
  }
}
