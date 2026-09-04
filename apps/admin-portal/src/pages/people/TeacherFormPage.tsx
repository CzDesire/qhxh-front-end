import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  CheckboxInput,
  Grid,
  NumberInput,
  Stack,
  Text,
  TextArea,
  TextInput,
  Thinking,
} from '@qhxh/ui';
import { FormPageShell } from '../../features/content/components/FormPageShell';
import { ImageUploadField } from '../../features/content/components/ImageUploadField';
import {
  createTeacher,
  fetchTeacher,
  resetTeacherPassword,
  updateTeacher,
} from '../../features/people/api/peopleApi';
import { toStableOssUrl } from '../../features/content/api/ossUpload';

export default function TeacherFormPage() {
  const navigate = useNavigate();
  const { userId } = useParams();
  const isEdit = Boolean(userId);
  const qc = useQueryClient();

  const detail = useQuery({
    queryKey: ['admin', 'people', 'teacher', userId],
    enabled: isEdit,
    queryFn: () => fetchTeacher(Number(userId)),
  });

  const [form, setForm] = useState({
    userName: '',
    password: '',
    displayName: '',
    title: '',
    avatarUrl: '',
    intro: '',
    subjectsText: '',
    employeeNo: '',
    sortOrder: 0,
    showOnHome: false,
    phonenumber: '',
    email: '',
    remark: '',
  });
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (detail.data) {
      const t = detail.data;
      setForm({
        userName: t.userName || '',
        password: '',
        displayName: t.displayName || '',
        title: t.title || '',
        avatarUrl: toStableOssUrl(t.avatarUrl || t.avatar || ''),
        intro: t.intro || '',
        subjectsText: t.subjects?.join(', ') || '',
        employeeNo: t.employeeNo || '',
        sortOrder: t.sortOrder ?? 0,
        showOnHome: Boolean(t.showOnHome),
        phonenumber: t.phonenumber || '',
        email: t.email || '',
        remark: t.remark || '',
      });
    }
  }, [detail.data]);

  const save = useMutation({
    mutationFn: async () => {
      const subjects = form.subjectsText
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (isEdit) {
        return updateTeacher(Number(userId), {
          displayName: form.displayName,
          title: form.title,
          avatarUrl: form.avatarUrl,
          intro: form.intro,
          subjects,
          employeeNo: form.employeeNo,
          sortOrder: form.sortOrder,
          showOnHome: form.showOnHome,
          phonenumber: form.phonenumber,
          email: form.email,
          remark: form.remark,
        });
      }
      return createTeacher({
        userName: form.userName,
        password: form.password,
        displayName: form.displayName || form.userName,
        title: form.title,
        avatarUrl: form.avatarUrl,
        intro: form.intro,
        subjects,
        employeeNo: form.employeeNo,
        sortOrder: form.sortOrder,
        showOnHome: form.showOnHome,
        phonenumber: form.phonenumber,
        email: form.email,
        remark: form.remark,
      });
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['admin', 'people', 'teachers'] });
      navigate(`/people/teachers/${data.userId}`);
    },
    onError: (err: Error) => setMessage(err.message || '保存失败'),
  });

  const resetPwd = useMutation({
    mutationFn: () => resetTeacherPassword(Number(userId), newPassword),
    onSuccess: () => {
      setMessage('密码已重置');
      setNewPassword('');
    },
    onError: (err: Error) => setMessage(err.message || '重置失败'),
  });

  if (isEdit && detail.isLoading) return <Thinking variant="page" />;

  return (
    <FormPageShell
      title={isEdit ? '编辑教师' : '新建教师'}
      onBack={() => navigate('/people/teachers')}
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
            <Text type="supporting">{`账号：${form.userName}（ID ${userId}）`}</Text>
          ) : null}

          <Grid columns={2} gap={4}>
            <TextInput
              label="展示名"
              value={form.displayName}
              onChange={(v) => setForm((p) => ({ ...p, displayName: v }))}
              isRequired
            />
            <TextInput
              label="职称"
              value={form.title}
              onChange={(v) => setForm((p) => ({ ...p, title: v }))}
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

          <ImageUploadField
            label="头像"
            value={form.avatarUrl}
            onChange={(url) => setForm((p) => ({ ...p, avatarUrl: url }))}
            variant="portrait"
            hint="建议竖图或方形清晰人像。勾选「在首页名师区展示」后会出现在用户端首页。"
          />
          <TextInput
            label="授课科目（逗号分隔）"
            value={form.subjectsText}
            onChange={(v) => setForm((p) => ({ ...p, subjectsText: v }))}
          />
          <Grid columns={2} gap={4}>
            <TextInput
              label="工号"
              value={form.employeeNo}
              onChange={(v) => setForm((p) => ({ ...p, employeeNo: v }))}
            />
            <NumberInput
              label="排序"
              value={form.sortOrder}
              onChange={(v) => setForm((p) => ({ ...p, sortOrder: v ?? 0 }))}
            />
          </Grid>
          <CheckboxInput
            label="在首页名师区展示"
            value={form.showOnHome}
            onChange={(checked) => setForm((p) => ({ ...p, showOnHome: checked }))}
          />
          <TextArea
            label="简介"
            value={form.intro}
            onChange={(v) => setForm((p) => ({ ...p, intro: v }))}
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
            <Stack
              gap={2}
              style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid #e5e5e5' }}
            >
              <Text type="large">重置密码</Text>
              <Grid columns={2} gap={4}>
                <TextInput
                  label="新密码"
                  value={newPassword}
                  onChange={setNewPassword}
                  placeholder="至少 6 位"
                />
              </Grid>
              <Button
                type="button"
                label={resetPwd.isPending ? '提交中…' : '重置密码'}
                isDisabled={!newPassword || resetPwd.isPending}
                onClick={() => resetPwd.mutate()}
              />
            </Stack>
          )}
        </Stack>
      </form>
    </FormPageShell>
  );
}
