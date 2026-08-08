import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Button, Grid, Selector, Stack, Text } from '@qhxh/ui';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';
import {
  createBinding,
  fetchBindings,
  fetchStudents,
  fetchTeachers,
  updateBindingStatus,
} from '../../features/people/api/peopleApi';

export default function BindingListPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('');
  const [teacherPick, setTeacherPick] = useState('');
  const [studentPick, setStudentPick] = useState('');
  const [relationType, setRelationType] = useState('primary');
  const [message, setMessage] = useState('');

  const list = useQuery({
    queryKey: ['admin', 'people', 'bindings', status],
    queryFn: () =>
      fetchBindings({
        status: status || undefined,
        pageSize: 200,
      }),
  });

  const teachers = useQuery({
    queryKey: ['admin', 'people', 'teachers', 'options'],
    queryFn: () => fetchTeachers({ status: 'active', pageSize: 200 }),
  });
  const students = useQuery({
    queryKey: ['admin', 'people', 'students', 'options'],
    queryFn: () => fetchStudents({ status: 'active', pageSize: 200 }),
  });

  const teacherOptions = useMemo(
    () => ['', ...(teachers.data?.rows || []).map((t) => `${t.userId}:${t.displayName}`)],
    [teachers.data],
  );
  const studentOptions = useMemo(
    () => [
      '',
      ...(students.data?.rows || []).map(
        (s) => `${s.userId}:${s.realName || s.displayName || s.userName}`,
      ),
    ],
    [students.data],
  );

  const parseId = (pick: string) => {
    if (!pick) return 0;
    const id = pick.includes(':') ? pick.split(':')[0] : pick;
    return Number(id);
  };

  const create = useMutation({
    mutationFn: () =>
      createBinding({
        teacherId: parseId(teacherPick),
        studentId: parseId(studentPick),
        relationType,
      }),
    onSuccess: () => {
      setMessage('绑定成功');
      setTeacherPick('');
      setStudentPick('');
      qc.invalidateQueries({ queryKey: ['admin', 'people', 'bindings'] });
    },
    onError: (err: Error) => setMessage(err.message || '绑定失败'),
  });

  const endBinding = useMutation({
    mutationFn: (id: number) => updateBindingStatus(id, 'ended'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'people', 'bindings'] }),
  });

  const rows = useMemo(() => list.data?.rows || [], [list.data]);

  return (
    <Stack gap={4} padding={0}>
      <PageHeader title="师生绑定" description="主带 / 辅带关系；排课默认要求已绑定" />

      <Stack gap={3} style={{ padding: 16, border: '1px solid #e5e5e5', borderRadius: 8 }}>
        <Grid columns={4} gap={3}>
          <Selector
            label="教师"
            value={teacherPick}
            onChange={(v) => setTeacherPick(String(v))}
            options={teacherOptions}
          />
          <Selector
            label="学员"
            value={studentPick}
            onChange={(v) => setStudentPick(String(v))}
            options={studentOptions}
          />
          <Selector
            label="关系"
            value={relationType}
            onChange={(v) => setRelationType(String(v))}
            options={['primary', 'assistant']}
          />
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <Button
              label={create.isPending ? '绑定中…' : '创建绑定'}
              isDisabled={!teacherPick || !studentPick || create.isPending}
              onClick={() => {
                setMessage('');
                create.mutate();
              }}
            />
          </div>
        </Grid>
        {message ? <Text type="supporting">{message}</Text> : null}
      </Stack>

      <Selector
        label="筛选状态"
        value={status}
        onChange={(v) => setStatus(String(v))}
        options={['', 'active', 'paused', 'ended']}
        style={{ maxWidth: 240 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={rows}
        columns={[
          { key: 'id', header: 'ID', render: (row) => row.id },
          {
            key: 'teacher',
            header: '教师',
            render: (row) => `${row.teacherName || '-'} (#${row.teacherId})`,
          },
          {
            key: 'student',
            header: '学员',
            render: (row) => `${row.studentName || '-'} (#${row.studentId})`,
          },
          {
            key: 'type',
            header: '类型',
            render: (row) => (row.relationType === 'assistant' ? '辅带' : '主带'),
          },
          {
            key: 'subjects',
            header: '科目',
            render: (row) => (row.subjects?.length ? row.subjects.join('、') : '-'),
          },
          {
            key: 'status',
            header: '状态',
            render: (row) => (
              <Badge
                label={row.status}
                variant={
                  row.status === 'active'
                    ? 'success'
                    : row.status === 'paused'
                      ? 'warning'
                      : 'neutral'
                }
              />
            ),
          },
          {
            key: 'act',
            header: '操作',
            render: (row) =>
              row.status !== 'ended' ? (
                <button
                  type="button"
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#b91c1c',
                    cursor: 'pointer',
                  }}
                  onClick={() => endBinding.mutate(row.id)}
                >
                  结束
                </button>
              ) : (
                '-'
              ),
          },
        ]}
      />
    </Stack>
  );
}
