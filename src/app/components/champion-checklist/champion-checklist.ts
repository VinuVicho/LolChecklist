import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { DataDragon } from '../../services/data-dragon';
import { ChampionCard } from '../champion-card/champion-card';
import { AchievementProgressList, AchievementProgress } from '../achievement-progress-list/achievement-progress-list';
import { AchievementSettings } from '../achievement-settings/achievement-settings';
import {
  ACHIEVEMENT_PRESETS,
  CUSTOM_ACHIEVEMENT_ID_START,
  CUSTOM_PRESET_ID,
  DEFAULT_ACHIEVEMENTS,
  MAX_SELECTED_ACHIEVEMENTS,
  SIMPLE_ACHIEVEMENT_ID
} from '../../data/achievements';
import { Achievement, NewAchievement } from '../../models/achievement';
import {
  CHAMPION_NAMES_BY_ROLE,
  ROLE_FILTER_OPTIONS,
  RoleFilter,
  RoleFilterOption
} from '../../data/champion-roles';
import { sanitizeCustomAchievements } from '../../utils/achievement-validation';

const DDRAGON_BASE_URL = 'https://ddragon.leagueoflegends.com';
const STORAGE_KEY = 'lolChecklist.completedChampionIdsByAchievement';
const PRESET_STORAGE_KEY = 'lolChecklist.selectedPresetId';
const CUSTOM_ACHIEVEMENTS_STORAGE_KEY = 'lolChecklist.customAchievementIds';
const CUSTOM_ACHIEVEMENT_DEFINITIONS_STORAGE_KEY = 'lolChecklist.customAchievements';

/**
 * View model combining Data Dragon champion data with a ready-to-use image URL
 */
interface ChampionView {
  id: number;
  name: string;
  imageUrl: string;
}

/**
 * Completion record: achievement ID -> IDs of champions that completed it
 */
type CompletedChampionIdsByAchievement = Record<number, number[]>;

/**
 * Save file format: the completion record plus the user's custom achievement definitions.
 * Files written before custom achievements existed are just the bare completion record.
 */
interface SaveFile {
  completed: CompletedChampionIdsByAchievement;
  customAchievements: Achievement[];
}

/**
 * Reads a loaded save file, accepting both the current format and the legacy
 * bare completion record. Returns null when the data isn't a JSON object.
 */
const parseSaveFile = (parsed: unknown): SaveFile | null => {
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return null;
  }
  const record = parsed as Record<string, unknown>;
  const completed = record['completed'];
  if (completed === undefined) {
    return { completed: parsed as CompletedChampionIdsByAchievement, customAchievements: [] };
  }
  if (typeof completed !== 'object' || completed === null || Array.isArray(completed)) {
    return null;
  }
  return {
    completed: completed as CompletedChampionIdsByAchievement,
    customAchievements: sanitizeCustomAchievements(record['customAchievements'])
  };
};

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
 * Built-in achievements the user may add to the custom list (everything except Simple)
 */
const BUILT_IN_PICKABLE_ACHIEVEMENTS: Achievement[] = DEFAULT_ACHIEVEMENTS.filter(
  achievement => achievement.id !== SIMPLE_ACHIEVEMENT_ID
);

const loadPresetIdFromStorage = (): string => {
  const stored = localStorage.getItem(PRESET_STORAGE_KEY);
  return ACHIEVEMENT_PRESETS.some(preset => preset.id === stored)
    ? (stored as string)
    : ACHIEVEMENT_PRESETS[0].id;
};

const loadCustomAchievementDefinitionsFromStorage = (): Achievement[] => {
  const raw = localStorage.getItem(CUSTOM_ACHIEVEMENT_DEFINITIONS_STORAGE_KEY);
  if (!raw) {
    return [];
  }
  try {
    return sanitizeCustomAchievements(JSON.parse(raw));
  } catch {
    return [];
  }
};

const loadCustomAchievementIdsFromStorage = (knownIds: ReadonlySet<number>): number[] => {
  const raw = localStorage.getItem(CUSTOM_ACHIEVEMENTS_STORAGE_KEY);
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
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
  imports: [ChampionCard, AchievementProgressList, AchievementSettings],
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
   * Built-in achievements except Simple, shown in the settings popup and the custom list picker
   */
  protected readonly builtInPickableAchievements = BUILT_IN_PICKABLE_ACHIEVEMENTS;

  /**
   * Achievements created by the user. Persisted to localStorage and included in save files.
   */
  protected readonly customAchievements = signal<Achievement[]>(
    loadCustomAchievementDefinitionsFromStorage()
  );

  /**
   * Achievements offered by the custom list picker (all except Simple): built-in, then custom
   */
  protected readonly customPickableAchievements = computed<Achievement[]>(() => [
    ...BUILT_IN_PICKABLE_ACHIEVEMENTS,
    ...this.customAchievements()
  ]);

  /**
   * Every achievement that can be looked up by ID, including Simple
   */
  private readonly allAchievements = computed<Achievement[]>(() => [
    ...DEFAULT_ACHIEVEMENTS,
    ...this.customAchievements()
  ]);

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
   * Whether the settings popup is open
   */
  protected readonly settingsOpen = signal<boolean>(false);

  /**
   * Achievements picked by the user for the custom list preset (up to 3).
   * Persisted to localStorage.
   */
  protected readonly customAchievementIds = signal<number[]>(
    loadCustomAchievementIdsFromStorage(
      new Set(this.customPickableAchievements().map(achievement => achievement.id))
    )
  );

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
    this.allAchievements().filter(achievement =>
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
    effect(() => {
      localStorage.setItem(
        CUSTOM_ACHIEVEMENT_DEFINITIONS_STORAGE_KEY,
        JSON.stringify(this.customAchievements())
      );
    });
  }

  /**
   * Open the settings popup
   */
  protected openSettings(): void {
    this.settingsOpen.set(true);
  }

  /**
   * Close the settings popup
   */
  protected closeSettings(): void {
    this.settingsOpen.set(false);
  }

  /**
   * Forget which champions completed the given achievement
   */
  protected resetAchievementProgress(achievementId: number): void {
    this.completedChampionIdsByAchievement.update(byAchievement => {
      const updated = { ...byAchievement };
      delete updated[achievementId];
      return updated;
    });
  }

  /**
   * Add a new custom achievement under a fresh ID. It becomes selectable in the
   * custom list but is not selected automatically.
   */
  protected createCustomAchievement(fields: NewAchievement): void {
    const id = Math.max(
      CUSTOM_ACHIEVEMENT_ID_START - 1,
      ...this.customAchievements().map(achievement => achievement.id)
    ) + 1;
    this.customAchievements.update(current => [...current, { ...fields, id }]);
  }

  /**
   * Replace an existing custom achievement's name and icons, keeping its ID and progress
   */
  protected updateCustomAchievement(updated: Achievement): void {
    this.customAchievements.update(current =>
      current.map(achievement => (achievement.id === updated.id ? updated : achievement))
    );
  }

  /**
   * Delete a custom achievement along with its progress and its place in the custom list
   */
  protected deleteCustomAchievement(achievementId: number): void {
    this.customAchievements.update(current => current.filter(achievement => achievement.id !== achievementId));
    this.customAchievementIds.update(current => current.filter(id => id !== achievementId));
    this.resetAchievementProgress(achievementId);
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
   * Download the current completion state and custom achievements as a JSON file
   */
  protected saveToFile(): void {
    const saveFile: SaveFile = {
      completed: this.completedChampionIdsByAchievement(),
      customAchievements: this.customAchievements()
    };
    const json = JSON.stringify(saveFile);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'lol-checklist.json';
    link.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Load completion state and custom achievements from a user-selected JSON file.
   * The file replaces both; older files without custom achievements clear them.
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
        const saveFile = parseSaveFile(JSON.parse(reader.result as string));
        if (saveFile === null) {
          console.error('Selected file is not a valid checklist JSON file');
          return;
        }
        this.customAchievements.set(saveFile.customAchievements);
        this.completedChampionIdsByAchievement.set(saveFile.completed);
        // Drop picks for custom achievements the file doesn't define
        const knownIds = new Set(this.customPickableAchievements().map(achievement => achievement.id));
        this.customAchievementIds.update(current => current.filter(id => knownIds.has(id)));
      } catch {
        console.error('Selected file is not a valid checklist JSON file');
      }
    };
    reader.readAsText(file);
  }
}
