import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Daisy } from '../orionix-landing/components/Daisy';
import { UserNavActions } from '../features/profile/components/UserNavActions';
import { useCurrentUser } from '../features/profile/hooks/useCurrentUser';
import { BRAND_NAME, isNavLinkActive, navLinksForSession } from './navConfig';

export function Header() {
  const { pathname } = useLocation();
  const { isAuthenticated, hydrated } = useCurrentUser();
  const links = navLinksForSession(hydrated && isAuthenticated);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  return (
    <>
      <header className="shell-header">
        <Link to="/" className="shell-brand" aria-label={BRAND_NAME}>
          <Daisy size={22} />
          <span className="shell-brand-name">{BRAND_NAME}</span>
        </Link>

        <nav className="shell-nav" aria-label="站点导航">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={isNavLinkActive(link, pathname) ? 'is-active' : undefined}
              aria-current={isNavLinkActive(link, pathname) ? 'page' : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="shell-header-right">
          <UserNavActions variant="paper" />
          <button
            type="button"
            className="shell-menu-toggle"
            aria-label={menuOpen ? '关闭菜单' : '打开菜单'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span />
          </button>
        </div>
      </header>

      {menuOpen ? (
        <div className="shell-drawer" role="dialog" aria-label="站点导航">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={isNavLinkActive(link, pathname) ? 'is-active' : undefined}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          {!isAuthenticated ? (
            <Link to="/login" className="shell-cta" onClick={() => setMenuOpen(false)}>
              登录
            </Link>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
