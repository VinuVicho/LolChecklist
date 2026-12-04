import { CUSTOM_ACHIEVEMENT_ID_START, MAX_ACHIEVEMENT_NAME_LENGTH } from '../data/achievements';
import { Achievement } from '../models/achievement';

const graphemeSegmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

/**
 * Whether the text is exactly one user-perceived character (e.g. a single emoji,
 * even a multi-codepoint one like a flag or a family), ignoring surrounding whitespace
 */
export const isSingleCharacter = (value: string): boolean => {
  const trimmed = value.trim();
  return trimmed !== '' && Array.from(graphemeSegmenter.segment(trimmed)).length === 1;
};

/**
 * Whether the text is an http(s) URL that is safe to use as an image source
 */
export const isValidIconUrl = (value: string): boolean => {
  try {
    const { protocol } = new URL(value);
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
};

/**
 * Turns untrusted data (localStorage or a loaded save file) into a clean list of custom
 * achievements. Invalid entries are dropped, fields are trimmed, and an unusable
 * `iconUrl` is discarded so the emoji icon is used instead.
 */
export const sanitizeCustomAchievements = (value: unknown): Achievement[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  const usedIds = new Set<number>();
  const result: Achievement[] = [];
  for (const item of value as unknown[]) {
    if (typeof item !== 'object' || item === null) {
      continue;
    }
    const record = item as Record<string, unknown>;
    const id = record['id'];
    const name = record['name'];
    const icon = record['icon'];
    const iconUrl = record['iconUrl'];

    if (
      typeof id !== 'number' ||
      !Number.isInteger(id) ||
      id < CUSTOM_ACHIEVEMENT_ID_START ||
      usedIds.has(id) ||
      typeof name !== 'string' ||
      name.trim() === '' ||
      typeof icon !== 'string' ||
      !isSingleCharacter(icon)
    ) {
      continue;
    }

    usedIds.add(id);
    const trimmedIconUrl = typeof iconUrl === 'string' ? iconUrl.trim() : '';
    result.push({
      id,
      name: name.trim().slice(0, MAX_ACHIEVEMENT_NAME_LENGTH),
      icon: icon.trim(),
      ...(isValidIconUrl(trimmedIconUrl) ? { iconUrl: trimmedIconUrl } : {})
    });
  }
  return result;
};
