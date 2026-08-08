import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth, authService, usePermissionStore } from '@qhxh/auth';
import { Button, Card, Heading, Stack, Text, TextInput } from '@qhxh/ui';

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

  return (
    <Card padding={6} maxWidth={384} style={{ width: '100%', boxShadow: 'var(--shadow-high)' }}>
      <Heading level={1} justify="center">
        启汇曦和
      </Heading>
      <Text
        type="supporting"
        color="secondary"
        style={{ display: 'block', textAlign: 'center', marginTop: 8 }}
      >
        演示账号：demo / demo（也可 admin / admin123）
      </Text>

      <form onSubmit={handleSubmit}>
        <Stack gap={4} style={{ marginTop: 'var(--spacing-6)' }}>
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
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-inner)',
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
              gap: 'var(--spacing-2)',
              color: 'var(--color-text-secondary)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              style={{ width: 16, height: 16, accentColor: 'var(--color-text-primary)' }}
            />
            记住我
          </label>
          {error ? (
            <Text
              type="body"
              style={{
                fontSize: 14,
                color: 'var(--geist-red-700, #b91c1c)',
                background: 'var(--geist-red-100, #fee2e2)',
                padding: '8px 12px',
                borderRadius: 8,
              }}
            >
              {error}
            </Text>
          ) : null}
          <Button
            type="submit"
            label={loading ? '登录中...' : '登录'}
            isDisabled={loading}
            style={{ width: '100%' }}
          />
        </Stack>
      </form>
    </Card>
  );
}
