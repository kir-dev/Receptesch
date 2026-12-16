import type { ScaledIngredient } from './portionCalculator';

/** Export format for generated shopping list text. */
export type ShoppingListFormat = 'markdown' | 'plain';

/**
 * Formats a single scaled ingredient as a readable line item.
 *
 * @param item - Scaled ingredient to format.
 * @returns Formatted text combining quantity, unit, name, and optional note.
 */
export function formatIngredientLine(item: ScaledIngredient): string {
  const amountPart = item.formattedAmount
    ? `${item.formattedAmount} ${item.unitLabel}`
    : item.unitLabel;
  const notePart = item.note ? ` (${item.note})` : '';
  return `${amountPart} ${item.name}${notePart}`.trim();
}

/**
 * Builds a copy-ready shopping list in Markdown or plain-text bullet format,
 * omitting ingredients already marked as available at home.
 *
 * @param recipeTitle - Title included in the list header.
 * @param targetServings - Serving count shown in the header.
 * @param items - Scaled ingredients for the recipe.
 * @param excludedIds - IDs of ingredients checked off as already on hand.
 * @param format - Desired text output format.
 * @returns Complete multi-line shopping list text.
 */
export function buildShoppingListText(
  recipeTitle: string,
  targetServings: number,
  items: ScaledIngredient[],
  excludedIds: Set<number>,
  format: ShoppingListFormat,
): string {
  const active = items.filter((item) => !excludedIds.has(item.id));
  const header =
    format === 'markdown'
      ? `## Bevásárlólista — ${recipeTitle} (${targetServings} adag)`
      : `Bevásárlólista — ${recipeTitle} (${targetServings} adag)`;

  if (active.length === 0) {
    return `${header}\n(Minden hozzávaló megvan otthon!)`;
  }

  const lines = active.map((item) => {
    const line = formatIngredientLine(item);
    return format === 'markdown' ? `- [ ] ${line}` : `• ${line}`;
  });

  return [header, ...lines].join('\n');
}
