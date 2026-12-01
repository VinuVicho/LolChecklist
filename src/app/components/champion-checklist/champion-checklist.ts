import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { DataDragon } from '../../services/data-dragon';
import { ChampionCard } from '../champion-card/champion-card';
import { AchievementProgressList, AchievementProgress } from '../achievement-progress-list/achievement-progress-list';
import { DEFAULT_ACHIEVEMENTS } from '../../data/achievements';
import { Achievement } from '../../models/achievement';
import {
  CHAMPION_NAMES_BY_ROLE,
  ROLE_FILTER_OPTIONS,
  RoleFilter,
  RoleFilterOption
} from '../../data/champion-roles';

const DDRAGON_BASE_URL = 'https://ddragon.leagueoflegends.com';
const STORAGE_KEY = 'lolChecklist.completedChampionIdsByAchievement';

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
   * IDs of the achievements tracked across all champions (up to 3)
   */
  protected readonly selectedAchievementIds = signal<number[]>([1, 2, 3]);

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
    const filtered = this.filteredChampions();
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
  }

  /**
   * Select a role filter; pressing the active one again clears the filter
   */
  protected toggleRole(role: RoleFilter): void {
    this.selectedRole.update(current => (current === role ? null : role));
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
