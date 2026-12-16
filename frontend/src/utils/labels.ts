import type { Difficulty, IngredientUnit, RecipeSort, Role } from '../api/types';

/** Display labels for recipe difficulty levels. */
export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  EASY: 'Könnyű',
  MEDIUM: 'Közepes',
  HARD: 'Nehéz',
};

/** Display labels for user roles. */
export const ROLE_LABELS: Record<Role, string> = {
  USER: 'Felhasználó',
  ADMIN: 'Adminisztrátor',
};

/** Short display labels for ingredient measurement units. */
export const UNIT_LABELS: Record<IngredientUnit, string> = {
  G: 'g',
  KG: 'kg',
  ML: 'ml',
  DL: 'dl',
  L: 'l',
  DB: 'db',
  EK: 'ek',
  TK: 'tk',
  CSIPET: 'csipet',
  CSOMAG: 'csomag',
  IZLES_SZERINT: 'ízlés szerint',
};

/** Display labels for recipe sort modes. */
export const SORT_LABELS: Record<RecipeSort, string> = {
  NEWEST: 'Legfrissebbek',
  MOST_STARRED: 'Legtöbb csillag',
  FASTEST: 'Leggyorsabb',
  TITLE_ASC: 'Név szerint (A–Z)',
};

/**
 * Formats a duration in minutes into a concise hours/minutes label.
 *
 * @param minutes - Total duration in minutes.
 * @returns Formatted duration text (e.g. `"45 perc"` or `"1 óra 30 perc"`).
 */
export function formatDuration(minutes: number): string {
  if (minutes <= 0) return '0 perc';
  if (minutes < 60) return `${minutes} perc`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hours} óra` : `${hours} óra ${rem} perc`;
}

/**
 * Formats an ISO-8601 timestamp using the `hu-HU` short date format.
 *
 * @param iso - ISO-8601 date or timestamp string.
 * @returns Localized date string, or the original input if parsing fails.
 */
export function formatDateHu(iso: string): string {
  try {
    return new Intl.DateTimeFormat('hu-HU', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
