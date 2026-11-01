import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Card,
  Dialog,
  Grid,
  Selector,
  Stack,
  Text,
  TextArea,
  TextInput,
} from '@qhxh/ui';
import { Search } from 'lucide-react';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';
import {
  approveTeacherApplication,
  fetchTeacherApplication,
  fetchTeacherApplications,
  rejectTeacherApplication,
  updateTeacherApplication,
} from '../../features/people/api/peopleApi';
import type { TeacherApplicationDto } from '@qhxh/types';

const PAGE_SIZE = 10;
const STATUS_LABELS: Record<string, string> = {
  待审核: 'pending',
  已通过: 'approved',
  已拒绝: 'rejected',
};

function splitSubjects(value: string): string[] {
  return value
    .split(/[,，]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function statusBadge(status: string) {
  if (status === 'approved') return <Badge label="已通过" variant="success" />;
  if (status === 'rejected') return <Badge label="已拒绝" variant="error" />;
  return <Badge label="待审核" variant="warning" />;
}

export default function TeacherApplicationListPage() {
  const qc = useQueryClient();
  const [statusLabel, setStatusLabel] = useState('待审核');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState('');

  const [detailId, setDetailId] = useState<number | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [approveTarget, setApproveTarget] = useState<TeacherApplicationDto | null>(null);
  const [rejectTarget, setRejectTarget] = useState<TeacherApplicationDto | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const [realName, setRealName] = useState('');
  const [subjectsText, setSubjectsText] = useState('');
  const [title, setTitle] = useState('');
  const [intro, setIntro] = useState('');

  const status = STATUS_LABELS[statusLabel] || 'pending';
  const list = useQuery({
    queryKey: ['admin', 'people', 'teacher-applications', status, search, page],
    queryFn: () =>
      fetchTeacherApplications({
        status,
        keyword: search || undefined,
        pageNum: page,
        pageSize: PAGE_SIZE,
      }),
  });

  const detail = useQuery({
    queryKey: ['admin', 'people', 'teacher-applications', 'detail', detailId],
    queryFn: () => fetchTeacherApplication(detailId as number),
    enabled: detailId != null,
  });

  useEffect(() => {
    if (!detail.data) return;
    setRealName(detail.data.realName || '');
    setSubjectsText(detail.data.subjects?.join(', ') || '');
    setTitle(detail.data.title || '');
    setIntro(detail.data.intro || '');
  }, [detail.data]);

  const rows = useMemo(() => list.data?.rows || [], [list.data]);
  const total = list.data?.total || 0;

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['admin', 'people', 'teacher-applications'] });
    qc.invalidateQueries({ queryKey: ['admin', 'people', 'teachers'] });
  };

  const save = useMutation({
    mutationFn: () => {
      if (detailId == null) throw new Error('申请不存在');
      return updateTeacherApplication(detailId, {
        realName: realName.trim(),
        subjects: splitSubjects(subjectsText),
        title: title.trim(),
        intro: intro.trim(),
      });
    },
    onSuccess: () => {
      setMessage('已保存');
      invalidate();
    },
    onError: (err: Error) => setMessage(err.message || '保存失败'),
  });

  const approve = useMutation({
    mutationFn: (id: number) => approveTeacherApplication(id),
    onSuccess: (res) => {
      setMessage(`已通过审核，教师登录名：${res.userName}`);
      setApproveTarget(null);
      setDetailOpen(false);
      invalidate();
    },
    onError: (err: Error) => setMessage(err.message || '通过失败'),
  });

  const reject = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      rejectTeacherApplication(id, reason),
    onSuccess: () => {
      setMessage('已拒绝');
      setRejectTarget(null);
      setRejectReason('');
      setDetailOpen(false);
      invalidate();
    },
    onError: (err: Error) => setMessage(err.message || '拒绝失败'),
  });

  const current = detail.data;

  const openDetail = (row: TeacherApplicationDto) => {
    setDetailId(row.id);
    setDetailOpen(true);
  };

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="教师注册审核"
        description="教师端自助注册申请；通过后创建独立教师账号，原用户端账号保留"
      />

      <Stack direction="horizontal" gap={3} vAlign="end">
        <Selector
          label="状态"
          options={Object.keys(STATUS_LABELS)}
          value={statusLabel}
          onChange={(value: string) => {
            setStatusLabel(value);
            setPage(1);
          }}
        />
        <TextInput
          label="搜索"
          isLabelHidden
          placeholder="搜索姓名 / 手机号"
          value={search}
          onChange={(value: string) => {
            setSearch(value);
            setPage(1);
          }}
          startIcon={<Search size={16} />}
          style={{ maxWidth: 360 }}
        />
      </Stack>

      {message ? <Text type="supporting">{message}</Text> : null}

      <CrudTable
        loading={list.isLoading}
        data={rows}
        onView={openDetail}
        columns={[
          { key: 'id', header: '申请 ID', render: (row) => row.id },
          { key: 'realName', header: '姓名', render: (row) => row.realName },
          { key: 'phone', header: '手机号', render: (row) => row.phone },
          {
            key: 'subjects',
            header: '科目',
            render: (row) => (row.subjects?.length ? row.subjects.join('、') : '-'),
          },
          { key: 'status', header: '状态', render: (row) => statusBadge(row.status) },
          {
            key: 'existing',
            header: '已有用户账号',
            render: (row) =>
              row.existingUserAccount ? (
                <Badge label="是" variant="info" />
              ) : (
                <Badge label="否" variant="neutral" />
              ),
          },
          { key: 'submittedAt', header: '提交时间', render: (row) => row.submittedAt || '-' },
          {
            key: 'approvedUserName',
            header: '教师登录名',
            render: (row) => row.approvedUserName || '-',
          },
        ]}
        extraActions={(row) =>
          row.status === 'pending' ? (
            <Stack direction="horizontal" gap={1}>
              <Button
                label="通过"
                variant="primary"
                size="sm"
                onClick={() => setApproveTarget(row)}
              />
              <Button
                label="拒绝"
                variant="destructive"
                size="sm"
                onClick={() => {
                  setRejectTarget(row);
                  setRejectReason('');
                }}
              />
            </Stack>
          ) : null
        }
      />

      <Stack direction="horizontal" justify="between" vAlign="center">
        <Text type="supporting">
          共 {total} 条 · 第 {page} 页
        </Text>
        <Stack direction="horizontal" gap={2}>
          <Button
            label="上一页"
            variant="secondary"
            size="sm"
            isDisabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          />
          <Button
            label="下一页"
            variant="secondary"
            size="sm"
            isDisabled={page * PAGE_SIZE >= total}
            onClick={() => setPage((p) => p + 1)}
          />
        </Stack>
      </Stack>

      <Dialog isOpen={detailOpen} onOpenChange={setDetailOpen}>
        <Card padding={5} style={{ minWidth: 460, maxWidth: 680 }}>
          <Stack gap={3}>
            <Text type="large">教师申请详情</Text>
            {detail.isLoading ? <Text type="supporting">加载中…</Text> : null}
            {current ? (
              <>
                <Stack direction="horizontal" gap={2} vAlign="center">
                  {statusBadge(current.status)}
                  {current.existingUserAccount ? (
                    <Badge label="该手机号已有用户账号" variant="info" />
                  ) : null}
                </Stack>
                <Grid columns={2} gap={3}>
                  <TextInput
                    label="姓名"
                    value={realName}
                    onChange={setRealName}
                    isDisabled={current.status !== 'pending'}
                  />
                  <TextInput
                    label="手机号"
                    value={current.phone}
                    onChange={() => undefined}
                    isDisabled
                  />
                </Grid>
                <TextInput
                  label="授课科目（逗号分隔）"
                  value={subjectsText}
                  onChange={setSubjectsText}
                  isDisabled={current.status !== 'pending'}
                />
                <TextInput
                  label="职称"
                  value={title}
                  onChange={setTitle}
                  isDisabled={current.status !== 'pending'}
                />
                <TextArea
                  label="简介"
                  value={intro}
                  onChange={setIntro}
                  rows={4}
                  isDisabled={current.status !== 'pending'}
                />
                {current.existingUserAccount ? (
                  <Text type="supporting">
                    通过后将新建独立教师账号（登录名
                    t+手机号），原用户端账号保留；教师端与用户端用手机号登录时会按入口区分。
                  </Text>
                ) : null}
                {current.status === 'rejected' && current.rejectReason ? (
                  <Text type="supporting" style={{ color: 'var(--color-error)' }}>
                    拒绝原因：{current.rejectReason}
                  </Text>
                ) : null}
                {current.status === 'approved' && current.approvedUserName ? (
                  <Text type="body">
                    教师端登录名：<strong>{current.approvedUserName}</strong>
                  </Text>
                ) : null}
                <Stack direction="horizontal" gap={2} justify="end">
                  <Button label="关闭" variant="secondary" onClick={() => setDetailOpen(false)} />
                  {current.status === 'pending' ? (
                    <>
                      <Button
                        label="保存修改"
                        variant="secondary"
                        isLoading={save.isPending}
                        isDisabled={save.isPending}
                        onClick={() => save.mutate()}
                      />
                      <Button
                        label="拒绝"
                        variant="destructive"
                        onClick={() => {
                          setRejectTarget(current);
                          setRejectReason('');
                        }}
                      />
                      <Button
                        label="通过并建档"
                        variant="primary"
                        onClick={() => setApproveTarget(current)}
                      />
                    </>
                  ) : null}
                </Stack>
              </>
            ) : null}
          </Stack>
        </Card>
      </Dialog>

      <Dialog
        isOpen={approveTarget != null}
        onOpenChange={(open) => !open && setApproveTarget(null)}
      >
        <Card padding={5} style={{ minWidth: 420, maxWidth: 560 }}>
          <Stack gap={3}>
            <Text type="large">通过该教师申请？</Text>
            <Text type="body">
              {approveTarget?.realName} · {approveTarget?.phone}
            </Text>
            {approveTarget?.existingUserAccount ? (
              <Text type="supporting">
                该手机号已有用户端账号；通过后会新建独立教师账号，原用户端账号保留。
              </Text>
            ) : null}
            <Text type="supporting">
              通过后生成教师登录名（t+手机号）和 qhxh_teacher 档案，教师端即可登录。
            </Text>
            <Stack direction="horizontal" gap={2} justify="end">
              <Button label="取消" variant="secondary" onClick={() => setApproveTarget(null)} />
              <Button
                label="确认通过"
                variant="primary"
                isLoading={approve.isPending}
                isDisabled={approve.isPending}
                onClick={() => approveTarget && approve.mutate(approveTarget.id)}
              />
            </Stack>
          </Stack>
        </Card>
      </Dialog>

      <Dialog isOpen={rejectTarget != null} onOpenChange={(open) => !open && setRejectTarget(null)}>
        <Card padding={5} style={{ minWidth: 420, maxWidth: 560 }}>
          <Stack gap={3}>
            <Text type="large">拒绝该教师申请？</Text>
            <Text type="body">
              {rejectTarget?.realName} · {rejectTarget?.phone}
            </Text>
            <TextArea
              label="拒绝原因"
              value={rejectReason}
              onChange={setRejectReason}
              rows={3}
              placeholder="必填，1-500 字"
            />
            <Stack direction="horizontal" gap={2} justify="end">
              <Button label="取消" variant="secondary" onClick={() => setRejectTarget(null)} />
              <Button
                label="确认拒绝"
                variant="destructive"
                isLoading={reject.isPending}
                isDisabled={reject.isPending || rejectReason.trim().length === 0}
                onClick={() =>
                  rejectTarget &&
                  reject.mutate({ id: rejectTarget.id, reason: rejectReason.trim() })
                }
              />
            </Stack>
          </Stack>
        </Card>
      </Dialog>
    </Stack>
  );
}
