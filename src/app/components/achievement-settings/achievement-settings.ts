import { afterNextRender, Component, computed, ElementRef, input, output, signal, viewChild } from '@angular/core';
import { MAX_ACHIEVEMENT_NAME_LENGTH } from '../../data/achievements';
import { Achievement, NewAchievement } from '../../models/achievement';
import { isSingleCharacter, isValidIconUrl } from '../../utils/achievement-validation';

/**
 * One line of the settings list
 */
interface SettingsRow {
  achievement: Achievement;
  custom: boolean;
}

/**
 * A destructive action waiting for the user's confirmation
 */
interface PendingAction {
  kind: 'reset' | 'delete';
  achievementId: number;
}

/**
 * Settings popup: lists every achievement with a progress reset button, and lets
 * the user create, edit and delete custom achievements. Owns no persistent state;
 * every change is emitted to the parent. Destructive actions ask for confirmation first.
 */
@Component({
  selector: 'app-achievement-settings',
  imports: [],
  templateUrl: './achievement-settings.html',
  styleUrl: './achievement-settings.css'
})
export class AchievementSettings {
  /**
   * Built-in achievements (Simple excluded); they can be reset but not edited
   */
  readonly builtInAchievements = input.required<Achievement[]>();

  /**
   * User-created achievements; they can also be edited and deleted
   */
  readonly customAchievements = input.required<Achievement[]>();

  /**
   * Emits when the popup has been closed
   */
  readonly closed = output<void>();

  /**
   * Emits the ID of the achievement whose progress the user confirmed to reset
   */
  readonly progressReset = output<number>();

  /**
   * Emits the fields of a newly created custom achievement
   */
  readonly achievementCreated = output<NewAchievement>();

  /**
   * Emits an edited custom achievement
   */
  readonly achievementUpdated = output<Achievement>();

  /**
   * Emits the ID of the custom achievement the user confirmed to delete
   */
  readonly achievementDeleted = output<number>();

  protected readonly maxNameLength = MAX_ACHIEVEMENT_NAME_LENGTH;

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  /**
   * Whether the current mouse press started on the backdrop, so a text selection
   * dragged out of the form doesn't close the popup
   */
  private pressStartedOnBackdrop = false;

  /**
   * Built-in achievements followed by custom ones
   */
  protected readonly rows = computed<SettingsRow[]>(() => [
    ...this.builtInAchievements().map(achievement => ({ achievement, custom: false })),
    ...this.customAchievements().map(achievement => ({ achievement, custom: true }))
  ]);

  /**
   * Reset/delete the user has started but not yet confirmed
   */
  protected readonly pendingAction = signal<PendingAction | null>(null);

  /**
   * Whether the create/edit form is shown
   */
  protected readonly editorOpen = signal<boolean>(false);

  /**
   * ID of the custom achievement being edited, or null when creating a new one
   */
  protected readonly editingId = signal<number | null>(null);

  protected readonly draftIcon = signal<string>('');
  protected readonly draftName = signal<string>('');
  protected readonly draftIconUrl = signal<string>('');

  /**
   * Message shown under the icon field, or null when it is empty or valid
   */
  protected readonly iconError = computed<string | null>(() => {
    const icon = this.draftIcon().trim();
    return icon === '' || isSingleCharacter(icon) ? null : 'Use a single character, e.g. one emoji.';
  });

  /**
   * Message shown under the image URL field, or null when it is empty or valid
   */
  protected readonly iconUrlError = computed<string | null>(() => {
    const iconUrl = this.draftIconUrl().trim();
    return iconUrl === '' || isValidIconUrl(iconUrl)
      ? null
      : 'Enter a valid http(s) image URL, or leave it empty.';
  });

  /**
   * Whether the form is complete: icon and name are required, the image URL is optional
   */
  protected readonly canSave = computed<boolean>(() =>
    isSingleCharacter(this.draftIcon()) &&
    this.draftName().trim() !== '' &&
    this.iconUrlError() === null
  );

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  /**
   * Close the popup (the native `close` event then emits `closed`)
   */
  protected close(): void {
    this.dialog().nativeElement.close();
  }

  /**
   * Remember whether a mouse press began on the backdrop (the dialog element itself)
   */
  protected onDialogMouseDown(event: MouseEvent): void {
    this.pressStartedOnBackdrop = event.target === event.currentTarget;
  }

  /**
   * Close when the backdrop is clicked
   */
  protected onDialogClick(event: MouseEvent): void {
    if (this.pressStartedOnBackdrop && event.target === event.currentTarget) {
      this.close();
    }
  }

  /**
   * Ask the user to confirm resetting or deleting the given achievement
   */
  protected requestAction(kind: PendingAction['kind'], achievementId: number): void {
    this.pendingAction.set({ kind, achievementId });
  }

  /**
   * Dismiss the pending confirmation without doing anything
   */
  protected cancelAction(): void {
    this.pendingAction.set(null);
  }

  /**
   * Carry out the confirmed reset or delete
   */
  protected confirmAction(): void {
    const action = this.pendingAction();
    if (action === null) {
      return;
    }
    this.pendingAction.set(null);

    if (action.kind === 'reset') {
      this.progressReset.emit(action.achievementId);
      return;
    }
    if (this.editingId() === action.achievementId) {
      this.closeEditor();
    }
    this.achievementDeleted.emit(action.achievementId);
  }

  /**
   * Open an empty form for a new custom achievement
   */
  protected openCreate(): void {
    this.editingId.set(null);
    this.draftIcon.set('');
    this.draftName.set('');
    this.draftIconUrl.set('');
    this.editorOpen.set(true);
  }

  /**
   * Open the form filled with an existing custom achievement
   */
  protected openEdit(achievement: Achievement): void {
    this.editingId.set(achievement.id);
    this.draftIcon.set(achievement.icon);
    this.draftName.set(achievement.name);
    this.draftIconUrl.set(achievement.iconUrl ?? '');
    this.editorOpen.set(true);
  }

  /**
   * Hide the form, discarding the draft
   */
  protected closeEditor(): void {
    this.editorOpen.set(false);
  }

  /**
   * Emit the created or edited achievement and close the form
   */
  protected submitEditor(event: Event): void {
    event.preventDefault();
    if (!this.canSave()) {
      return;
    }

    const iconUrl = this.draftIconUrl().trim();
    const fields: NewAchievement = {
      icon: this.draftIcon().trim(),
      name: this.draftName().trim(),
      ...(iconUrl === '' ? {} : { iconUrl })
    };
    const editingId = this.editingId();
    if (editingId === null) {
      this.achievementCreated.emit(fields);
    } else {
      this.achievementUpdated.emit({ id: editingId, ...fields });
    }
    this.closeEditor();
  }

  /**
   * Current text of the input that fired the event
   */
  protected valueOf(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
}
