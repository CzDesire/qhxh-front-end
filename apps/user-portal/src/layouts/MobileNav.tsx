import { useLocation, NavLink } from 'react-router-dom';
import { Home, BookOpen, GraduationCap, Wrench, Rocket } from 'lucide-react';
import { Stack, Text } from '@qhxh/ui';
import { useCurrentUser } from '../features/profile/hooks/useCurrentUser';
import { isNavLinkActive, navLinksForSession } from './navConfig';

const MOBILE_ICONS: Record<string, typeof Home> = {
  '/': Home,
  '/courses': GraduationCap,
  '/ielts': BookOpen,
  '/ielts/practice': BookOpen,
  '/tools': Wrench,
  '/sprint': Rocket,
};

export function MobileNav() {
  const { pathname } = useLocation();
  const { isAuthenticated, hydrated } = useCurrentUser();
  const links = navLinksForSession(hydrated && isAuthenticated);

  return (
    <>
      <style>{`
        @media (min-width: 768px) {
          .mobile-nav {
            display: none;
          }
        }
      `}</style>
      <nav
        className="mobile-nav"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 40,
          height: 64,
          backgroundColor: 'rgba(0, 0, 0, 0.92)',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        }}
      >
        <Stack direction="horizontal" justify="around" vAlign="center" style={{ height: '100%' }}>
          {links.map((link) => {
            const Icon = MOBILE_ICONS[link.to];
            const active = isNavLinkActive(link, pathname);
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 'var(--spacing-1)',
                  color: active ? '#fff' : 'rgba(255, 255, 255, 0.55)',
                  textDecoration: 'none',
                  fontWeight: active ? 600 : 500,
                }}
              >
                {Icon ? <Icon size={20} /> : null}
                <Text type="label" size="2xs">
                  {link.label}
                </Text>
              </NavLink>
            );
          })}
        </Stack>
      </nav>
    </>
  );
}
