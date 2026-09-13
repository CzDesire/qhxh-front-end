import { Link, useSearchParams } from 'react-router-dom';

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const returnUrl = searchParams.get('return_url');
  const loginTo = returnUrl ? `/login?return_url=${encodeURIComponent(returnUrl)}` : '/login';

  return (
    <div
      style={{
        width: '100%',
        padding: 32,
        background: 'var(--shell-surface, #ffffff)',
        border: '1px solid var(--shell-hairline-strong, #00000014)',
        borderRadius: 'var(--shell-radius, 4px)',
      }}
    >
      <div className="shell-kicker">
        <i /> 账号
      </div>
      <h1 className="shell-display" style={{ fontSize: 36, marginTop: 8 }}>
        开通账号
      </h1>
      <p
        style={{
          marginTop: 12,
          marginBottom: 28,
          fontSize: 14,
          lineHeight: 1.65,
          color: 'var(--shell-muted, #656565)',
        }}
      >
        学员账号由学校或课程顾问开通，不支持自助注册。
      </p>
      <Link to={loginTo} className="shell-cta" style={{ width: '100%' }}>
        去登录
      </Link>
    </div>
  );
}
