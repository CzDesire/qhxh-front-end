import { Link, useLocation } from 'react-router-dom';
import { LionIcon } from './LionIcon';
import { UserNavActions } from '../../profile/components/UserNavActions';
import { BRAND_NAME, NAV_LINKS, isNavLinkActive } from '../../../layouts/navConfig';

interface HeroNavProps {
  visible?: boolean;
}

export function HeroNav({ visible = true }: HeroNavProps) {
  const { pathname } = useLocation();

  return (
    <nav
      style={{
        position: 'absolute',
        inset: '0 0 auto 0',
        zIndex: 50,
        height: 64,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingInline: 'clamp(var(--spacing-6), 4vw, var(--spacing-12))',
        background: 'linear-gradient(180deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0) 100%)',
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(-8px)',
        transition: 'opacity 800ms var(--ease-standard), transform 800ms var(--ease-standard)',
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
        {NAV_LINKS.map((link) => {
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

        <UserNavActions variant="dark" />
      </div>
    </nav>
  );
}
