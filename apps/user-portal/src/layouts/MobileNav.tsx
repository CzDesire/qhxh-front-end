import { NavLink, useLocation } from 'react-router-dom';
import { useCurrentUser } from '../features/profile/hooks/useCurrentUser';
import { isNavLinkActive, MOBILE_TAB_LINKS } from './navConfig';

export function MobileNav() {
  const { pathname } = useLocation();
  const { isAuthenticated, hydrated } = useCurrentUser();
  const meTo = hydrated && isAuthenticated ? '/profile/info' : '/login';
  const meActive = pathname === '/profile' || pathname.startsWith('/profile/');

  return (
    <nav className="shell-tabbar" aria-label="移动导航">
      {MOBILE_TAB_LINKS.map((link) => {
        const active = isNavLinkActive(link, pathname);
        return (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={active ? 'is-on' : undefined}
          >
            <i aria-hidden />
            {link.label}
          </NavLink>
        );
      })}
      <NavLink to={meTo} className={meActive ? 'is-on' : undefined}>
        <i aria-hidden />
        {hydrated && isAuthenticated ? '我的' : '登录'}
      </NavLink>
    </nav>
  );
}
