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
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refreshCaptcha = async () => {
    try {
      const data = await authService.getCaptcha();
      setUuid(data.uuid);
      setCaptchaImg(`data:image/png;base64,${data.img}`);
    } catch {
      setError('验证码加载失败');
    }
  };

  useEffect(() => {
    refreshCaptcha();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login({ username, password, code, uuid }, rememberMe);
      const [info] = await Promise.all([authService.getInfo(), authService.getRouters()]);
      setUser(info);
      setPermissions(info.permissions);
      setMenus([]); // 后续接入菜单转换器与动态路由
      const returnUrl = searchParams.get('return_url') || '/';
      navigate(returnUrl, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败');
      refreshCaptcha();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card padding={6} maxWidth={384} style={{ width: '100%', boxShadow: 'var(--shadow-high)' }}>
      <Heading level={1} justify="center">
        启汇曦和
      </Heading>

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
            {captchaImg && (
              <button
                type="button"
                onClick={refreshCaptcha}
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
            )}
          </Stack>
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
          {error && (
            <Text type="body" color="accent" style={{ fontSize: 14 }}>
              {error}
            </Text>
          )}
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
