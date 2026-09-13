import { Link, useNavigate } from 'react-router-dom';
import { Stack } from '@qhxh/ui';
import { useAuth } from '@qhxh/auth';

export default function MembershipPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  return (
    <Stack
      gap={5}
      style={{
        maxWidth: 1120,
        margin: '0 auto',
        width: '100%',
        padding: '40px 24px 64px',
      }}
    >
      <div>
        <div className="shell-kicker">
          <i /> 会员
        </div>
        <h1 className="shell-display" style={{ marginTop: 8 }}>
          开通完整练习
        </h1>
        <p
          style={{
            marginTop: 12,
            maxWidth: '34em',
            fontSize: 15,
            lineHeight: 1.65,
            color: 'var(--shell-muted, #656565)',
          }}
        >
          请联系班主任或课程顾问开通。开通后可练习全部真题，并使用 AI 评分与学习报告。
        </p>
      </div>

      <ul className="shell-invite-list" style={{ maxWidth: 520, margin: 0 }}>
        <li>全部真题</li>
        <li>AI 评分</li>
        <li>错题与报告</li>
      </ul>

      <Stack direction="horizontal" gap={3} wrap="wrap">
        <button type="button" className="shell-cta shell-cta-ghost" onClick={() => navigate(-1)}>
          返回
        </button>
        {!isAuthenticated ? (
          <Link to="/login?return_url=/membership" className="shell-cta">
            登录
          </Link>
        ) : null}
      </Stack>
    </Stack>
  );
}
