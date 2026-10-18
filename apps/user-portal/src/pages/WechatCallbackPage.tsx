import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authService, useAuth, usePermissionStore } from '@qhxh/auth';

const BIND_SESSION_KEY = 'qhxh-wechat-bind';
const RETURN_URL_KEY = 'qhxh-login-return';

export default function WechatCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { completeLogin } = useAuth();
  const setUser = usePermissionStore((s) => s.setUser);
  const setPermissions = usePermissionStore((s) => s.setPermissions);
  const setMenus = usePermissionStore((s) => s.setMenus);
  const [error, setError] = useState('');

  useEffect(() => {
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    if (!code) {
      setError('微信授权已取消或参数缺失');
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const result = await authService.wechatCallback({ code, state: state || '' });
        if (cancelled) return;
        if (result.status === 'NEED_PHONE' && result.bindTicket) {
          sessionStorage.setItem(
            BIND_SESSION_KEY,
            JSON.stringify({ bindTicket: result.bindTicket, nickname: result.nickname || '' }),
          );
          navigate('/login', { replace: true });
          return;
        }
        if (result.status === 'LOGGED_IN' && result.accessToken) {
          completeLogin(result.accessToken, true);
          const [info] = await Promise.all([authService.getInfo(), authService.getRouters()]);
          if (cancelled) return;
          setUser(info);
          setPermissions(info.permissions ?? []);
          setMenus([]);
          const returnUrl = sessionStorage.getItem(RETURN_URL_KEY) || '/';
          sessionStorage.removeItem(RETURN_URL_KEY);
          navigate(returnUrl.startsWith('/') ? returnUrl : '/', { replace: true });
          return;
        }
        setError('微信登录未完成，请返回重试');
      } catch (err) {
        if (cancelled) return;
        const msg =
          err && typeof err === 'object' && 'message' in err
            ? String((err as { message?: string }).message)
            : '微信登录失败';
        setError(msg || '微信登录失败');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [completeLogin, navigate, searchParams, setMenus, setPermissions, setUser]);

  return (
    <div
      style={{
        width: '100%',
        padding: 32,
        background: 'var(--shell-surface, #ffffff)',
        border: '1px solid var(--shell-hairline-strong, #00000014)',
        borderRadius: 'var(--shell-radius, 4px)',
        textAlign: 'center',
      }}
    >
      <div className="shell-kicker">
        <i /> 微信
      </div>
      <h1 className="shell-display" style={{ fontSize: 28, marginTop: 8 }}>
        {error ? '登录未完成' : '正在登录…'}
      </h1>
      <p
        style={{
          marginTop: 12,
          fontSize: 14,
          lineHeight: 1.65,
          color: error ? 'var(--shell-danger, #8b1e1e)' : 'var(--shell-muted, #656565)',
        }}
      >
        {error || '已完成扫码，正在确认账号。'}
      </p>
      {error ? (
        <Link to="/login" className="shell-cta" style={{ marginTop: 24, display: 'inline-flex' }}>
          返回登录
        </Link>
      ) : null}
    </div>
  );
}
