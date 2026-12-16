import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiClient, unwrap, unwrapVoid } from '../../api/client';
import type { TagDto } from '../../api/types';

interface AdminTagsTabProps {
  onSuccess: (message: string) => void;
  onError: (err: unknown, fallback: string) => void;
}

/**
 * Admin panel tab for creating, renaming, and removing recipe tags.
 */
export function AdminTagsTab({ onSuccess, onError }: AdminTagsTabProps) {
  const [tags, setTags] = useState<TagDto[]>([]);
  const [newTagName, setNewTagName] = useState('');
  const [editingTagId, setEditingTagId] = useState<number | null>(null);
  const [editingTagName, setEditingTagName] = useState('');

  const loadTags = useCallback(async () => {
    try {
      const res = await apiClient.GET('/api/tags');
      setTags(unwrap<TagDto[]>(res));
    } catch (err) {
      onError(err, 'Nem sikerült betölteni a címkéket.');
    }
  }, [onError]);

  useEffect(() => {
    void loadTags();
  }, [loadTags]);

  const handleCreateTag = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTagName.trim()) return;
    try {
      const res = await apiClient.POST('/api/tags', { body: { name: newTagName.trim() } });
      unwrap<TagDto>(res);
      setNewTagName('');
      onSuccess('Új címke létrehozva.');
      void loadTags();
    } catch (err) {
      onError(err, 'Nem sikerült létrehozni a címkét.');
    }
  };

  const handleRenameTag = async (id: number) => {
    if (!editingTagName.trim()) return;
    try {
      const res = await apiClient.PUT('/api/tags/{id}', {
        params: { path: { id } },
        body: { name: editingTagName.trim() },
      });
      unwrap<TagDto>(res);
      setEditingTagId(null);
      onSuccess('Címke átnevezve.');
      void loadTags();
    } catch (err) {
      onError(err, 'Nem sikerült átnevezni a címkét.');
    }
  };

  const handleDeleteTag = async (tag: TagDto) => {
    if (!window.confirm(`Biztosan törlöd a(z) "#${tag.name}" címkét? (A receptek megmaradnak.)`)) {
      return;
    }
    try {
      const res = await apiClient.DELETE('/api/tags/{id}', { params: { path: { id: tag.id } } });
      unwrapVoid(res);
      onSuccess('Címke törölve.');
      void loadTags();
    } catch (err) {
      onError(err, 'Nem sikerült törölni a címkét.');
    }
  };

  return (
    <section className="card form-stack">
      <form className="inline-add-form" onSubmit={handleCreateTag}>
        <input
          type="text"
          required
          minLength={2}
          maxLength={64}
          value={newTagName}
          onChange={(e) => setNewTagName(e.target.value)}
          placeholder="Új címke neve (pl. Magas fehérje)..."
        />
        <button type="submit" className="btn btn-primary btn-sm">
          <Plus size={15} /> Hozzáadás
        </button>
      </form>

      <div className="taxonomy-list">
        {tags.map((tag) => (
          <div key={tag.id} className="taxonomy-item">
            {editingTagId === tag.id ? (
              <div className="taxonomy-edit-row">
                <input
                  type="text"
                  value={editingTagName}
                  onChange={(e) => setEditingTagName(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => void handleRenameTag(tag.id)}
                >
                  <Check size={14} /> Mentés
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setEditingTagId(null)}
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <div className="taxonomy-row">
                <div>
                  <strong>#{tag.name}</strong>{' '}
                  <span className="badge-subtle">{tag.slug}</span>{' '}
                  <span className="muted-sm">({tag.recipeCount} recept)</span>
                </div>
                <div className="table-actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setEditingTagId(tag.id);
                      setEditingTagName(tag.name);
                    }}
                  >
                    <Pencil size={13} /> Átnevezés
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => void handleDeleteTag(tag)}
                  >
                    <Trash2 size={13} /> Törlés
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
