import { Outlet } from 'react-router-dom';
import { Heading, Stack, Text, Thinking } from '@qhxh/ui';
import { ProfileSidebar } from '../../features/profile/components/ProfileSidebar';
import { useCurrentUser } from '../../features/profile/hooks/useCurrentUser';

export default function ProfilePage() {
  const { user, isLoading } = useCurrentUser();

  if (isLoading) {
    return <Thinking variant="page" label="加载中…" />;
  }

  return (
    <div
      style={{
        maxWidth: 1100,
        margin: '0 auto',
        padding: 'clamp(var(--spacing-6), 3vw, var(--spacing-10))',
      }}
    >
      <Stack gap={2} style={{ marginBottom: 'var(--spacing-6)' }}>
        <Heading level={1}>个人设置</Heading>
        <Text type="supporting">管理账号信息、安全与登录偏好</Text>
      </Stack>

      <div
        className="profile-layout"
        style={{
          display: 'flex',
          gap: 'var(--spacing-6)',
          alignItems: 'flex-start',
        }}
      >
        <style>{`
          @media (max-width: 768px) {
            .profile-layout {
              flex-direction: column !important;
            }
            .profile-layout > aside {
              max-width: 100% !important;
            }
          }
        `}</style>
        <ProfileSidebar user={user} />
        <section
          style={{
            flex: 1,
            minWidth: 0,
            padding: 'var(--spacing-6)',
            borderRadius: 12,
            background: 'var(--color-background-surface)',
            border: '1px solid var(--color-gray-200)',
          }}
        >
          <Outlet />
        </section>
      </div>
    </div>
  );
}
