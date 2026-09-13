import { Outlet } from 'react-router-dom';
import { Thinking } from '@qhxh/ui';
import { ProfileSidebar } from '../../features/profile/components/ProfileSidebar';
import { useCurrentUser } from '../../features/profile/hooks/useCurrentUser';

export default function ProfilePage() {
  const { user, isLoading } = useCurrentUser();

  if (isLoading) {
    return <Thinking variant="page" label="加载中…" />;
  }

  return (
    <div className="shell-page">
      <style>{`
        .profile-lede {
          margin: 10px 0 28px;
          max-width: 34em;
          font-size: 15px;
          line-height: 1.65;
          color: var(--shell-muted);
        }
        .profile-layout {
          display: flex;
          gap: 24px;
          align-items: flex-start;
        }
        .profile-main {
          flex: 1;
          min-width: 0;
          padding: 24px;
          border-radius: var(--shell-radius);
          background: var(--shell-surface);
          border: 1px solid var(--shell-hairline-strong);
        }
        @media (max-width: 768px) {
          .profile-layout {
            flex-direction: column;
          }
          .profile-layout > aside {
            max-width: 100% !important;
          }
        }
      `}</style>
      <div className="shell-kicker">
        <i /> 账号
      </div>
      <h1 className="shell-display">个人设置</h1>
      <p className="profile-lede">管理账号信息与登录安全。</p>

      <div className="profile-layout">
        <ProfileSidebar user={user} />
        <section className="profile-main">
          <Outlet />
        </section>
      </div>
    </div>
  );
}
