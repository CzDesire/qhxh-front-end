import { useCallback, useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckboxInput, Stack, Text, TextInput } from '@qhxh/ui';
import { authService, useAuth, usePermissionStore } from '@qhxh/auth';

const RETURN_URL_KEY = 'qhxh-login-return';
const PHONE_RE = /^1[3-9]\d{9}$/;
const CODE_RE = /^\d{6}$/;
const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,20}$/;
const PASSWORD_HINT = '8-20位，且同时包含大写字母、小写字母和数字';

function cardStyle(): CSSProperties {
  return {
    width: '100%',
    padding: 32,
    background: 'var(--shell-surface, #ffffff)',
    border: '1px solid var(--shell-hairline-strong, #00000014)',
    borderRadius: 'var(--shell-radius, 4px)',
  };
}

function resolveErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object') {
    const anyErr = err as {
      message?: string;
      response?: { data?: { msg?: string; message?: string } };
    };
    const msg = anyErr.response?.data?.msg || anyErr.response?.data?.message || anyErr.message;
    if (msg) return msg;
  }
  return fallback;
}

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { completeLogin } = useAuth();
  const setUser = usePermissionStore((s) => s.setUser);
  const setPermissions = usePermissionStore((s) => s.setPermissions);
  const setMenus = usePermissionStore((s) => s.setMenus);

  const [phone, setPhone] = useState('');
  const [smsCode, setSmsCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [agreement, setAgreement] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [smsHint, setSmsHint] = useState('');

  const returnUrl = searchParams.get('return_url') || sessionStorage.getItem(RETURN_URL_KEY) || '/';
  const loginTo = searchParams.get('return_url')
    ? `/login?return_url=${encodeURIComponent(searchParams.get('return_url') || '')}`
    : '/login';

  useEffect(() => {
    const ru = searchParams.get('return_url');
    if (ru) sessionStorage.setItem(RETURN_URL_KEY, ru);
  }, [searchParams]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = window.setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [countdown]);

  const onSendSms = useCallback(async () => {
    setError('');
    setSmsHint('');
    if (!PHONE_RE.test(phone.trim())) {
      setError('请输入有效的11位手机号');
      return;
    }
    setSending(true);
    try {
      const result = await authService.sendRegisterSms({ phone: phone.trim() });
      setCountdown(result.intervalSeconds || 60);
      if (result.devCode) {
        setSmsCode(result.devCode);
        setSmsHint(`开发环境验证码：${result.devCode}`);
      } else {
        setSmsHint('验证码已发送，请注意查收');
      }
    } catch (err) {
      setError(resolveErrorMessage(err, '验证码发送失败，请稍后重试'));
    } finally {
      setSending(false);
    }
  }, [phone]);

  const onSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      setError('');
      const mobile = phone.trim();
      if (!PHONE_RE.test(mobile)) {
        setError('请输入有效的11位手机号');
        return;
      }
      if (!CODE_RE.test(smsCode.trim())) {
        setError('请输入6位短信验证码');
        return;
      }
      if (!PASSWORD_RE.test(password)) {
        setError(`密码需为${PASSWORD_HINT}`);
        return;
      }
      if (password !== confirmPassword) {
        setError('两次输入的密码不一致');
        return;
      }
      if (nickname.trim().length > 30) {
        setError('昵称最多30个字');
        return;
      }
      if (!agreement) {
        setError('请先阅读并同意用户协议和隐私政策');
        return;
      }
      setLoading(true);
      try {
        const result = await authService.register({
          phone: mobile,
          smsCode: smsCode.trim(),
          password,
          nickname: nickname.trim() || undefined,
          agreement: true,
        });
        completeLogin(result.accessToken, true);
        const [info] = await Promise.all([authService.getInfo(), authService.getRouters()]);
        setUser(info);
        setPermissions(info.permissions ?? []);
        setMenus([]);
        sessionStorage.removeItem(RETURN_URL_KEY);
        navigate(returnUrl.startsWith('/') ? returnUrl : '/', { replace: true });
      } catch (err) {
        setError(resolveErrorMessage(err, '注册失败，请稍后重试'));
      } finally {
        setLoading(false);
      }
    },
    [
      agreement,
      completeLogin,
      confirmPassword,
      navigate,
      nickname,
      password,
      phone,
      returnUrl,
      setMenus,
      setPermissions,
      setUser,
      smsCode,
    ],
  );

  return (
    <div style={cardStyle()}>
      <div className="shell-kicker">
        <i /> 注册
      </div>
      <h1 className="shell-display" style={{ fontSize: 36, marginTop: 8 }}>
        手机号注册
      </h1>
      <p
        style={{
          marginTop: 12,
          marginBottom: 24,
          fontSize: 14,
          lineHeight: 1.65,
          color: 'var(--shell-muted)',
        }}
      >
        手机号即登录账号。注册成功后会直接登录。
      </p>

      <form onSubmit={onSubmit}>
        <Stack gap={4}>
          <TextInput
            label="手机号"
            placeholder="11 位手机号"
            value={phone}
            onChange={(value: string) => setPhone(value)}
            isRequired
            htmlName="tel"
          />
          <Stack direction="horizontal" gap={2}>
            <TextInput
              label="短信验证码"
              placeholder="6 位验证码"
              value={smsCode}
              onChange={(value: string) => setSmsCode(value)}
              isRequired
              htmlName="one-time-code"
            />
            <button
              type="button"
              className="shell-cta-ghost shell-cta"
              style={{ whiteSpace: 'nowrap' }}
              disabled={sending || countdown > 0}
              onClick={() => void onSendSms()}
            >
              {countdown > 0 ? `${countdown}s` : sending ? '发送中…' : '获取验证码'}
            </button>
          </Stack>
          <TextInput
            label="密码"
            type="password"
            placeholder={PASSWORD_HINT}
            value={password}
            onChange={(value: string) => setPassword(value)}
            isRequired
            htmlName="new-password"
          />
          <TextInput
            label="确认密码"
            type="password"
            placeholder="再次输入密码"
            value={confirmPassword}
            onChange={(value: string) => setConfirmPassword(value)}
            isRequired
            htmlName="confirm-password"
          />
          <TextInput
            label="昵称（可选）"
            placeholder="最多 30 个字"
            value={nickname}
            onChange={(value: string) => setNickname(value)}
            htmlName="nickname"
          />
          <CheckboxInput
            label="我已阅读并同意《用户协议》和《隐私政策》"
            value={agreement}
            onChange={setAgreement}
          />
          {smsHint ? <Text type="supporting">{smsHint}</Text> : null}
          {error ? (
            <Text type="body" style={{ fontSize: 14, color: 'var(--shell-danger, #8b1e1e)' }}>
              {error}
            </Text>
          ) : null}
          <button type="submit" className="shell-cta" style={{ width: '100%' }} disabled={loading}>
            {loading ? '注册中…' : '注册并登录'}
          </button>
        </Stack>
      </form>

      <p
        style={{
          margin: '16px 0 0',
          textAlign: 'center',
          fontSize: 13,
          color: 'var(--shell-muted)',
        }}
      >
        已有账号？
        <Link
          to={loginTo}
          style={{ marginLeft: 4, color: 'var(--shell-link)', textDecoration: 'underline' }}
        >
          去登录
        </Link>
        <span style={{ margin: '0 8px', color: 'var(--shell-muted)' }}>·</span>
        <Link
          to={searchParams.get('return_url') ? `${loginTo}&wechat=1` : '/login?wechat=1'}
          style={{ color: 'var(--shell-link)', textDecoration: 'underline' }}
        >
          微信扫码登录
        </Link>
      </p>
    </div>
  );
}
