import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Stack, Text, TextInput } from '@qhxh/ui';
import { useAuth } from '@qhxh/auth';
import { changePassword } from '../../features/profile/api';
import { useCurrentUser } from '../../features/profile/hooks/useCurrentUser';

function maskPhone(phone?: string) {
  if (!phone || phone.length < 7) return phone || '未绑定';
  return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
}

function maskEmail(email?: string) {
  if (!email || !email.includes('@')) return email || '未绑定';
  const [name, domain] = email.split('@');
  if (name.length <= 2) return `${name[0] ?? '*'}***@${domain}`;
  return `${name.slice(0, 2)}***@${domain}`;
}

function passwordStrength(pwd: string): { score: number; label: string } {
  if (!pwd) return { score: 0, label: '' };
  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score += 1;
  if (/\d/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
  if (score <= 1) return { score, label: '弱' };
  if (score === 2) return { score, label: '中' };
  return { score, label: '强' };
}

export default function SecurityPage() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { user } = useCurrentUser();

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const strength = useMemo(() => passwordStrength(newPassword), [newPassword]);

  const canSubmit =
    oldPassword.length > 0 &&
    newPassword.length >= 8 &&
    /[A-Z]/.test(newPassword) &&
    /[a-z]/.test(newPassword) &&
    /\d/.test(newPassword) &&
    newPassword === confirmPassword &&
    newPassword !== oldPassword;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSaving(true);
    setMessage(null);
    try {
      await changePassword({ oldPassword, newPassword });
      setMessage({ type: 'ok', text: '密码已修改，请重新登录' });
      setTimeout(async () => {
        await logout();
        navigate('/login', { replace: true });
      }, 800);
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : '修改失败，请检查当前密码',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Stack gap={6}>
      <Stack gap={1}>
        <h2 style={{ margin: 0, fontSize: 22, fontWeight: 500, letterSpacing: '-0.03em' }}>
          安全设置
        </h2>
        <Text type="supporting">修改密码、查看已绑定的联系方式</Text>
      </Stack>

      <div
        style={{
          display: 'grid',
          gap: 12,
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        }}
      >
        <InfoTile label="绑定手机" value={maskPhone(user?.phonenumber)} />
        <InfoTile label="绑定邮箱" value={maskEmail(user?.email)} />
      </div>

      <Stack gap={4}>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 500 }}>修改密码</h3>
        <TextInput
          label="当前密码"
          type="password"
          value={oldPassword}
          onChange={setOldPassword}
          isRequired
          htmlName="oldPassword"
        />
        <TextInput
          label="新密码"
          type="password"
          value={newPassword}
          onChange={setNewPassword}
          placeholder="8–20 位，含大小写字母和数字"
          isRequired
          htmlName="newPassword"
        />
        {newPassword ? (
          <Text
            type="supporting"
            style={{
              fontSize: 13,
              color: strength.score >= 2 ? 'var(--shell-ink)' : 'var(--shell-danger)',
            }}
          >
            密码强度：{strength.label}
          </Text>
        ) : null}
        <TextInput
          label="确认新密码"
          type="password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          isRequired
          htmlName="confirmPassword"
        />
        {confirmPassword && confirmPassword !== newPassword ? (
          <Text type="body" style={{ fontSize: 13, color: 'var(--shell-danger)' }}>
            两次输入的新密码不一致
          </Text>
        ) : null}
      </Stack>

      {message ? (
        <Text
          type="body"
          style={{
            fontSize: 14,
            color: message.type === 'ok' ? 'var(--shell-ink)' : 'var(--shell-danger)',
          }}
        >
          {message.text}
        </Text>
      ) : null}

      <div>
        <button
          type="button"
          className="shell-cta"
          onClick={() => void handleSubmit()}
          disabled={!canSubmit || saving}
        >
          {saving ? '提交中…' : '更新密码'}
        </button>
      </div>

      <div
        style={{
          marginTop: 16,
          paddingTop: 24,
          borderTop: '1px solid var(--shell-hairline-strong)',
        }}
      >
        <Stack gap={3}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 500 }}>账号操作</h3>
          <Text type="supporting">退出当前设备登录状态</Text>
          <div>
            <button
              type="button"
              className="shell-cta shell-cta-ghost"
              onClick={async () => {
                await logout();
                navigate('/', { replace: true });
              }}
            >
              退出登录
            </button>
          </div>
        </Stack>
      </div>
    </Stack>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        padding: 16,
        borderRadius: 'var(--shell-radius)',
        border: '1px solid var(--shell-hairline-strong)',
        background: 'var(--shell-paper)',
      }}
    >
      <Text type="supporting" style={{ fontSize: 12 }}>
        {label}
      </Text>
      <div style={{ marginTop: 6 }}>
        <Text type="label" weight="medium">
          {value}
        </Text>
      </div>
    </div>
  );
}
