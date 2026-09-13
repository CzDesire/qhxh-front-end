import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Avatar } from '@qhxh/ui';
import { LogOut, Settings, User } from 'lucide-react';
import { useAuth } from '@qhxh/auth';
import { useCurrentUser } from '../hooks/useCurrentUser';

type UserNavActionsProps = {
  /** dark：营销深色首屏；light：浅色首屏；paper：产品壳墨色胶囊 */
  variant?: 'dark' | 'light' | 'paper';
};

export function UserNavActions({ variant = 'dark' }: UserNavActionsProps) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { user, isAuthenticated, hydrated } = useCurrentUser();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!hydrated) {
    return <div style={{ width: 36, height: 36 }} aria-hidden />;
  }

  if (!isAuthenticated) {
    if (variant === 'paper') {
      return (
        <Link to="/login" className="shell-cta">
          登录
        </Link>
      );
    }
    return (
      <Link
        to="/login"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: 36,
          paddingInline: 14,
          borderRadius: 9999,
          border:
            variant === 'dark'
              ? '1px solid rgba(255,255,255,0.28)'
              : '1px solid var(--color-border)',
          color: variant === 'dark' ? '#fff' : 'var(--color-text-primary)',
          textDecoration: 'none',
          fontSize: 13,
          fontWeight: 600,
          background:
            variant === 'dark' ? 'rgba(255,255,255,0.08)' : 'var(--color-background-surface)',
          transition:
            'background 160ms var(--ease-standard), border-color 160ms var(--ease-standard)',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background =
            variant === 'dark' ? 'rgba(255,255,255,0.16)' : 'var(--color-gray-100)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background =
            variant === 'dark' ? 'rgba(255,255,255,0.08)' : 'var(--color-background-surface)';
        }}
      >
        登录
      </Link>
    );
  }

  const displayName = user?.nickName || user?.userName || '用户';
  const initialSrc = user?.avatar || undefined;

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <div ref={rootRef} style={{ position: 'relative' }}>
      <button
        type="button"
        aria-label="打开个人菜单"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 36,
          height: 36,
          padding: 0,
          border:
            variant === 'dark'
              ? '2px solid rgba(255,255,255,0.35)'
              : '2px solid var(--color-gray-300)',
          borderRadius: 9999,
          background: 'transparent',
          cursor: 'pointer',
          overflow: 'hidden',
          boxShadow: open ? '0 0 0 2px rgba(0,107,255,0.45)' : 'none',
          transition: 'box-shadow 160ms var(--ease-standard)',
        }}
      >
        <Avatar name={displayName} src={initialSrc} size={32} alt={displayName} />
      </button>

      {open ? (
        <div
          role="menu"
          style={{
            position: 'absolute',
            top: 'calc(100% + 10px)',
            right: 0,
            minWidth: 200,
            padding: 6,
            borderRadius: 12,
            background: '#fff',
            border: '1px solid var(--color-gray-200)',
            boxShadow: 'var(--shadow-high)',
            zIndex: 60,
          }}
        >
          <div
            style={{
              padding: '10px 12px 12px',
              borderBottom: '1px solid var(--color-gray-200)',
              marginBottom: 4,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <Avatar name={displayName} src={initialSrc} size={36} alt={displayName} />
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 600,
                    color: 'var(--color-gray-1000)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {displayName}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: 'var(--color-text-secondary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {user?.email || user?.userName || ''}
                </div>
              </div>
            </div>
          </div>

          <MenuItem
            icon={<Settings size={16} />}
            label="个人设置"
            onClick={() => {
              setOpen(false);
              navigate('/profile');
            }}
          />
          <MenuItem
            icon={<User size={16} />}
            label="基本信息"
            onClick={() => {
              setOpen(false);
              navigate('/profile/info');
            }}
          />
          <div style={{ height: 1, background: 'var(--color-gray-200)', margin: '4px 6px' }} />
          <MenuItem icon={<LogOut size={16} />} label="退出登录" danger onClick={handleLogout} />
        </div>
      ) : null}
    </div>
  );
}

function MenuItem({
  icon,
  label,
  onClick,
  danger,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      style={{
        display: 'flex',
        width: '100%',
        alignItems: 'center',
        gap: 10,
        padding: '10px 12px',
        border: 'none',
        borderRadius: 8,
        background: 'transparent',
        cursor: 'pointer',
        fontSize: 14,
        fontWeight: 500,
        color: danger ? 'var(--color-red-700)' : 'var(--color-gray-1000)',
        textAlign: 'left',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = danger
          ? 'var(--color-red-100)'
          : 'var(--color-gray-100)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = 'transparent';
      }}
    >
      <span style={{ display: 'inline-flex', opacity: 0.85 }}>{icon}</span>
      {label}
    </button>
  );
}
