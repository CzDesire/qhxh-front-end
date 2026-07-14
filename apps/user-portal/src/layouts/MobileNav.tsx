import { NavLink } from 'react-router-dom';
import { Home, BookOpen, GraduationCap, User } from 'lucide-react';
import { Stack, Text } from '@qhxh/ui';

const MOBILE_LINKS = [
  { path: '/', label: 'Home', icon: Home },
  { path: '/ielts', label: 'Practice', icon: BookOpen },
  { path: '/courses', label: 'Courses', icon: GraduationCap },
  { path: '/profile', label: 'Me', icon: User },
];

export function MobileNav() {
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
          backgroundColor: 'var(--color-background-surface)',
          borderTop: '1px solid var(--color-border)',
        }}
      >
        <Stack direction="horizontal" justify="around" vAlign="center" style={{ height: '100%' }}>
          {MOBILE_LINKS.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              style={({ isActive }) => ({
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 'var(--spacing-1)',
                color: isActive ? 'var(--color-accent)' : 'var(--color-text-secondary)',
                textDecoration: 'none',
                fontWeight: isActive ? 500 : 400,
              })}
            >
              <link.icon size={20} />
              <Text type="label" size="2xs">
                {link.label}
              </Text>
            </NavLink>
          ))}
        </Stack>
      </nav>
    </>
  );
}
