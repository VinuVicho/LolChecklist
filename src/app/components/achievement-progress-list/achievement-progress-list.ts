import { Component, input } from '@angular/core';
import { Achievement } from '../../models/achievement';

/**
 * Progress of a single achievement across all champions
 */
export interface AchievementProgress {
  achievement: Achievement;
  completed: number;
  total: number;
}

/**
 * Displays tracked achievements as aligned, filling progress bars
 */
@Component({
  selector: 'app-achievement-progress-list',
  imports: [],
  templateUrl: './achievement-progress-list.html',
  styleUrl: './achievement-progress-list.css'
})
export class AchievementProgressList {
  /**
   * Achievements to display, each with its completion progress
   */
  readonly items = input<AchievementProgress[]>([]);

  /**
   * Percentage of champions that completed the given achievement
   * Uses 2 decimal places for smooth visual progress on large totals
   */
  protected percentFor(item: AchievementProgress): number {
    return item.total > 0 ? Math.round((item.completed / item.total) * 10000) / 100 : 0;
  }
}
