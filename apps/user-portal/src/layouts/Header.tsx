import { Link, useLocation } from 'react-router-dom';
import { LionIcon } from '../features/home/components/LionIcon';
import { UserNavActions } from '../features/profile/components/UserNavActions';
import { useCurrentUser } from '../features/profile/hooks/useCurrentUser';
import { BRAND_NAME, isNavLinkActive, navLinksForSession } from './navConfig';

export function Header() {
  const { pathname } = useLocation();
  const { isAuthenticated, hydrated } = useCurrentUser();
  const links = navLinksForSession(hydrated && isAuthenticated);

  return (
    <header
      style={{
        position: 'fixed',
        inset: '0 0 auto 0',
        zIndex: 40,
        height: 64,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingInline: 'clamp(var(--spacing-6), 4vw, var(--spacing-12))',
        background: 'linear-gradient(180deg, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.88) 100%)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      <Link
        to="/"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--spacing-2)',
          color: '#fff',
          textDecoration: 'none',
          fontSize: 15,
          fontWeight: 600,
          letterSpacing: '-0.01em',
        }}
      >
        <LionIcon size={22} color="#fff" />
        <span>{BRAND_NAME}</span>
      </Link>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'clamp(var(--spacing-4), 2vw, var(--spacing-8))',
        }}
      >
        <nav
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'clamp(var(--spacing-4), 2vw, var(--spacing-8))',
          }}
        >
          {links.map((link) => {
            const isActive = isNavLinkActive(link, pathname);

            return (
              <Link
                key={link.to}
                to={link.to}
                style={{
                  color: isActive ? '#fff' : 'rgba(255, 255, 255, 0.78)',
                  textDecoration: 'none',
                  fontSize: 14,
                  fontWeight: isActive ? 600 : 500,
                  transition: 'color 200ms var(--ease-standard)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#fff';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = isActive ? '#fff' : 'rgba(255, 255, 255, 0.78)';
                }}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <UserNavActions variant="dark" />
      </div>
    </header>
  );
}
