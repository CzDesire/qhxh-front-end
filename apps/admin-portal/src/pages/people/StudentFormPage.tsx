import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Grid, Selector, Stack, Text, TextArea, TextInput, Thinking } from '@qhxh/ui';
import { FormPageShell } from '../../features/content/components/FormPageShell';
import {
  createStudent,
  fetchStudent,
  fetchTeachers,
  resetStudentPassword,
  updateStudent,
  updateStudentStatus,
} from '../../features/people/api/peopleApi';
import { adminPath } from '../../features/content/hooks/useContentCrud';
import { apiClient } from '../../lib/api';

const EXAMS = ['', 'ielts', 'alevel', 'both', 'other'];

export default function StudentFormPage() {
  const navigate = useNavigate();
  const { userId } = useParams();
  const isEdit = Boolean(userId);
  const qc = useQueryClient();

  const detail = useQuery({
    queryKey: ['admin', 'people', 'student', userId],
    enabled: isEdit,
    queryFn: () => fetchStudent(Number(userId)),
  });

  const teachers = useQuery({
    queryKey: ['admin', 'people', 'teachers', 'options'],
    queryFn: () => fetchTeachers({ status: 'active', pageSize: 200 }),
  });

  const [form, setForm] = useState({
    userName: '',
    password: '',
    realName: '',
    displayName: '',
    targetExam: '',
    targetScore: '',
    subjectsText: '',
    sourceChannel: '',
    studentNo: '',
    advisorRemark: '',
    phonenumber: '',
    email: '',
    remark: '',
    teacherId: '',
  });
  const [newPassword, setNewPassword] = useState('');
  const [hoursDelta, setHoursDelta] = useState('10');
  const [memberDays, setMemberDays] = useState('365');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (detail.data) {
      const s = detail.data;
      setForm((p) => ({
        ...p,
        userName: s.userName || '',
        realName: s.realName || '',
        displayName: s.displayName || '',
        targetExam: s.targetExam || '',
        targetScore: s.targetScore || '',
        subjectsText: s.subjects?.join(', ') || '',
        sourceChannel: s.sourceChannel || '',
        studentNo: s.studentNo || '',
        advisorRemark: s.advisorRemark || '',
        phonenumber: s.phonenumber || '',
        email: s.email || '',
        remark: s.remark || '',
      }));
    }
  }, [detail.data]);

  const save = useMutation({
    mutationFn: async () => {
      const subjects = form.subjectsText
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (isEdit) {
        return updateStudent(Number(userId), {
          realName: form.realName,
          displayName: form.displayName || form.realName,
          targetExam: form.targetExam || undefined,
          targetScore: form.targetScore,
          subjects,
          sourceChannel: form.sourceChannel,
          studentNo: form.studentNo,
          advisorRemark: form.advisorRemark,
          phonenumber: form.phonenumber,
          email: form.email,
          remark: form.remark,
        });
      }
      return createStudent({
        userName: form.userName,
        password: form.password,
        realName: form.realName,
        displayName: form.displayName || form.realName || form.userName,
        targetExam: form.targetExam || undefined,
        targetScore: form.targetScore,
        subjects,
        sourceChannel: form.sourceChannel,
        studentNo: form.studentNo,
        advisorRemark: form.advisorRemark,
        phonenumber: form.phonenumber,
        email: form.email,
        remark: form.remark,
        teacherId: form.teacherId ? Number(form.teacherId) : undefined,
      });
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['admin', 'people', 'students'] });
      navigate(`/people/students/${data.userId}`);
    },
    onError: (err: Error) => setMessage(err.message || '保存失败'),
  });

  const resetPwd = useMutation({
    mutationFn: () => resetStudentPassword(Number(userId), newPassword),
    onSuccess: () => {
      setMessage('密码已重置');
      setNewPassword('');
    },
  });

  const grantMember = useMutation({
    mutationFn: () =>
      apiClient.post(adminPath('users', Number(userId), 'membership'), {
        serviceType: 'all',
        expiresAt: Number(memberDays) || 365,
      }),
    onSuccess: () => {
      setMessage('会员已授予');
      qc.invalidateQueries({ queryKey: ['admin', 'people', 'student', userId] });
    },
    onError: (err: Error) => setMessage(err.message || '授予失败'),
  });

  const addHours = useMutation({
    mutationFn: () =>
      apiClient.post(adminPath('users', Number(userId), 'hours'), {
        hours: Number(hoursDelta) || 0,
        serviceType: 'all',
        reason: '管理端学生详情充值',
      }),
    onSuccess: () => {
      setMessage('课时已增加');
      qc.invalidateQueries({ queryKey: ['admin', 'people', 'student', userId] });
    },
    onError: (err: Error) => setMessage(err.message || '课时操作失败'),
  });

  const setStatus = useMutation({
    mutationFn: (status: string) => updateStudentStatus(Number(userId), status),
    onSuccess: () => {
      setMessage('状态已更新');
      qc.invalidateQueries({ queryKey: ['admin', 'people', 'student', userId] });
      qc.invalidateQueries({ queryKey: ['admin', 'people', 'students'] });
    },
  });

  if (isEdit && detail.isLoading) return <Thinking variant="page" />;

  const teacherOptions = [
    '',
    ...(teachers.data?.rows || []).map((t) => `${t.userId}:${t.displayName}`),
  ];

  return (
    <FormPageShell
      title={isEdit ? '编辑学生' : '新建学生'}
      onBack={() => navigate('/people/students')}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setMessage('');
          save.mutate();
        }}
      >
        <Stack gap={4}>
          {!isEdit && (
            <Grid columns={2} gap={4}>
              <TextInput
                label="登录账号"
                value={form.userName}
                onChange={(v) => setForm((p) => ({ ...p, userName: v }))}
                isRequired
              />
              <TextInput
                label="初始密码"
                value={form.password}
                onChange={(v) => setForm((p) => ({ ...p, password: v }))}
                isRequired
              />
            </Grid>
          )}
          {isEdit ? (
            <Stack direction="horizontal" justify="between" vAlign="center">
              <Text type="supporting">
                {`账号：${form.userName}（ID ${userId}） · 状态 ${detail.data?.status || '-'} · 剩余课时 ${detail.data?.hours?.remainingHours ?? 0}`}
              </Text>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                label="雅思场次"
                onClick={() => navigate(`/people/students/${userId}/ielts`)}
              />
            </Stack>
          ) : null}

          <Grid columns={2} gap={4}>
            <TextInput
              label="真实姓名"
              value={form.realName}
              onChange={(v) => setForm((p) => ({ ...p, realName: v }))}
            />
            <TextInput
              label="展示名"
              value={form.displayName}
              onChange={(v) => setForm((p) => ({ ...p, displayName: v }))}
            />
          </Grid>
          <Grid columns={2} gap={4}>
            <TextInput
              label="手机"
              value={form.phonenumber}
              onChange={(v) => setForm((p) => ({ ...p, phonenumber: v }))}
            />
            <TextInput
              label="邮箱"
              value={form.email}
              onChange={(v) => setForm((p) => ({ ...p, email: v }))}
            />
          </Grid>
          <Grid columns={2} gap={4}>
            <Selector
              label="目标考试"
              value={form.targetExam}
              onChange={(v) => setForm((p) => ({ ...p, targetExam: String(v) }))}
              options={[...EXAMS]}
            />
            <TextInput
              label="目标分数"
              value={form.targetScore}
              onChange={(v) => setForm((p) => ({ ...p, targetScore: v }))}
            />
          </Grid>
          <TextInput
            label="意向科目（逗号分隔）"
            value={form.subjectsText}
            onChange={(v) => setForm((p) => ({ ...p, subjectsText: v }))}
          />
          <Grid columns={2} gap={4}>
            <TextInput
              label="学号"
              value={form.studentNo}
              onChange={(v) => setForm((p) => ({ ...p, studentNo: v }))}
            />
            <TextInput
              label="来源渠道"
              value={form.sourceChannel}
              onChange={(v) => setForm((p) => ({ ...p, sourceChannel: v }))}
            />
          </Grid>
          {!isEdit && (
            <Selector
              label="初始绑定教师（可选，格式 userId:姓名）"
              value={
                form.teacherId
                  ? teacherOptions.find((o) => o.startsWith(`${form.teacherId}:`)) || form.teacherId
                  : ''
              }
              onChange={(v) => {
                const raw = String(v || '');
                const id = raw.includes(':') ? raw.split(':')[0] : raw;
                setForm((p) => ({ ...p, teacherId: id }));
              }}
              options={teacherOptions}
            />
          )}
          <TextArea
            label="顾问备注"
            value={form.advisorRemark}
            onChange={(v) => setForm((p) => ({ ...p, advisorRemark: v }))}
          />
          <TextArea
            label="备注"
            value={form.remark}
            onChange={(v) => setForm((p) => ({ ...p, remark: v }))}
          />

          {message ? <Text type="supporting">{message}</Text> : null}
          <Button
            type="submit"
            label={save.isPending ? '保存中…' : '保存'}
            isDisabled={save.isPending}
            isLoading={save.isPending}
          />

          {isEdit && (
            <>
              <Stack
                gap={2}
                style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid #e5e5e5' }}
              >
                <Text type="large">会员 / 课时</Text>
                <Grid columns={2} gap={4}>
                  <TextInput label="会员天数" value={memberDays} onChange={setMemberDays} />
                  <Button
                    type="button"
                    label="授予会员"
                    onClick={() => grantMember.mutate()}
                    isDisabled={grantMember.isPending}
                  />
                </Grid>
                <Grid columns={2} gap={4}>
                  <TextInput label="增加课时" value={hoursDelta} onChange={setHoursDelta} />
                  <Button
                    type="button"
                    label="增加课时"
                    onClick={() => addHours.mutate()}
                    isDisabled={addHours.isPending}
                  />
                </Grid>
              </Stack>

              <Stack
                gap={2}
                style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid #e5e5e5' }}
              >
                <Text type="large">账号操作</Text>
                <Grid columns={2} gap={4}>
                  <TextInput label="新密码" value={newPassword} onChange={setNewPassword} />
                  <Button
                    type="button"
                    label="重置密码"
                    isDisabled={!newPassword || resetPwd.isPending}
                    onClick={() => resetPwd.mutate()}
                  />
                </Grid>
                <Grid columns={2} gap={4}>
                  <Button
                    type="button"
                    label="停用"
                    variant="secondary"
                    onClick={() => setStatus.mutate('inactive')}
                  />
                  <Button type="button" label="启用" onClick={() => setStatus.mutate('active')} />
                </Grid>
              </Stack>
            </>
          )}
        </Stack>
      </form>
    </FormPageShell>
  );
}
