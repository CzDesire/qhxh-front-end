import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CheckboxInput,
  Grid,
  NumberInput,
  Selector,
  Stack,
  Text,
  TextArea,
  TextInput,
  Thinking,
} from '@qhxh/ui';
import { ArrowLeft } from 'lucide-react';
import type { AdminUserDetailDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { createStudentFromUser, createTeacherFromUser } from '../../features/people/api/peopleApi';

type UserRow = AdminUserDetailDto & { id: number };

const SERVICE_TYPES = ['ielts', 'alevel', 'all'] as const;
const ROLE_OPTIONS = ['user', 'paid_user', 'teacher', 'admin'] as const;
const HOURS_MODES = ['增加', '减少', '设为'] as const;

export default function UserDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { list, update } = useContentCrud<UserRow>('users');
  const [user, setUser] = useState<UserRow | null>(null);
  const [rolesText, setRolesText] = useState('');
  const [membership, setMembership] = useState({
    serviceType: 'all' as 'ielts' | 'alevel' | 'all',
    isActive: false,
    expiresAt: '',
    syncRole: true,
    reason: '',
  });
  const [hoursForm, setHoursForm] = useState({
    serviceType: 'ielts' as 'ielts' | 'alevel' | 'all',
    mode: '增加' as (typeof HOURS_MODES)[number],
    hours: 0,
    expiresAt: '',
    reason: '',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (list.data && id) {
      const row = list.data.find((item) => item.userId === Number(id) || item.id === Number(id));
      if (row) {
        const roles = Array.isArray(row.roles) ? row.roles.filter(Boolean) : [];
        const normalized: UserRow = {
          ...row,
          id: Number(row.id ?? row.userId),
          userId: Number(row.userId ?? row.id),
          roles,
          permissions: Array.isArray(row.permissions) ? row.permissions : [],
          status:
            row.status === 'active' || row.status === 'disabled'
              ? row.status
              : String(row.status) === '0'
                ? 'active'
                : 'disabled',
          createdAt: row.createdAt || (row as { createTime?: string }).createTime,
        };
        setUser(normalized);
        setRolesText(roles.join(', '));
        setMembership({
          serviceType: row.membership?.serviceType || 'all',
          isActive: Boolean(row.membership?.isActive),
          expiresAt: row.membership?.expiresAt || '',
          syncRole: true,
          reason: '',
        });
        setHoursForm((prev) => ({
          ...prev,
          serviceType: row.hours?.serviceType || 'ielts',
          expiresAt: row.hours?.expiresAt || '',
        }));
      }
    }
  }, [list.data, id]);

  if (list.isLoading || !user) {
    return list.isLoading ? (
      <Thinking variant="page" />
    ) : (
      <Stack gap={4}>
        <Text>用户不存在</Text>
        <Button label="返回列表" onClick={() => navigate('/users/list')} />
      </Stack>
    );
  }

  const persist = async (payload: Partial<UserRow>, okMsg: string) => {
    setSaving(true);
    setMessage('');
    try {
      await update.mutateAsync({ id: user.id, payload });
      setUser((prev) => (prev ? { ...prev, ...payload } : prev));
      setMessage(okMsg);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBasic = async () => {
    await persist(
      {
        nickName: user.nickName,
        email: user.email,
        phonenumber: user.phonenumber,
        status: user.status,
        roles: rolesText
          .split(/[,，\s]+/)
          .map((s) => s.trim())
          .filter(Boolean),
      },
      '基本信息已保存',
    );
  };

  const handleSaveMembership = async () => {
    if (!membership.reason.trim()) {
      setMessage('请填写会员变更原因');
      return;
    }
    let roles = [...(user.roles || [])];
    if (membership.syncRole) {
      if (membership.isActive && !roles.includes('paid_user')) roles.push('paid_user');
      if (!membership.isActive) roles = roles.filter((r) => r !== 'paid_user');
    }
    await persist(
      {
        roles,
        membership: {
          userId: user.userId,
          serviceType: membership.serviceType,
          isActive: membership.isActive,
          expiresAt: membership.expiresAt || undefined,
        },
      },
      '会员权益已更新',
    );
  };

  const handleSaveHours = async () => {
    if (!hoursForm.reason.trim()) {
      setMessage('请填写课时变更原因');
      return;
    }
    const current = user.hours?.remainingHours || 0;
    const total = user.hours?.totalHours || 0;
    let remaining = current;
    let newTotal = total;
    if (hoursForm.mode === '增加') {
      remaining = current + hoursForm.hours;
      newTotal = total + hoursForm.hours;
    } else if (hoursForm.mode === '减少') {
      remaining = Math.max(0, current - hoursForm.hours);
    } else {
      remaining = hoursForm.hours;
      newTotal = Math.max(total, hoursForm.hours);
    }
    await persist(
      {
        hours: {
          userId: user.userId,
          serviceType: hoursForm.serviceType,
          totalHours: newTotal,
          remainingHours: remaining,
          expiresAt: hoursForm.expiresAt || undefined,
        },
      },
      '课时已调整',
    );
  };

  return (
    <Stack gap={4} padding={0}>
      <Stack direction="horizontal" gap={3} vAlign="center" justify="between">
        <Stack direction="horizontal" gap={3} vAlign="center">
          <Button
            label="返回"
            icon={<ArrowLeft size={16} />}
            variant="secondary"
            size="sm"
            isIconOnly
            onClick={() => navigate('/users/list')}
          />
          <Stack gap={1}>
            <Text type="display-2" as="h1">
              {user.nickName || user.userName}
            </Text>
            <Text type="supporting">
              ID {user.userId} · {user.userName}
            </Text>
          </Stack>
        </Stack>
        <Badge
          label={user.status === 'disabled' ? '已禁用' : '正常'}
          variant={user.status === 'disabled' ? 'error' : 'success'}
        />
      </Stack>

      {message ? <Text type="supporting">{message}</Text> : null}

      <Card padding={4}>
        <Stack direction="horizontal" gap={3}>
          <Button
            label="建档为教师"
            variant="secondary"
            size="sm"
            onClick={async () => {
              try {
                await createTeacherFromUser(user.userId);
                setMessage('已建档为教师，可前往人员管理-教师管理');
                navigate(`/people/teachers/${user.userId}`);
              } catch (e) {
                setMessage(e instanceof Error ? e.message : '建档教师失败');
              }
            }}
          />
          <Button
            label="建档为学生"
            variant="secondary"
            size="sm"
            onClick={async () => {
              try {
                await createStudentFromUser(user.userId);
                setMessage('已建档为学生，可前往人员管理-学生管理');
                navigate(`/people/students/${user.userId}`);
              } catch (e) {
                setMessage(e instanceof Error ? e.message : '建档学生失败');
              }
            }}
          />
        </Stack>
      </Card>

      <Grid columns={{ minWidth: 320, max: 2 }} gap={4}>
        <Card padding={5}>
          <Stack gap={4}>
            <Text type="large">基本信息</Text>
            <TextInput
              label="昵称"
              value={user.nickName || ''}
              onChange={(value) => setUser((p) => (p ? { ...p, nickName: value } : p))}
            />
            <TextInput
              label="邮箱"
              value={user.email || ''}
              onChange={(value) => setUser((p) => (p ? { ...p, email: value } : p))}
            />
            <TextInput
              label="手机"
              value={user.phonenumber || ''}
              onChange={(value) => setUser((p) => (p ? { ...p, phonenumber: value } : p))}
            />
            <TextInput
              label="角色（逗号分隔）"
              value={rolesText}
              onChange={setRolesText}
              placeholder={ROLE_OPTIONS.join(', ')}
            />
            <Selector
              label="账号状态"
              options={['active', 'disabled']}
              value={user.status}
              onChange={(value) =>
                setUser((p) => (p ? { ...p, status: value as 'active' | 'disabled' } : p))
              }
            />
            <Button
              label={saving ? '保存中…' : '保存基本信息'}
              variant="primary"
              isLoading={saving}
              onClick={handleSaveBasic}
            />
          </Stack>
        </Card>

        <Card padding={5}>
          <Stack gap={4}>
            <Text type="large">会员权益（轨道 A）</Text>
            <Selector
              label="服务类型"
              options={[...SERVICE_TYPES]}
              value={membership.serviceType}
              onChange={(value) =>
                setMembership((p) => ({
                  ...p,
                  serviceType: value as typeof membership.serviceType,
                }))
              }
            />
            <CheckboxInput
              label="开通状态"
              value={membership.isActive}
              onChange={(value) => setMembership((p) => ({ ...p, isActive: value }))}
            />
            <TextInput
              label="有效期"
              value={membership.expiresAt}
              onChange={(value) => setMembership((p) => ({ ...p, expiresAt: value }))}
              placeholder="YYYY-MM-DD，空=长期"
            />
            <CheckboxInput
              label="同步 paid_user 角色"
              value={membership.syncRole}
              onChange={(value) => setMembership((p) => ({ ...p, syncRole: value }))}
            />
            <TextArea
              label="原因（记操作日志）"
              value={membership.reason}
              onChange={(value) => setMembership((p) => ({ ...p, reason: value }))}
              rows={2}
              isRequired
            />
            <Button
              label={saving ? '保存中…' : '保存会员权益'}
              variant="primary"
              isLoading={saving}
              onClick={handleSaveMembership}
            />
          </Stack>
        </Card>

        <Card padding={5}>
          <Stack gap={4}>
            <Text type="large">1v1 课时（轨道 B）</Text>
            <Text type="supporting">
              当前剩余 {user.hours?.remainingHours ?? 0} / 总 {user.hours?.totalHours ?? 0} 课时
            </Text>
            <Selector
              label="服务类型"
              options={[...SERVICE_TYPES]}
              value={hoursForm.serviceType}
              onChange={(value) =>
                setHoursForm((p) => ({
                  ...p,
                  serviceType: value as typeof hoursForm.serviceType,
                }))
              }
            />
            <Selector
              label="调整方式"
              options={[...HOURS_MODES]}
              value={hoursForm.mode}
              onChange={(value) =>
                setHoursForm((p) => ({ ...p, mode: value as typeof hoursForm.mode }))
              }
            />
            <NumberInput
              label="课时数"
              value={hoursForm.hours}
              onChange={(value) => setHoursForm((p) => ({ ...p, hours: value || 0 }))}
            />
            <TextInput
              label="有效期"
              value={hoursForm.expiresAt}
              onChange={(value) => setHoursForm((p) => ({ ...p, expiresAt: value }))}
              placeholder="YYYY-MM-DD"
            />
            <TextArea
              label="原因"
              value={hoursForm.reason}
              onChange={(value) => setHoursForm((p) => ({ ...p, reason: value }))}
              rows={2}
              isRequired
            />
            <Button
              label={saving ? '保存中…' : '调整课时'}
              variant="primary"
              isLoading={saving}
              onClick={handleSaveHours}
            />
          </Stack>
        </Card>

        <Card padding={5}>
          <Stack gap={3}>
            <Text type="large">学习统计（只读）</Text>
            <Text>练习次数：{user.stats?.practiceCount ?? '-'}</Text>
            <Text>AI 次数：{user.stats?.aiCount ?? '-'}</Text>
            <Text>背词数：{user.stats?.wordCount ?? '-'}</Text>
            <Text type="supporting">注册时间：{user.createdAt || '-'}</Text>
          </Stack>
        </Card>
      </Grid>
    </Stack>
  );
}
