import { NavLink } from 'react-router-dom';
import { Avatar, Text } from '@qhxh/ui';
import { BookmarkX, Lock, User } from 'lucide-react';
import type { UserDto } from '@qhxh/types';

const MENU_ITEMS = [
  { to: '/profile/info', label: '基本信息', icon: User },
  { to: '/profile/wrong-questions', label: '错题集', icon: BookmarkX },
  { to: '/profile/security', label: '安全设置', icon: Lock },
] as const;

type ProfileSidebarProps = {
  user: UserDto | null;
};

export function ProfileSidebar({ user }: ProfileSidebarProps) {
  const displayName = user?.nickName || user?.userName || '用户';
  const roleLabel = formatRoles(user?.roles);

  return (
    <aside
      style={{
        width: '100%',
        maxWidth: 260,
        flexShrink: 0,
        padding: 'var(--spacing-6)',
        borderRadius: 12,
        background: 'var(--color-background-surface)',
        border: '1px solid var(--color-gray-200)',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          paddingBottom: 'var(--spacing-6)',
          marginBottom: 'var(--spacing-4)',
          borderBottom: '1px solid var(--color-gray-200)',
          textAlign: 'center',
        }}
      >
        <Avatar name={displayName} src={user?.avatar || undefined} size={72} alt={displayName} />
        <div>
          <Text type="label" weight="semibold" style={{ fontSize: 16 }}>
            {displayName}
          </Text>
          <div style={{ marginTop: 4 }}>
            <Text type="supporting" style={{ fontSize: 13 }}>
              {roleLabel}
            </Text>
          </div>
        </div>
      </div>

      <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 8,
                textDecoration: 'none',
                fontSize: 14,
                fontWeight: isActive ? 600 : 500,
                color: isActive ? 'var(--color-gray-1000)' : 'var(--color-text-secondary)',
                background: isActive ? 'var(--color-gray-100)' : 'transparent',
                borderLeft: isActive ? '3px solid var(--color-blue-700)' : '3px solid transparent',
                transition:
                  'background 160ms var(--ease-standard), color 160ms var(--ease-standard)',
              })}
            >
              <Icon size={16} />
              {item.label}
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}

function formatRoles(roles?: string[]) {
  if (!roles?.length) return '普通用户';
  const map: Record<string, string> = {
    guest: '访客',
    user: '普通用户',
    paid_user: '付费用户',
    teacher: '教师',
    admin: '管理员',
  };
  const labels = roles.map((r) => map[r] || r);
  // Prefer highest-privilege label for display
  if (roles.includes('admin')) return map.admin;
  if (roles.includes('teacher')) return map.teacher;
  if (roles.includes('paid_user')) return map.paid_user;
  return labels[0];
}
