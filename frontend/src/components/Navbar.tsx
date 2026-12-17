import {
  BookOpen,
  ChefHat,
  Clock,
  Dices,
  Heart,
  LogIn,
  LogOut,
  Menu,
  PlusCircle,
  Shield,
  Trophy,
  User as UserIcon,
  Utensils,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';

/**
 * Top navigation header displaying discovery routes, user account actions,
 * and role-gated links (such as the admin panel). Collapses into a hamburger
 * menu on narrow viewports.
 */
export function Navbar() {
  const { user, isAdmin, loginUrl, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    const mediaQuery = window.matchMedia('(min-width: 961px)');
    const handleViewportChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    mediaQuery.addEventListener('change', handleViewportChange);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      mediaQuery.removeEventListener('change', handleViewportChange);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    closeMenu();
    await logout();
    navigate('/');
  };

  return (
    <>
      <header className={`navbar ${menuOpen ? 'navbar-menu-open' : ''}`}>
        <div className="navbar-inner">
          <div className="navbar-top">
            <Link to="/" className="brand-link" onClick={closeMenu}>
              <span className="brand-icon">
                <ChefHat size={20} />
              </span>
              <span className="brand-text">
                <strong>Receptesch</strong>
                <small>Receptkönyv</small>
              </span>
            </Link>

            <button
              type="button"
              className="nav-toggle"
              aria-label={menuOpen ? 'Menü bezárása' : 'Menü megnyitása'}
              aria-expanded={menuOpen}
              aria-controls="primary-navigation"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>

          <div
            id="primary-navigation"
            className={`navbar-menu ${menuOpen ? 'open' : ''}`}
          >
            <nav className="nav-links" aria-label="Fő navigáció">
              <NavLink
                to="/"
                end
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeMenu}
              >
                <Utensils size={15} /> Receptek
              </NavLink>
              <NavLink
                to="/toplist"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeMenu}
              >
                <Trophy size={15} /> Toplista
              </NavLink>
              <NavLink
                to="/recent"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeMenu}
              >
                <Clock size={15} /> Legfrissebbek
              </NavLink>
              <NavLink
                to="/random"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeMenu}
              >
                <Dices size={15} /> Véletlen
              </NavLink>

              {user && (
                <>
                  <NavLink
                    to="/favorites"
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                    onClick={closeMenu}
                  >
                    <Heart size={15} /> Kedvenceim
                  </NavLink>
                  <NavLink
                    to="/my-recipes"
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                    onClick={closeMenu}
                  >
                    <BookOpen size={15} /> Saját receptjeim
                  </NavLink>
                  <NavLink
                    to="/recipes/new"
                    className={({ isActive }) =>
                      `nav-link nav-link-accent ${isActive ? 'active' : ''}`
                    }
                    onClick={closeMenu}
                  >
                    <PlusCircle size={15} /> Új recept
                  </NavLink>
                </>
              )}

              {isAdmin && (
                <NavLink
                  to="/admin"
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  onClick={closeMenu}
                >
                  <Shield size={15} /> Admin
                </NavLink>
              )}
            </nav>

            <div className="nav-actions">
              {user ? (
                <>
                  <Link
                    to="/profile"
                    className="user-pill"
                    title="Profilom"
                    onClick={closeMenu}
                  >
                    <UserIcon size={14} />
                    <span>{user.displayName}</span>
                    {user.role === 'ADMIN' && <span className="role-chip">Admin</span>}
                  </Link>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleLogout}
                  >
                    <LogOut size={14} /> Kilépés
                  </button>
                </>
              ) : (
                <a href={loginUrl} className="btn btn-primary btn-sm" onClick={closeMenu}>
                  <LogIn size={14} /> Bejelentkezés AuthSCH-val
                </a>
              )}
            </div>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          className="navbar-backdrop"
          onClick={closeMenu}
          aria-hidden="true"
        />
      )}
    </>
  );
}
