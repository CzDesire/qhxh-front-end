import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { LionIcon } from './LionIcon';
import { UserNavActions } from '../../profile/components/UserNavActions';
import { BRAND_NAME, isNavLinkActive, navLinksForSession } from '../../../layouts/navConfig';
import { useCurrentUser } from '../../profile/hooks/useCurrentUser';

interface HeroNavProps {
  visible?: boolean;
  /** light：浅色首屏（深色文字）；dark：深色首屏（白字） */
  variant?: 'light' | 'dark';
}

export function HeroNav({ visible = true, variant = 'dark' }: HeroNavProps) {
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const { isAuthenticated, hydrated } = useCurrentUser();
  const links = navLinksForSession(hydrated && isAuthenticated);
  const isLight = variant === 'light';

  const brandColor = isLight ? '#0f172a' : '#fff';
  const linkIdle = isLight ? 'rgba(15, 23, 42, 0.68)' : 'rgba(255, 255, 255, 0.78)';
  const linkActive = isLight ? '#0f172a' : '#fff';

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  return (
    <>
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
          background: isLight
            ? 'linear-gradient(180deg, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0) 100%)'
            : 'linear-gradient(180deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0) 100%)',
          backdropFilter: isLight ? 'blur(6px)' : undefined,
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
            color: brandColor,
            textDecoration: 'none',
            fontSize: 15,
            fontWeight: 600,
            letterSpacing: '-0.01em',
          }}
        >
          <LionIcon size={22} color={brandColor} />
          <span>{BRAND_NAME}</span>
        </Link>

        <div
          className="hero-nav-desktop"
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
                  color: isActive ? linkActive : linkIdle,
                  textDecoration: 'none',
                  fontSize: 14,
                  fontWeight: isActive ? 600 : 500,
                  transition: 'color 200ms var(--ease-standard)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = linkActive;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = isActive ? linkActive : linkIdle;
                }}
              >
                {link.label}
              </Link>
            );
          })}

          <UserNavActions variant={isLight ? 'light' : 'dark'} />
        </div>

        <div className="hero-nav-mobile" style={{ display: 'none', alignItems: 'center', gap: 10 }}>
          <UserNavActions variant={isLight ? 'light' : 'dark'} />
          <button
            type="button"
            aria-label={menuOpen ? '关闭菜单' : '打开菜单'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 40,
              height: 40,
              borderRadius: 10,
              border: isLight
                ? '1px solid rgba(15, 23, 42, 0.12)'
                : '1px solid rgba(255,255,255,0.28)',
              background: isLight ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.08)',
              color: brandColor,
              cursor: 'pointer',
            }}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      {menuOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="站点导航"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
          }}
        >
          <button
            type="button"
            aria-label="关闭导航菜单"
            onClick={() => setMenuOpen(false)}
            style={{
              position: 'absolute',
              inset: 0,
              border: 'none',
              padding: 0,
              margin: 0,
              cursor: 'pointer',
              background: 'rgba(15, 23, 42, 0.28)',
              backdropFilter: 'blur(4px)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              width: 'min(320px, 88vw)',
              height: '100%',
              background: '#fff',
              boxShadow: '-8px 0 40px rgba(15, 23, 42, 0.12)',
              padding: '20px 20px 32px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              zIndex: 1,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
              }}
            >
              <span style={{ fontWeight: 600, color: '#0f172a' }}>菜单</span>
              <button
                type="button"
                aria-label="关闭菜单"
                onClick={() => setMenuOpen(false)}
                style={{
                  width: 36,
                  height: 36,
                  border: '1px solid var(--color-border)',
                  borderRadius: 10,
                  background: '#fff',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#0f172a',
                }}
              >
                <X size={18} />
              </button>
            </div>
            {links.map((link) => {
              const isActive = isNavLinkActive(link, pathname);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMenuOpen(false)}
                  style={{
                    display: 'block',
                    padding: '14px 14px',
                    borderRadius: 12,
                    textDecoration: 'none',
                    fontSize: 16,
                    fontWeight: isActive ? 600 : 500,
                    color: isActive ? 'var(--color-accent, #006bff)' : '#0f172a',
                    background: isActive ? 'rgba(0, 107, 255, 0.06)' : 'transparent',
                  }}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}

      <style>{`
        @media (max-width: 900px) {
          .hero-nav-desktop {
            display: none !important;
          }
          .hero-nav-mobile {
            display: flex !important;
          }
        }
      `}</style>
    </>
  );
}
