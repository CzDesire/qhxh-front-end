import { Link } from 'react-router-dom';
import { LionIcon } from './LionIcon';

interface HeroNavProps {
  visible?: boolean;
}

const NAV_LINKS = [
  { label: '首页', to: '/' },
  { label: '课程中心', to: '/courses' },
  { label: '真题库', to: '/ielts' },
  { label: '提分榜', to: '/score-board' },
];

export function HeroNav({ visible = true }: HeroNavProps) {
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
        <span>启汇曦和</span>
      </Link>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'clamp(var(--spacing-4), 2vw, var(--spacing-8))',
        }}
      >
        {NAV_LINKS.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            style={{
              color: 'rgba(255, 255, 255, 0.78)',
              textDecoration: 'none',
              fontSize: 14,
              fontWeight: 500,
              transition: 'color 200ms var(--ease-standard)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#fff';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = 'rgba(255, 255, 255, 0.78)';
            }}
          >
            {link.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
