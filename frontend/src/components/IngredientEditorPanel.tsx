import { Plus, Trash2 } from 'lucide-react';
import type { IngredientUnit } from '../api/types';
import { UNIT_LABELS } from '../utils/labels';

/** Editable ingredient row state used inside the recipe form. */
export interface IngredientDraft {
  key: number;
  name: string;
  amount: string;
  unit: IngredientUnit;
  scalable: boolean;
  note: string;
}

const ALL_UNITS: IngredientUnit[] = [
  'G',
  'KG',
  'ML',
  'DL',
  'L',
  'DB',
  'EK',
  'TK',
  'CSIPET',
  'CSOMAG',
  'IZLES_SZERINT',
];

let nextIngredientKey = 1;

/**
 * Creates a blank {@link IngredientDraft} row with a unique client-side key.
 *
 * @returns Newly initialized ingredient draft.
 */
export function createEmptyIngredient(): IngredientDraft {
  return {
    key: nextIngredientKey++,
    name: '',
    amount: '',
    unit: 'G',
    scalable: true,
    note: '',
  };
}

/**
 * Allocates the next unique client-side key for an ingredient row.
 *
 * @returns Monotonically increasing numeric key.
 */
export function createIngredientKey(): number {
  return nextIngredientKey++;
}

interface IngredientEditorPanelProps {
  ingredients: IngredientDraft[];
  onIngredientsChange: (next: IngredientDraft[]) => void;
}

/**
 * Interactive editor section for adding, modifying, and removing recipe ingredients.
 */
export function IngredientEditorPanel({
  ingredients,
  onIngredientsChange,
}: IngredientEditorPanelProps) {
  const updateIngredient = (key: number, patch: Partial<IngredientDraft>) => {
    onIngredientsChange(
      ingredients.map((item) => {
        if (item.key !== key) return item;
        const next = { ...item, ...patch };
        if (next.unit === 'IZLES_SZERINT') {
          next.scalable = false;
          next.amount = '';
        }
        return next;
      }),
    );
  };

  return (
    <section className="card form-stack">
      <div className="card-header-row" style={{ marginBottom: 0 }}>
        <div>
          <h2 className="section-title">Hozzávalók *</h2>
          <p className="muted-sm">
            A skálázható hozzávalókat az adag kalkulátor automatikusan átszámolja.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => onIngredientsChange([...ingredients, createEmptyIngredient()])}
        >
          <Plus size={14} /> Hozzávaló
        </button>
      </div>

      <div className="ingredient-editor-list">
        {ingredients.map((ing) => {
          const isToTaste = ing.unit === 'IZLES_SZERINT';
          return (
            <div key={ing.key} className="ingredient-editor-row">
              <input
                type="text"
                required
                maxLength={100}
                placeholder="Hozzávaló neve (pl. Liszt)"
                value={ing.name}
                onChange={(e) => updateIngredient(ing.key, { name: e.target.value })}
              />
              <input
                type="number"
                step="any"
                min={0.001}
                disabled={isToTaste}
                required={ing.scalable && !isToTaste}
                placeholder={isToTaste ? '—' : 'Menny.'}
                value={ing.amount}
                onChange={(e) => updateIngredient(ing.key, { amount: e.target.value })}
              />
              <select
                value={ing.unit}
                onChange={(e) =>
                  updateIngredient(ing.key, { unit: e.target.value as IngredientUnit })
                }
              >
                {ALL_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {UNIT_LABELS[u]}
                  </option>
                ))}
              </select>
              <input
                type="text"
                maxLength={255}
                placeholder="Megjegyzés (opcionális)"
                value={ing.note}
                onChange={(e) => updateIngredient(ing.key, { note: e.target.value })}
              />
              <label className="scale-toggle" title="Skálázódjon az adagszámmal?">
                <input
                  type="checkbox"
                  disabled={isToTaste}
                  checked={!isToTaste && ing.scalable}
                  onChange={(e) => updateIngredient(ing.key, { scalable: e.target.checked })}
                />
                <span>Skálázható</span>
              </label>
              <button
                type="button"
                className="icon-btn"
                disabled={ingredients.length <= 1}
                onClick={() =>
                  onIngredientsChange(ingredients.filter((item) => item.key !== ing.key))
                }
                title="Hozzávaló törlése"
                aria-label="Hozzávaló törlése"
              >
                <Trash2 size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
