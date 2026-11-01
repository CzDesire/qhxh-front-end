import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BrandLogo } from '@qhxh/ui';
import { Cta } from './Cta';
import { UserNavActions } from '../../features/profile/components/UserNavActions';
import { useCurrentUser } from '../../features/profile/hooks/useCurrentUser';
import { BRAND_NAME, isNavLinkActive, navLinksForSession } from '../../layouts/navConfig';

export function Nav() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { isAuthenticated, hydrated } = useCurrentUser();
  const links = navLinksForSession(hydrated && isAuthenticated);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <>
      <header className={open ? 'nav is-open' : 'nav'}>
        <Link className="brand" to="/" aria-label={BRAND_NAME}>
          <BrandLogo size={28} />
          <span className="brand-name">{BRAND_NAME}</span>
        </Link>

        <nav className="nav-links" aria-label="站点导航">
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

        {hydrated && isAuthenticated ? (
          <UserNavActions variant="light" />
        ) : (
          <Cta to="/login">登录</Cta>
        )}

        <button
          className="menu-toggle"
          aria-label={open ? '关闭菜单' : '打开菜单'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span />
        </button>
      </header>

      {open ? (
        <div className="mobile-menu">
          {links.map((link) => (
            <Link key={link.to} to={link.to} onClick={() => setOpen(false)}>
              {link.label}
            </Link>
          ))}
          {!isAuthenticated ? (
            <Cta to="/login" onClick={() => setOpen(false)}>
              登录
            </Cta>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
