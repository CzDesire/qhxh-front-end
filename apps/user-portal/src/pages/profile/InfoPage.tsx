import { useEffect, useMemo, useState } from 'react';
import { Avatar, Stack, Text, TextInput, Thinking } from '@qhxh/ui';
import { usePermissionStore } from '@qhxh/auth';
import { updateProfile } from '../../features/profile/api';
import { useCurrentUser } from '../../features/profile/hooks/useCurrentUser';

export default function InfoPage() {
  const { user, isLoading } = useCurrentUser();
  const setUser = usePermissionStore((s) => s.setUser);

  const [nickName, setNickName] = useState('');
  const [email, setEmail] = useState('');
  const [phonenumber, setPhonenumber] = useState('');
  const [avatar, setAvatar] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    setNickName(user.nickName ?? '');
    setEmail(user.email ?? '');
    setPhonenumber(user.phonenumber ?? '');
    setAvatar(user.avatar ?? '');
  }, [user]);

  const dirty = useMemo(() => {
    if (!user) return false;
    return (
      nickName !== (user.nickName ?? '') ||
      email !== (user.email ?? '') ||
      phonenumber !== (user.phonenumber ?? '') ||
      avatar !== (user.avatar ?? '')
    );
  }, [user, nickName, email, phonenumber, avatar]);

  if (isLoading || !user) {
    return <Thinking label="加载中…" />;
  }

  const displayName = nickName || user.userName || '用户';

  const handleReset = () => {
    setNickName(user.nickName ?? '');
    setEmail(user.email ?? '');
    setPhonenumber(user.phonenumber ?? '');
    setAvatar(user.avatar ?? '');
    setMessage(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const updated = await updateProfile({
        nickName: nickName.trim() || undefined,
        email: email.trim() || undefined,
        phonenumber: phonenumber.trim() || undefined,
        avatar: avatar.trim() || undefined,
      });
      setUser({ ...user, ...updated });
      setMessage({ type: 'ok', text: '个人信息已更新' });
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : '保存失败，请稍后重试',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Stack gap={6}>
      <Stack gap={1}>
        <h2 style={{ margin: 0, fontSize: 22, fontWeight: 500, letterSpacing: '-0.03em' }}>
          基本信息
        </h2>
        <Text type="supporting">更新昵称、联系方式与头像</Text>
      </Stack>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          padding: 16,
          borderRadius: 'var(--shell-radius)',
          background: 'var(--shell-paper)',
          border: '1px solid var(--shell-hairline-strong)',
        }}
      >
        <Avatar name={displayName} src={avatar || undefined} size={72} alt={displayName} />
        <Stack gap={1} style={{ flex: 1, minWidth: 0 }}>
          <Text type="label" weight="medium">
            头像
          </Text>
          <Text type="supporting" style={{ fontSize: 13 }}>
            支持填写图片 URL（jpg / png / webp）。后续将接入本地上传。
          </Text>
        </Stack>
      </div>

      <Stack gap={4}>
        <TextInput
          label="头像 URL"
          value={avatar}
          onChange={setAvatar}
          placeholder="https://…"
          htmlName="avatar"
        />
        <TextInput
          label="用户名"
          value={user.userName}
          onChange={() => undefined}
          isDisabled
          htmlName="userName"
        />
        <TextInput
          label="昵称"
          value={nickName}
          onChange={setNickName}
          placeholder="2–20 个字符"
          htmlName="nickName"
        />
        <TextInput
          label="手机号"
          value={phonenumber}
          onChange={setPhonenumber}
          placeholder="11 位手机号"
          htmlName="phonenumber"
        />
        <TextInput
          label="邮箱"
          value={email}
          onChange={setEmail}
          placeholder="name@example.com"
          htmlName="email"
        />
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

      <Stack direction="horizontal" gap={3}>
        <button
          type="button"
          className="shell-cta"
          disabled={!dirty || saving}
          onClick={() => void handleSave()}
        >
          {saving ? '保存中…' : '保存修改'}
        </button>
        <button
          type="button"
          className="shell-cta shell-cta-ghost"
          onClick={handleReset}
          disabled={!dirty || saving}
        >
          取消
        </button>
      </Stack>
    </Stack>
  );
}
