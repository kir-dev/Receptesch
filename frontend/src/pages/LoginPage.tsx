import { LogIn } from 'lucide-react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';

/**
 * AuthSCH OAuth2 sign-in page prompting unauthenticated visitors to continue via AuthSCH.
 */
export function LoginPage() {
  const { user, status, loginUrl } = useAuth();
  const [searchParams] = useSearchParams();
  const errorParam = searchParams.get('error');

  if (status === 'loading') {
    return <div className="state-box">Betöltés...</div>;
  }
  if (user) {
    return <Navigate to="/" replace />;
  }

  const errorMessage =
    errorParam === 'disabled'
      ? 'A fiókod le van tiltva. Kérjük, vedd fel a kapcsolatot egy adminisztrátorral.'
      : errorParam
        ? 'Sikertelen AuthSCH bejelentkezés. Próbáld újra.'
        : null;

  return (
    <div className="auth-card-wrap">
      <section className="card auth-card">
        <div className="auth-header">
          <div className="brand-icon">
            <LogIn size={20} />
          </div>
          <div>
            <h1>Bejelentkezés</h1>
            <p>Lépj be a Receptesch fiókodba AuthSCH segítségével.</p>
          </div>
        </div>

        {errorMessage && <div className="alert alert-error">{errorMessage}</div>}

        <div className="form-stack">
          <p className="field-hint">
            Első bejelentkezéskor a fiókod automatikusan létrejön az AuthSCH profilod alapján.
          </p>
          <a href={loginUrl} className="btn btn-primary">
            <LogIn size={16} /> Bejelentkezés AuthSCH-val
          </a>
        </div>

        <p className="auth-footer">
          <Link to="/">Vissza a receptekhez</Link>
        </p>
      </section>
    </div>
  );
}
