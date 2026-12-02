import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DEFAULT_ACHIEVEMENTS } from '../../data/achievements';
import { getCompletedEasterEggIcon, getEasterEggIcons } from '../../data/easter-eggs';
import { Achievement } from '../../models/achievement';

/**
 * Champion card component that displays champion image, name, and achievement checkboxes.
 * Completion state is owned by the parent; this component only renders it and emits toggles.
 */
@Component({
  selector: 'app-champion-card',
  imports: [CommonModule],
  templateUrl: './champion-card.html',
  styleUrl: './champion-card.css'
})
export class ChampionCard {
  /**
   * Unique identifier for the champion
   */
  readonly championId = input.required<number>();

  /**
   * Display name of the champion
   */
  readonly championName = input.required<string>();

  /**
   * URL to the champion's image
   */
  readonly championImageUrl = input<string>('https://via.placeholder.com/150');

  /**
   * Array of achievement IDs that are currently selected (tracked) for all champions
   */
  readonly selectedAchievementIds = input<number[]>([]);

  /**
   * Array of achievement IDs that are completed for this specific champion
   */
  readonly completedAchievementIds = input<number[]>([]);

  /**
   * Emits the achievement ID whose checkbox was toggled for this champion
   */
  readonly achievementToggled = output<number>();

  /**
   * Emits when the champion image is clicked, requesting all achievements be toggled
   */
  readonly allAchievementsToggled = output<void>();

  /**
   * Computed property that loads full achievement data based on selected IDs
   */
  protected readonly achievements = computed<Achievement[]>(() => {
    const selectedIds = this.selectedAchievementIds();
    const eggIcons = getEasterEggIcons(this.championName());
    const selected = DEFAULT_ACHIEVEMENTS.filter(achievement =>
      selectedIds.includes(achievement.id)
    );
    if (!eggIcons) {
      return selected;
    }
    return selected.map(achievement => {
      const eggIconUrl = eggIcons.get(achievement.id);
      return eggIconUrl ? { ...achievement, iconUrl: eggIconUrl } : achievement;
    });
  });

  /**
   * Computed property that checks if all achievements are checked
   */
  protected readonly allAchievementsChecked = computed<boolean>(() => {
    const achievements = this.achievements();
    const completedIds = this.completedAchievementIds();
    return achievements.length > 0 &&
           achievements.every(achievement => completedIds.includes(achievement.id));
  });

  /**
   * Portrait URL to display: the completion easter egg image if the card is completed
   * and the champion has one, otherwise the regular champion image
   */
  protected readonly displayImageUrl = computed<string>(() => {
    if (this.allAchievementsChecked()) {
      const eggUrl = getCompletedEasterEggIcon(this.championName());
      if (eggUrl) {
        return eggUrl;
      }
    }
    return this.championImageUrl();
  });

  /**
   * Check if a specific achievement is checked
   */
  protected isAchievementChecked(achievementId: number): boolean {
    return this.completedAchievementIds().includes(achievementId);
  }

  /**
   * Handle checkbox toggle
   * @param achievementId - ID of the achievement being toggled
   */
  protected onAchievementToggle(achievementId: number): void {
    this.achievementToggled.emit(achievementId);
  }

  /**
   * Request all achievements be toggled on or off when champion image is clicked
   */
  protected onChampionImageClick(): void {
    this.allAchievementsToggled.emit();
  }
}
