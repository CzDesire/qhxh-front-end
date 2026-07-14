import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '@qhxh/auth';
import { Button, Stack } from '@qhxh/ui';
import { User, LogOut } from 'lucide-react';

const NAV_LINKS = [
  { path: '/ielts', label: 'IELTS' },
  { path: '/alevel', label: 'A-Level' },
  { path: '/courses', label: 'Courses' },
  { path: '/materials', label: 'Materials' },
];

export function Header() {
  const { isAuthenticated, logout } = useAuth();

  return (
    <header
      style={{
        position: 'fixed',
        inset: '0 0 auto 0',
        zIndex: 40,
        height: 64,
        backgroundColor: 'var(--color-background-surface)',
        borderBottom: '1px solid var(--color-border)',
      }}
    >
      <Stack
        direction="horizontal"
        justify="between"
        vAlign="center"
        style={{ height: '100%', paddingInline: 'var(--spacing-4)' }}
      >
        <Link
          to="/"
          style={{
            color: 'var(--color-text-primary)',
            textDecoration: 'none',
            fontSize: 'var(--text-heading-5-size)',
            fontWeight: 600,
          }}
        >
          Qi Hui Xi He
        </Link>

        <nav
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--spacing-6)',
          }}
        >
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              style={({ isActive }) => ({
                color: isActive ? 'var(--color-accent)' : 'var(--color-text-secondary)',
                fontWeight: isActive ? 500 : 400,
                textDecoration: 'none',
                transition: 'color var(--duration-fast) var(--ease-standard)',
              })}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <Stack direction="horizontal" gap={3} vAlign="center">
          {isAuthenticated ? (
            <>
              <Link
                to="/profile"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-text-secondary)',
                }}
                aria-label="Profile"
              >
                <User size={16} />
              </Link>
              <Button
                variant="ghost"
                size="sm"
                label="Sign Out"
                icon={<LogOut size={16} />}
                onClick={logout}
              />
            </>
          ) : (
            <Link
              to="/login"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: 32,
                paddingInline: 'var(--spacing-3)',
                borderRadius: 'var(--radius-element)',
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-primary-foreground)',
                textDecoration: 'none',
                fontSize: 'var(--text-body-size)',
                fontWeight: 500,
              }}
            >
              Sign In
            </Link>
          )}
        </Stack>
      </Stack>
    </header>
  );
}
