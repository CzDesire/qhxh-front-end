import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth, authService, usePermissionStore } from '@qhxh/auth';
import { Button, Card, CheckboxInput, Stack, Text, TextInput } from '@qhxh/ui';

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login, logout } = useAuth();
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
      setUuid(enabled ? data.uuid || '' : '');
      setCaptchaImg(enabled && data.img ? `data:image/png;base64,${data.img}` : '');
      if (!enabled) setCode('');
    } catch {
      setCaptchaEnabled(false);
      setUuid('');
      setCaptchaImg('');
      setCode('');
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
      await login(
        {
          username,
          password,
          code: captchaEnabled ? code : '',
          uuid: captchaEnabled ? uuid : '',
          portal: 'admin',
        },
        rememberMe,
      );
      const [info] = await Promise.all([authService.getInfo(), authService.getRouters()]);
      const roles = (info.roles || []) as string[];
      if (!roles.includes('admin')) {
        setError('当前账号不是管理员，请使用管理员账号登录');
        await logout();
        refreshCaptcha();
        return;
      }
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
    <Card width="100%" maxWidth={400} padding={6}>
      <Text
        type="display-2"
        as="h1"
        style={{ marginBottom: 'var(--spacing-6)', textAlign: 'center' }}
      >
        启汇曦和 · 管理后台
      </Text>
      <form onSubmit={handleSubmit}>
        <Stack gap={4}>
          <TextInput label="用户名" value={username} onChange={setUsername} isRequired />
          <TextInput
            label="密码"
            type="password"
            value={password}
            onChange={setPassword}
            isRequired
          />
          {captchaEnabled ? (
            <Stack direction="horizontal" gap={2} vAlign="center">
              <TextInput
                label="验证码"
                value={code}
                onChange={setCode}
                isRequired
                style={{ flex: 1 }}
              />
              {captchaImg && (
                <Button
                  type="button"
                  label="刷新验证码"
                  onClick={refreshCaptcha}
                  style={{
                    padding: 0,
                    overflow: 'hidden',
                    height: 40,
                    width: 'auto',
                  }}
                >
                  <img src={captchaImg} alt="验证码" style={{ height: '100%', width: 'auto' }} />
                </Button>
              )}
            </Stack>
          ) : null}
          <CheckboxInput label="记住我" value={rememberMe} onChange={setRememberMe} />
          {error && (
            <Text type="supporting" style={{ textAlign: 'start', color: 'var(--color-error)' }}>
              {error}
            </Text>
          )}
          <Button
            type="submit"
            label="登录"
            variant="primary"
            isDisabled={loading}
            isLoading={loading}
          />
        </Stack>
      </form>
    </Card>
  );
}
