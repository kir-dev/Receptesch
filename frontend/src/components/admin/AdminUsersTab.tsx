import { Search, Trash2, UserCheck, UserX } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { apiClient, unwrap, unwrapVoid } from '../../api/client';
import type { AdminUserDto, PageResponse, Role } from '../../api/types';
import { formatDateHu, ROLE_LABELS } from '../../utils/labels';
import { Pagination } from '../Pagination';

interface AdminUsersTabProps {
  currentUserId: number;
  onSuccess: (message: string) => void;
  onError: (err: unknown, fallback: string) => void;
}

/**
 * Admin panel tab for searching, filtering, promoting/demoting, toggling, and deleting users.
 */
export function AdminUsersTab({ currentUserId, onSuccess, onError }: AdminUsersTabProps) {
  const [userQuery, setUserQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<Role | ''>('');
  const [enabledFilter, setEnabledFilter] = useState<'' | 'true' | 'false'>('');
  const [userPage, setUserPage] = useState(0);
  const [usersData, setUsersData] = useState<PageResponse<AdminUserDto> | null>(null);
  const [usersLoading, setUsersLoading] = useState(false);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const res = await apiClient.GET('/api/admin/users', {
        params: {
          query: {
            q: userQuery.trim() || undefined,
            role: roleFilter || undefined,
            enabled: enabledFilter === '' ? undefined : enabledFilter === 'true',
            page: userPage,
            size: 15,
          },
        },
      });
      setUsersData(unwrap<PageResponse<AdminUserDto>>(res));
    } catch (err) {
      onError(err, 'Nem sikerült betölteni a felhasználókat.');
    } finally {
      setUsersLoading(false);
    }
  }, [userQuery, roleFilter, enabledFilter, userPage, onError]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleToggleRole = async (target: AdminUserDto) => {
    const nextRole: Role = target.role === 'ADMIN' ? 'USER' : 'ADMIN';
    try {
      const res = await apiClient.PATCH('/api/admin/users/{id}/role', {
        params: { path: { id: target.id } },
        body: { role: nextRole },
      });
      const updated = unwrap<AdminUserDto>(res);
      setUsersData((prev) =>
        prev
          ? { ...prev, items: prev.items.map((u) => (u.id === updated.id ? updated : u)) }
          : prev,
      );
      onSuccess(`${updated.displayName} új szerepköre: ${ROLE_LABELS[updated.role]}.`);
    } catch (err) {
      onError(err, 'Nem sikerült módosítani a szerepkört.');
    }
  };

  const handleToggleStatus = async (target: AdminUserDto) => {
    try {
      const res = await apiClient.PATCH('/api/admin/users/{id}/status', {
        params: { path: { id: target.id } },
        body: { enabled: !target.enabled },
      });
      const updated = unwrap<AdminUserDto>(res);
      setUsersData((prev) =>
        prev
          ? { ...prev, items: prev.items.map((u) => (u.id === updated.id ? updated : u)) }
          : prev,
      );
      onSuccess(
        updated.enabled
          ? `${updated.displayName} fiókja újra aktív.`
          : `${updated.displayName} fiókja letiltva.`,
      );
    } catch (err) {
      onError(err, 'Nem sikerült módosítani a fiók állapotát.');
    }
  };

  const handleDeleteUser = async (target: AdminUserDto) => {
    const hasRecipes = target.recipeCount > 0;
    const msg = hasRecipes
      ? `${target.displayName} felhasználónak ${target.recipeCount} receptje van. Biztosan törlöd a fiókot ÉS az összes receptjét is?`
      : `Biztosan törlöd ${target.displayName} (@${target.username}) fiókját?`;
    if (!window.confirm(msg)) return;

    try {
      const res = await apiClient.DELETE('/api/admin/users/{id}', {
        params: {
          path: { id: target.id },
          query: { deleteRecipes: hasRecipes },
        },
      });
      unwrapVoid(res);
      onSuccess(`${target.displayName} fiókja törölve.`);
      void loadUsers();
    } catch (err) {
      onError(err, 'Nem sikerült törölni a felhasználót.');
    }
  };

  return (
    <section className="card form-stack">
      <div className="admin-filter-row">
        <label className="search-input-wrap">
          <Search size={15} />
          <input
            type="search"
            value={userQuery}
            onChange={(e) => {
              setUserQuery(e.target.value);
              setUserPage(0);
            }}
            placeholder="Keresés felhasználónév vagy név alapján..."
          />
        </label>

        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value as Role | '');
            setUserPage(0);
          }}
          aria-label="Szerepkör szűrés"
        >
          <option value="">Minden szerepkör</option>
          <option value="USER">Felhasználó</option>
          <option value="ADMIN">Adminisztrátor</option>
        </select>

        <select
          value={enabledFilter}
          onChange={(e) => {
            setEnabledFilter(e.target.value as '' | 'true' | 'false');
            setUserPage(0);
          }}
          aria-label="Állapot szűrés"
        >
          <option value="">Minden állapot</option>
          <option value="true">Aktív</option>
          <option value="false">Letiltva</option>
        </select>
      </div>

      {usersLoading ? (
        <div className="muted-sm">Felhasználók betöltése...</div>
      ) : usersData && usersData.items.length > 0 ? (
        <>
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Felhasználó</th>
                  <th>Szerepkör</th>
                  <th>Állapot</th>
                  <th>Receptek</th>
                  <th>Regisztráció</th>
                  <th className="text-right">Műveletek</th>
                </tr>
              </thead>
              <tbody>
                {usersData.items.map((u) => {
                  const isSelf = u.id === currentUserId;
                  return (
                    <tr key={u.id}>
                      <td>
                        <strong>{u.displayName}</strong>{' '}
                        {isSelf && <span className="badge-subtle">Te</span>}
                        <div className="muted-sm" style={{ marginTop: 0 }}>
                          @{u.username}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`pill ${u.role === 'ADMIN' ? 'pill-accent' : 'badge-subtle'}`}
                        >
                          {ROLE_LABELS[u.role]}
                        </span>
                      </td>
                      <td>
                        <span className={`diff-pill ${u.enabled ? 'diff-easy' : 'diff-hard'}`}>
                          {u.enabled ? 'Aktív' : 'Letiltva'}
                        </span>
                      </td>
                      <td>{u.recipeCount}</td>
                      <td>{formatDateHu(u.createdAt)}</td>
                      <td className="text-right">
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => void handleToggleRole(u)}
                            title={
                              u.role === 'ADMIN'
                                ? 'Visszaminősítés felhasználóvá'
                                : 'Előléptetés adminisztrátorrá'
                            }
                          >
                            {u.role === 'ADMIN' ? '→ Felhasználó' : '→ Admin'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            disabled={isSelf}
                            onClick={() => void handleToggleStatus(u)}
                            title={u.enabled ? 'Fiók letiltása' : 'Fiók engedélyezése'}
                          >
                            {u.enabled ? <UserX size={14} /> : <UserCheck size={14} />}
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={isSelf}
                            onClick={() => void handleDeleteUser(u)}
                            title="Felhasználó törlése"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination
            page={usersData.page}
            totalPages={usersData.totalPages}
            onPageChange={setUserPage}
          />
        </>
      ) : (
        <div className="muted-sm">Nincs a szűrésnek megfelelő felhasználó.</div>
      )}
    </section>
  );
}
