import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiClient, unwrap, unwrapVoid } from '../../api/client';
import type { CategoryDto } from '../../api/types';

interface AdminCategoriesTabProps {
  onSuccess: (message: string) => void;
  onError: (err: unknown, fallback: string) => void;
}

/**
 * Admin panel tab for creating, renaming, and deleting recipe categories,
 * including reassigning recipes when deleting an in-use category.
 */
export function AdminCategoriesTab({ onSuccess, onError }: AdminCategoriesTabProps) {
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [editingCatName, setEditingCatName] = useState('');
  const [deletingCatId, setDeletingCatId] = useState<number | null>(null);
  const [replacementCatId, setReplacementCatId] = useState<number>(0);

  const loadCategories = useCallback(async () => {
    try {
      const res = await apiClient.GET('/api/categories');
      setCategories(unwrap<CategoryDto[]>(res));
    } catch (err) {
      onError(err, 'Nem sikerült betölteni a kategóriákat.');
    }
  }, [onError]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const handleCreateCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      const res = await apiClient.POST('/api/categories', {
        body: { name: newCategoryName.trim() },
      });
      unwrap<CategoryDto>(res);
      setNewCategoryName('');
      onSuccess('Új kategória létrehozva.');
      void loadCategories();
    } catch (err) {
      onError(err, 'Nem sikerült létrehozni a kategóriát.');
    }
  };

  const handleRenameCategory = async (id: number) => {
    if (!editingCatName.trim()) return;
    try {
      const res = await apiClient.PUT('/api/categories/{id}', {
        params: { path: { id } },
        body: { name: editingCatName.trim() },
      });
      unwrap<CategoryDto>(res);
      setEditingCatId(null);
      onSuccess('Kategória átnevezve.');
      void loadCategories();
    } catch (err) {
      onError(err, 'Nem sikerült átnevezni a kategóriát.');
    }
  };

  const confirmDeleteCategory = async (id: number, replacementId?: number) => {
    try {
      const res = await apiClient.DELETE('/api/categories/{id}', {
        params: {
          path: { id },
          query: replacementId ? { replacementCategoryId: replacementId } : undefined,
        },
      });
      unwrapVoid(res);
      setDeletingCatId(null);
      onSuccess('Kategória törölve.');
      void loadCategories();
    } catch (err) {
      onError(err, 'Nem sikerült törölni a kategóriát.');
    }
  };

  const startDeleteCategory = (cat: CategoryDto) => {
    if (cat.recipeCount > 0) {
      const fallback = categories.find((c) => c.id !== cat.id);
      if (!fallback) {
        onError(null, 'Nem törölhető az utolsó kategória, amíg receptek tartoznak hozzá.');
        return;
      }
      setDeletingCatId(cat.id);
      setReplacementCatId(fallback.id);
      return;
    }
    if (!window.confirm(`Biztosan törlöd a(z) "${cat.name}" kategóriát?`)) return;
    void confirmDeleteCategory(cat.id, undefined);
  };

  return (
    <section className="card form-stack">
      <form className="inline-add-form" onSubmit={handleCreateCategory}>
        <input
          type="text"
          required
          minLength={2}
          maxLength={64}
          value={newCategoryName}
          onChange={(e) => setNewCategoryName(e.target.value)}
          placeholder="Új kategória neve (pl. Reggeli)..."
        />
        <button type="submit" className="btn btn-primary btn-sm">
          <Plus size={15} /> Hozzáadás
        </button>
      </form>

      <div className="taxonomy-list">
        {categories.map((cat) => (
          <div key={cat.id} className="taxonomy-item">
            {editingCatId === cat.id ? (
              <div className="taxonomy-edit-row">
                <input
                  type="text"
                  value={editingCatName}
                  onChange={(e) => setEditingCatName(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => void handleRenameCategory(cat.id)}
                >
                  <Check size={14} /> Mentés
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setEditingCatId(null)}
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <div className="taxonomy-row">
                <div>
                  <strong>{cat.name}</strong>{' '}
                  <span className="badge-subtle">{cat.slug}</span>{' '}
                  <span className="muted-sm">({cat.recipeCount} recept)</span>
                </div>
                <div className="table-actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setEditingCatId(cat.id);
                      setEditingCatName(cat.name);
                    }}
                  >
                    <Pencil size={13} /> Átnevezés
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => startDeleteCategory(cat)}
                  >
                    <Trash2 size={13} /> Törlés
                  </button>
                </div>
              </div>
            )}

            {deletingCatId === cat.id && (
              <div className="reassign-box">
                <span>
                  Ehhez a kategóriához {cat.recipeCount} recept tartozik. Helyettesítő
                  kategória:
                </span>
                <select
                  value={replacementCatId}
                  onChange={(e) => setReplacementCatId(Number(e.target.value))}
                >
                  {categories
                    .filter((c) => c.id !== cat.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => void confirmDeleteCategory(cat.id, replacementCatId)}
                >
                  Áthelyezés és törlés
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setDeletingCatId(null)}
                >
                  Mégse
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
