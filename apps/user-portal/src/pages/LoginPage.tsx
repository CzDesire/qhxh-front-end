import { useEffect, useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth, authService, usePermissionStore } from '@qhxh/auth';
import { Stack, Text, TextInput } from '@qhxh/ui';

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const setUser = usePermissionStore((s) => s.setUser);
  const setPermissions = usePermissionStore((s) => s.setPermissions);
  const setMenus = usePermissionStore((s) => s.setMenus);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [uuid, setUuid] = useState('');
  const [captchaImg, setCaptchaImg] = useState('');
  const [captchaEnabled, setCaptchaEnabled] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refreshCaptcha = async () => {
    try {
      const data = await authService.getCaptcha();
      const enabled = data.captchaEnabled === true && Boolean(data.img);
      setCaptchaEnabled(enabled);
      setUuid(data.uuid || '');
      setCaptchaImg(enabled && data.img ? `data:image/png;base64,${data.img}` : '');
      if (!enabled) {
        setCode('');
      }
    } catch {
      // 验证码接口失败时不阻断登录（后端可能关闭 captcha）
      setCaptchaEnabled(false);
      setCaptchaImg('');
      setUuid('');
    }
  };

  useEffect(() => {
    void refreshCaptcha();
  }, []);

  const resolveErrorMessage = (err: unknown): string => {
    if (err && typeof err === 'object') {
      const anyErr = err as {
        message?: string;
        response?: { data?: { msg?: string; message?: string } };
      };
      const msg = anyErr.response?.data?.msg || anyErr.response?.data?.message || anyErr.message;
      if (msg) return msg;
    }
    return '登录失败，请检查账号密码';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(
        {
          username: username.trim(),
          password,
          code: captchaEnabled ? code : '',
          uuid: captchaEnabled ? uuid : '',
        },
        rememberMe,
      );
      const [info] = await Promise.all([authService.getInfo(), authService.getRouters()]);
      setUser(info);
      setPermissions(info.permissions ?? []);
      setMenus([]);
      const returnUrl = searchParams.get('return_url') || '/';
      navigate(returnUrl, { replace: true });
    } catch (err) {
      setError(resolveErrorMessage(err));
      void refreshCaptcha();
    } finally {
      setLoading(false);
    }
  };

  const registerHref = (() => {
    const returnUrl = searchParams.get('return_url');
    return returnUrl ? `/register?return_url=${encodeURIComponent(returnUrl)}` : '/register';
  })();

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
        登录
      </h1>
      <p
        style={{
          marginTop: 8,
          fontSize: 14,
          lineHeight: 1.65,
          color: 'var(--shell-muted, #656565)',
        }}
      >
        使用学校或课程顾问开通的学员账号进入练习。
      </p>

      <form onSubmit={handleSubmit}>
        <Stack gap={4} style={{ marginTop: 24 }}>
          <TextInput
            label="用户名"
            isLabelHidden
            placeholder="用户名"
            value={username}
            onChange={(value: string) => setUsername(value)}
            isRequired
            htmlName="username"
          />
          <TextInput
            label="密码"
            isLabelHidden
            type="password"
            placeholder="密码"
            value={password}
            onChange={(value: string) => setPassword(value)}
            isRequired
            htmlName="current-password"
          />
          {captchaEnabled ? (
            <Stack direction="horizontal" gap={2}>
              <TextInput
                label="验证码"
                isLabelHidden
                placeholder="验证码"
                value={code}
                onChange={(value: string) => setCode(value)}
                isRequired
                style={{ flex: 1 }}
              />
              {captchaImg ? (
                <button
                  type="button"
                  onClick={() => void refreshCaptcha()}
                  style={{
                    height: 40,
                    padding: 0,
                    overflow: 'hidden',
                    border: '1px solid var(--shell-hairline-strong, #00000014)',
                    borderRadius: 'var(--shell-radius, 4px)',
                    background: 'transparent',
                    cursor: 'pointer',
                  }}
                  aria-label="刷新验证码"
                >
                  <img src={captchaImg} alt="验证码" style={{ height: '100%', width: 'auto' }} />
                </button>
              ) : null}
            </Stack>
          ) : null}
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              color: 'var(--shell-muted, #656565)',
              cursor: 'pointer',
              fontSize: 14,
            }}
          >
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              style={{ width: 16, height: 16, accentColor: 'var(--shell-ink, #141414)' }}
            />
            记住我
          </label>
          {error ? (
            <Text
              type="body"
              style={{
                fontSize: 14,
                color: 'var(--shell-danger, #8b1e1e)',
              }}
            >
              {error}
            </Text>
          ) : null}
          <button type="submit" className="shell-cta" disabled={loading} style={{ width: '100%' }}>
            {loading ? '登录中...' : '登录'}
          </button>
          <p
            style={{
              margin: 0,
              textAlign: 'center',
              fontSize: 13,
              color: 'var(--shell-muted, #656565)',
            }}
          >
            没有账号？
            <Link
              to={registerHref}
              style={{
                marginLeft: 4,
                color: 'var(--shell-link, #141414)',
                textDecoration: 'underline',
              }}
            >
              了解如何开通
            </Link>
          </p>
        </Stack>
      </form>
    </div>
  );
}
