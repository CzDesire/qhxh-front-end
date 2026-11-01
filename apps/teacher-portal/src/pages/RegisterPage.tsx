import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button, Card, CheckboxInput, Stack, Text, TextArea, TextInput } from '@qhxh/ui';
import { authService, type TeacherApplyStatus } from '@qhxh/auth';

const TOKEN_KEY = 'qhxh-teacher-apply-token';
const PHONE_RE = /^1[3-9]\d{9}$/;
const CODE_RE = /^\d{6}$/;
const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,20}$/;
const PASSWORD_HINT = '8-20位，且同时包含大写字母、小写字母和数字';

function splitSubjects(value: string): string[] {
  return value
    .split(/[,，]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const returnUrl = searchParams.get('return_url') || '';
  const loginTo = returnUrl ? `/login?return_url=${encodeURIComponent(returnUrl)}` : '/login';

  const [mode, setMode] = useState<'form' | 'status'>('form');
  const [token, setToken] = useState('');
  const [status, setStatus] = useState<TeacherApplyStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);

  const [realName, setRealName] = useState('');
  const [phone, setPhone] = useState('');
  const [smsCode, setSmsCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [subjectsText, setSubjectsText] = useState('');
  const [intro, setIntro] = useState('');
  const [agreement, setAgreement] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [smsHint, setSmsHint] = useState('');

  const isReapply = status?.status === 'rejected' && mode === 'form';

  const loadStatus = useCallback(async (value: string) => {
    setLoadingStatus(true);
    setError('');
    try {
      const data = await authService.getTeacherApplicationStatus(value);
      setToken(value);
      setStatus(data);
      setMode('status');
    } catch (err) {
      if (typeof window !== 'undefined') localStorage.removeItem(TOKEN_KEY);
      setToken('');
      setStatus(null);
      setMode('form');
      setError(err instanceof Error ? err.message : '申请状态加载失败');
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    const fromQuery = searchParams.get('token');
    const stored = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
    const value = fromQuery || stored;
    if (value) {
      void loadStatus(value);
    }
  }, [loadStatus, searchParams]);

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
      const result = await authService.sendTeacherApplySms({ phone: phone.trim() });
      setCountdown(result.intervalSeconds || 60);
      if (result.devCode) {
        setSmsCode(result.devCode);
        setSmsHint(`开发环境验证码：${result.devCode}`);
      } else {
        setSmsHint('验证码已发送，请注意查收');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '验证码发送失败，请稍后重试');
    } finally {
      setSending(false);
    }
  }, [phone]);

  const onSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      setError('');
      const mobile = phone.trim();
      const name = realName.trim();
      if (name.length < 2 || name.length > 64) {
        setError('姓名需为2-64个字符');
        return;
      }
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
      const subjects = splitSubjects(subjectsText);
      if (subjects.length === 0) {
        setError('请至少填写一个科目');
        return;
      }
      if (subjects.length > 5 || subjects.some((s) => s.length > 32)) {
        setError('科目最多5个，每个最多32个字符');
        return;
      }
      const introText = intro.trim();
      if (introText && (introText.length < 10 || introText.length > 2000)) {
        setError('简介需为10-2000个字符');
        return;
      }
      if (!agreement) {
        setError('请先阅读并同意用户协议和隐私政策');
        return;
      }
      setLoading(true);
      try {
        const result = await authService.submitTeacherApplication({
          phone: mobile,
          smsCode: smsCode.trim(),
          password,
          realName: name,
          subjects,
          intro: introText || undefined,
          agreement: true,
        });
        if (typeof window !== 'undefined') {
          localStorage.setItem(TOKEN_KEY, result.applicationToken);
        }
        setToken(result.applicationToken);
        await loadStatus(result.applicationToken);
      } catch (err) {
        setError(err instanceof Error ? err.message : '提交失败，请稍后重试');
      } finally {
        setLoading(false);
      }
    },
    [
      agreement,
      confirmPassword,
      intro,
      loadStatus,
      password,
      phone,
      realName,
      smsCode,
      subjectsText,
    ],
  );

  if (mode === 'status' && status) {
    const approved = status.status === 'approved';
    const rejected = status.status === 'rejected';
    return (
      <Card width="100%" maxWidth={520} padding={6}>
        <Text type="display-2" as="h1" style={{ marginBottom: 'var(--spacing-3)' }}>
          教师注册
        </Text>
        <Text type="supporting" style={{ display: 'block', marginBottom: 'var(--spacing-5)' }}>
          {approved
            ? '审核已通过，教师账号已创建。'
            : rejected
              ? '申请未通过。'
              : '申请已提交，等待管理员审核。'}
        </Text>
        <Stack gap={4}>
          <Text type="body">姓名：{status.realName}</Text>
          <Text type="body">手机号：{status.phoneMasked}</Text>
          <Text type="body">科目：{status.subjects?.join('、') || '-'}</Text>
          <Text type="body">状态：{approved ? '已通过' : rejected ? '已拒绝' : '待审核'}</Text>
          {status.existingUserAccount ? (
            <Text type="supporting">
              该手机号已有用户端账号；本次通过后会创建独立的教师账号，原用户账号保留。
            </Text>
          ) : null}
          {rejected && status.rejectReason ? (
            <Text type="supporting" style={{ color: 'var(--color-error)' }}>
              拒绝原因：{status.rejectReason}
            </Text>
          ) : null}
          {approved && status.loginUsername ? (
            <Text type="body">
              教师端账号：<strong>{status.loginUsername}</strong>
              <br />
              密码为您提交申请时设置的密码。
            </Text>
          ) : null}
          {error ? (
            <Text type="supporting" style={{ color: 'var(--color-error)' }}>
              {error}
            </Text>
          ) : null}
          <Stack direction="horizontal" gap={2} justify="end">
            {rejected ? (
              <Button
                type="button"
                label="修改并重新提交"
                variant="primary"
                onClick={() => {
                  setRealName(status.realName);
                  setPhone(status.phone);
                  setSubjectsText(status.subjects?.join(', ') || '');
                  setIntro(status.intro || '');
                  setPassword('');
                  setConfirmPassword('');
                  setSmsCode('');
                  setAgreement(true);
                  setError('');
                  setMode('form');
                }}
              />
            ) : null}
            {!approved && !rejected ? (
              <Button
                type="button"
                label={loadingStatus ? '刷新中…' : '刷新审核状态'}
                variant="secondary"
                isLoading={loadingStatus}
                onClick={() => void loadStatus(token)}
              />
            ) : null}
            {approved && status.loginUsername ? (
              <Link
                to={`${loginTo}${loginTo.includes('?') ? '&' : '?'}username=${encodeURIComponent(status.loginUsername)}`}
              >
                <Button type="button" label="去登录" variant="primary" />
              </Link>
            ) : (
              <Link to={loginTo}>
                <Button type="button" label="返回登录" variant="secondary" />
              </Link>
            )}
          </Stack>
        </Stack>
      </Card>
    );
  }

  return (
    <Card width="100%" maxWidth={560} padding={6}>
      <Text type="display-2" as="h1" style={{ marginBottom: 'var(--spacing-3)' }}>
        教师注册申请
      </Text>
      <Text type="supporting" style={{ display: 'block', marginBottom: 'var(--spacing-5)' }}>
        提交后需管理员审核；审核通过后才会创建教师账号。若该手机号已有用户端账号，通过后会创建独立的教师账号。
      </Text>
      <form onSubmit={onSubmit}>
        <Stack gap={4}>
          <TextInput
            label="姓名"
            value={realName}
            onChange={setRealName}
            isRequired
            placeholder="真实姓名"
          />
          <TextInput
            label="手机号"
            value={phone}
            onChange={setPhone}
            isRequired
            isDisabled={isReapply}
            placeholder="11 位手机号"
          />
          <Stack direction="horizontal" gap={2} vAlign="center">
            <TextInput
              label="短信验证码"
              value={smsCode}
              onChange={setSmsCode}
              isRequired
              style={{ flex: 1 }}
              placeholder="6 位验证码"
            />
            <Button
              type="button"
              label={countdown > 0 ? `${countdown}s` : sending ? '发送中…' : '获取验证码'}
              variant="secondary"
              isDisabled={sending || countdown > 0}
              onClick={() => void onSendSms()}
            />
          </Stack>
          <TextInput
            label="密码"
            type="password"
            value={password}
            onChange={setPassword}
            isRequired
            placeholder={PASSWORD_HINT}
          />
          <TextInput
            label="确认密码"
            type="password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            isRequired
            placeholder="再次输入密码"
          />
          <TextInput
            label="授课科目"
            value={subjectsText}
            onChange={setSubjectsText}
            isRequired
            placeholder="多个科目用逗号分隔，例如：IELTS, A-Level"
          />
          <TextArea
            label="简介（可选）"
            value={intro}
            onChange={setIntro}
            rows={5}
            placeholder="教学经历、擅长科目等；填写时至少10个字"
          />
          <CheckboxInput
            label="我已阅读并同意《用户协议》和《隐私政策》"
            value={agreement}
            onChange={setAgreement}
          />
          {smsHint ? <Text type="supporting">{smsHint}</Text> : null}
          {error ? (
            <Text type="supporting" style={{ color: 'var(--color-error)' }}>
              {error}
            </Text>
          ) : null}
          <Button
            type="submit"
            label={loading ? '提交中…' : '提交申请'}
            variant="primary"
            isLoading={loading}
            isDisabled={loading}
          />
          <Text type="supporting" style={{ textAlign: 'center' }}>
            已有教师账号？<Link to={loginTo}>去登录</Link>
          </Text>
        </Stack>
      </form>
    </Card>
  );
}
