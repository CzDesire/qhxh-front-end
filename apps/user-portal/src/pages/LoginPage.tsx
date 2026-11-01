import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import {
  useAuth,
  authService,
  usePermissionStore,
  type WechatAuthConfig,
  type WechatLoginResult,
} from '@qhxh/auth';
import { Stack, Text, TextInput } from '@qhxh/ui';

type Step = 'wechat' | 'phone' | 'password';

const MOCK_OPENID_KEY = 'qhxh-wechat-mock-openid';
const BIND_SESSION_KEY = 'qhxh-wechat-bind';
const RETURN_URL_KEY = 'qhxh-login-return';

declare global {
  interface Window {
    WxLogin?: new (opts: {
      self_redirect: boolean;
      id: string;
      appid: string;
      scope: string;
      redirect_uri: string;
      state: string;
      style?: string;
      href?: string;
    }) => void;
  }
}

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

function mockOpenId(): string {
  let id = sessionStorage.getItem(MOCK_OPENID_KEY);
  if (!id) {
    id = `mock_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem(MOCK_OPENID_KEY, id);
  }
  return id;
}

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login, completeLogin } = useAuth();
  const setUser = usePermissionStore((s) => s.setUser);
  const setPermissions = usePermissionStore((s) => s.setPermissions);
  const setMenus = usePermissionStore((s) => s.setMenus);

  const [step, setStep] = useState<Step>('wechat');
  const [config, setConfig] = useState<WechatAuthConfig | null>(null);
  const [configError, setConfigError] = useState('');
  const [bindTicket, setBindTicket] = useState('');
  const [nickname, setNickname] = useState('');
  const [phone, setPhone] = useState('');
  const [smsCode, setSmsCode] = useState('');
  const [smsHint, setSmsHint] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [username, setUsername] = useState(searchParams.get('username') || '');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [uuid, setUuid] = useState('');
  const [captchaImg, setCaptchaImg] = useState('');
  const [captchaEnabled, setCaptchaEnabled] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const qrHostRef = useRef<HTMLDivElement | null>(null);

  const returnUrl = searchParams.get('return_url') || sessionStorage.getItem(RETURN_URL_KEY) || '/';

  const finishLogin = useCallback(
    async (accessToken: string, remember = true) => {
      completeLogin(accessToken, remember);
      const [info] = await Promise.all([authService.getInfo(), authService.getRouters()]);
      setUser(info);
      setPermissions(info.permissions ?? []);
      setMenus([]);
      sessionStorage.removeItem(BIND_SESSION_KEY);
      sessionStorage.removeItem(RETURN_URL_KEY);
      navigate(returnUrl.startsWith('/') ? returnUrl : '/', { replace: true });
    },
    [completeLogin, navigate, returnUrl, setMenus, setPermissions, setUser],
  );

  const handleWechatResult = useCallback(
    async (result: WechatLoginResult) => {
      if (result.status === 'LOGGED_IN' && result.accessToken) {
        await finishLogin(result.accessToken, true);
        return;
      }
      if (result.status === 'NEED_PHONE' && result.bindTicket) {
        const payload = {
          bindTicket: result.bindTicket,
          nickname: result.nickname || '',
        };
        sessionStorage.setItem(BIND_SESSION_KEY, JSON.stringify(payload));
        setBindTicket(result.bindTicket);
        setNickname(result.nickname || '');
        setStep('phone');
        setError('');
        return;
      }
      setError('微信登录未完成，请重试');
    },
    [finishLogin],
  );

  useEffect(() => {
    const ru = searchParams.get('return_url');
    if (ru) sessionStorage.setItem(RETURN_URL_KEY, ru);

    const pending = sessionStorage.getItem(BIND_SESSION_KEY);
    if (pending) {
      try {
        const parsed = JSON.parse(pending) as { bindTicket?: string; nickname?: string };
        if (parsed.bindTicket) {
          setBindTicket(parsed.bindTicket);
          setNickname(parsed.nickname || '');
          setStep('phone');
        }
      } catch {
        sessionStorage.removeItem(BIND_SESSION_KEY);
      }
    }
  }, [searchParams]);

  useEffect(() => {
    if (step !== 'wechat') return;
    let cancelled = false;
    void (async () => {
      try {
        const data = await authService.getWechatConfig();
        if (!cancelled) {
          setConfig(data);
          setConfigError('');
        }
      } catch (err) {
        if (!cancelled) {
          setConfigError(resolveErrorMessage(err, '无法加载微信登录，请使用账号密码'));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [step]);

  useEffect(() => {
    if (step !== 'wechat' || !config || config.mock || !config.appId) return;
    const host = qrHostRef.current;
    if (!host) return;
    host.innerHTML = '';
    const box = document.createElement('div');
    box.id = 'wechat-qr-container';
    box.style.width = '300px';
    box.style.margin = '0 auto';
    host.appendChild(box);

    const redirectUri = encodeURIComponent(config.redirectUri);
    const boot = () => {
      if (!window.WxLogin) return;
      new window.WxLogin({
        self_redirect: false,
        id: 'wechat-qr-container',
        appid: config.appId,
        scope: 'snsapi_login',
        redirect_uri: redirectUri,
        state: config.state,
        style: 'black',
      });
    };

    if (window.WxLogin) {
      boot();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://res.wx.qq.com/connect/zh_CN/htmledition/js/wxLogin.js';
    script.async = true;
    script.onload = boot;
    script.onerror = () => setConfigError('微信二维码加载失败，请检查网络或使用账号密码登录');
    document.body.appendChild(script);
    return () => {
      script.remove();
    };
  }, [step, config]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = window.setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [countdown]);

  const refreshCaptcha = async () => {
    try {
      const data = await authService.getCaptcha();
      const enabled = data.captchaEnabled === true && Boolean(data.img);
      setCaptchaEnabled(enabled);
      setUuid(data.uuid || '');
      setCaptchaImg(enabled && data.img ? `data:image/png;base64,${data.img}` : '');
      if (!enabled) setCode('');
    } catch {
      setCaptchaEnabled(false);
      setCaptchaImg('');
      setUuid('');
    }
  };

  useEffect(() => {
    if (step === 'password') void refreshCaptcha();
  }, [step]);

  const onMockScan = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await authService.wechatDevScan({
        openId: mockOpenId(),
        nickname: '微信用户',
      });
      await handleWechatResult(result);
    } catch (err) {
      setError(resolveErrorMessage(err, '模拟扫码失败'));
    } finally {
      setLoading(false);
    }
  };

  const onSendSms = async () => {
    if (!/^1[3-9]\d{9}$/.test(phone.trim())) {
      setError('请输入有效的11位手机号');
      return;
    }
    setLoading(true);
    setError('');
    setSmsHint('');
    try {
      const result = await authService.sendBindSms({ bindTicket, phone: phone.trim() });
      setCountdown(result.intervalSeconds || 60);
      if (result.devCode) {
        setSmsCode(result.devCode);
        setSmsHint(`开发环境验证码 ${result.devCode}，已自动填入`);
      } else {
        setSmsHint('验证码已发送');
      }
    } catch (err) {
      setError(resolveErrorMessage(err, '验证码发送失败'));
    } finally {
      setLoading(false);
    }
  };

  const onBindPhone = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^1[3-9]\d{9}$/.test(phone.trim())) {
      setError('请输入有效的11位手机号');
      return;
    }
    if (!/^\d{6}$/.test(smsCode.trim())) {
      setError('请输入6位短信验证码');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await authService.bindWechatPhone({
        bindTicket,
        phone: phone.trim(),
        smsCode: smsCode.trim(),
      });
      await handleWechatResult(result);
    } catch (err) {
      setError(resolveErrorMessage(err, '绑定失败，请重试'));
    } finally {
      setLoading(false);
    }
  };

  const onPasswordLogin = async (e: FormEvent) => {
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
          portal: 'user',
        },
        rememberMe,
      );
      const [info] = await Promise.all([authService.getInfo(), authService.getRouters()]);
      setUser(info);
      setPermissions(info.permissions ?? []);
      setMenus([]);
      sessionStorage.removeItem(RETURN_URL_KEY);
      navigate(returnUrl.startsWith('/') ? returnUrl : '/', { replace: true });
    } catch (err) {
      setError(resolveErrorMessage(err, '登录失败，请检查账号密码'));
      void refreshCaptcha();
    } finally {
      setLoading(false);
    }
  };

  if (step === 'phone') {
    return (
      <div style={cardStyle()}>
        <div className="shell-kicker">
          <i /> 首次登录
        </div>
        <h1 className="shell-display" style={{ fontSize: 32, marginTop: 8 }}>
          绑定手机号
        </h1>
        <p
          style={{
            marginTop: 8,
            fontSize: 14,
            lineHeight: 1.65,
            color: 'var(--shell-muted, #656565)',
          }}
        >
          {nickname ? `${nickname}，` : ''}第一次使用微信登录需要验证手机号，方便课程顾问联系你。
        </p>
        <form onSubmit={onBindPhone}>
          <Stack gap={4} style={{ marginTop: 24 }}>
            <TextInput
              label="手机号"
              isLabelHidden
              placeholder="11 位手机号"
              value={phone}
              onChange={(value: string) => setPhone(value)}
              isRequired
              htmlName="tel"
            />
            <Stack direction="horizontal" gap={2}>
              <TextInput
                label="短信验证码"
                isLabelHidden
                placeholder="6 位验证码"
                value={smsCode}
                onChange={(value: string) => setSmsCode(value)}
                isRequired
                style={{ flex: 1 }}
              />
              <button
                type="button"
                className="shell-cta-ghost shell-cta"
                disabled={loading || countdown > 0}
                onClick={() => void onSendSms()}
                style={{ width: 120, flexShrink: 0 }}
              >
                {countdown > 0 ? `${countdown}s` : '获取验证码'}
              </button>
            </Stack>
            {smsHint ? (
              <Text type="body" style={{ fontSize: 13, color: 'var(--shell-muted, #656565)' }}>
                {smsHint}
              </Text>
            ) : null}
            {error ? (
              <Text type="body" style={{ fontSize: 14, color: 'var(--shell-danger, #8b1e1e)' }}>
                {error}
              </Text>
            ) : null}
            <button
              type="submit"
              className="shell-cta"
              disabled={loading}
              style={{ width: '100%' }}
            >
              {loading ? '验证中...' : '完成并登录'}
            </button>
            <button
              type="button"
              className="shell-cta-ghost shell-cta"
              style={{ width: '100%' }}
              onClick={() => {
                sessionStorage.removeItem(BIND_SESSION_KEY);
                setStep('wechat');
                setError('');
              }}
            >
              返回重新扫码
            </button>
          </Stack>
        </form>
      </div>
    );
  }

  if (step === 'password') {
    return (
      <div style={cardStyle()}>
        <div className="shell-kicker">
          <i /> 账号
        </div>
        <h1 className="shell-display" style={{ fontSize: 36, marginTop: 8 }}>
          密码登录
        </h1>
        <p
          style={{
            marginTop: 8,
            fontSize: 14,
            lineHeight: 1.65,
            color: 'var(--shell-muted, #656565)',
          }}
        >
          顾问开通的学员账号仍可用用户名密码进入。
        </p>
        <form onSubmit={onPasswordLogin}>
          <Stack gap={4} style={{ marginTop: 24 }}>
            <TextInput
              label="手机号 / 用户名"
              isLabelHidden
              placeholder="手机号或用户名"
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
              <Text type="body" style={{ fontSize: 14, color: 'var(--shell-danger, #8b1e1e)' }}>
                {error}
              </Text>
            ) : null}
            <button
              type="submit"
              className="shell-cta"
              disabled={loading}
              style={{ width: '100%' }}
            >
              {loading ? '登录中...' : '登录'}
            </button>
            <button
              type="button"
              className="shell-cta-ghost shell-cta"
              style={{ width: '100%' }}
              onClick={() => {
                setStep('wechat');
                setError('');
              }}
            >
              返回微信登录
            </button>
          </Stack>
        </form>
      </div>
    );
  }

  return (
    <div style={cardStyle()}>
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
        微信扫码进入练习。第一次使用需要用手机号接验证码。
      </p>

      <div style={{ marginTop: 24, minHeight: 220 }}>
        {config?.mock ? (
          <Stack gap={3} vAlign="center">
            <div
              aria-hidden
              style={{
                width: 72,
                height: 72,
                borderRadius: 16,
                background: '#07c160',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <WechatGlyph />
            </div>
            <p
              style={{
                margin: 0,
                fontSize: 13,
                color: 'var(--shell-muted, #656565)',
                textAlign: 'center',
              }}
            >
              本机未接微信开放平台，使用模拟扫码联调。
            </p>
            <button
              type="button"
              className="shell-cta"
              disabled={loading}
              onClick={() => void onMockScan()}
              style={{ width: '100%' }}
            >
              {loading ? '处理中...' : '模拟微信扫码'}
            </button>
          </Stack>
        ) : (
          <div ref={qrHostRef} style={{ minHeight: 200 }} />
        )}
      </div>

      {configError || error ? (
        <Text
          type="body"
          style={{ marginTop: 12, fontSize: 14, color: 'var(--shell-danger, #8b1e1e)' }}
        >
          {error || configError}
        </Text>
      ) : null}

      <button
        type="button"
        className="shell-cta-ghost shell-cta"
        style={{ width: '100%', marginTop: 20 }}
        onClick={() => {
          setStep('password');
          setError('');
        }}
      >
        账号密码登录
      </button>
      <p
        style={{
          margin: '16px 0 0',
          textAlign: 'center',
          fontSize: 13,
          color: 'var(--shell-muted, #656565)',
        }}
      >
        没有账号？可用手机号验证码注册。
        <Link
          to={
            searchParams.get('return_url')
              ? `/register?return_url=${encodeURIComponent(searchParams.get('return_url') || '')}`
              : '/register'
          }
          style={{
            marginLeft: 4,
            color: 'var(--shell-link, #141414)',
            textDecoration: 'underline',
          }}
        >
          手机号注册
        </Link>
      </p>
    </div>
  );
}

function WechatGlyph() {
  return (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        fill="#fff"
        d="M9.6 4.2c-4.2 0-7.6 2.9-7.6 6.5 0 2.1 1.1 4 2.9 5.2L4.4 18l2.6-1.4c.8.2 1.7.4 2.6.4.3 0 .6 0 .9-.1-.2-.6-.3-1.2-.3-1.8 0-3.4 3.3-6.2 7.4-6.2.2 0 .5 0 .7 0C17.7 6.3 14 4.2 9.6 4.2Zm-2.3 3.4a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8Zm4.7 0a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8Z"
      />
      <path
        fill="#fff"
        d="M19.9 11.2c-3.6 0-6.5 2.4-6.5 5.4 0 3 2.9 5.4 6.5 5.4.7 0 1.4-.1 2.1-.3l2.2 1.2-.6-2.1c1.4-1 2.3-2.5 2.3-4.2 0-3-2.9-5.4-6.5-5.4Zm-2.4 4.5a.75.75 0 1 1 0 1.5.75.75 0 0 1 0-1.5Zm4.7 0a.75.75 0 1 1 0 1.5.75.75 0 0 1 0-1.5Z"
      />
    </svg>
  );
}
