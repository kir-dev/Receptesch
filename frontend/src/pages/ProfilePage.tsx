import { Save, User as UserIcon } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { apiClient, isApiError, unwrap } from '../api/client';
import type { UserDto } from '../api/types';
import { useAuth } from '../auth/AuthProvider';
import { formatDateHu, ROLE_LABELS } from '../utils/labels';

/**
 * Account settings page allowing the signed-in user to view their AuthSCH account details
 * and update their display name.
 */
export function ProfilePage() {
  const { user, status, refresh } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName);
    }
  }, [user]);

  if (status === 'loading') {
    return <div className="state-box">Betöltés...</div>;
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: '/profile' }} />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);
    setSaving(true);
    try {
      const result = await apiClient.PATCH('/api/users/me', {
        body: {
          displayName: displayName.trim() || undefined,
        },
      });
      unwrap<UserDto>(result);
      await refresh();
      setMessage('A profil adatai sikeresen frissítve.');
    } catch (err) {
      setError(isApiError(err) ? err.detail : 'Hiba történt a mentés során.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="narrow-container">
      <section className="card">
        <div className="auth-header">
          <div className="brand-icon">
            <UserIcon size={20} />
          </div>
          <div>
            <h1>Profilom</h1>
            <p>
              @{user.username}
              {user.email ? ` · ${user.email}` : ''} · {ROLE_LABELS[user.role]} · Regisztrált:{' '}
              {formatDateHu(user.createdAt)}
            </p>
          </div>
        </div>

        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        <form className="form-stack" onSubmit={handleSubmit}>
          <label className="field">
            <span>Megjelenített név</span>
            <input
              type="text"
              required
              minLength={2}
              maxLength={64}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
            <small className="field-hint">
              A bejelentkezést az AuthSCH kezeli; itt a recepteken megjelenő nevedet szabhatod
              testre.
            </small>
          </label>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={15} /> {saving ? 'Mentés...' : 'Változtatások mentése'}
          </button>
        </form>
      </section>
    </div>
  );
}
