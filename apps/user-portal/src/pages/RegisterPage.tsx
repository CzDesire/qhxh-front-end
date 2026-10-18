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
        微信扫码即可开通。第一次登录需要用手机号接收验证码；顾问开通的账号也可以继续用密码登录。
      </p>
      <Link to={loginTo} className="shell-cta" style={{ width: '100%' }}>
        去微信登录
      </Link>
    </div>
  );
}
