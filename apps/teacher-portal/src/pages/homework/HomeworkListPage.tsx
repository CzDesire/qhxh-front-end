import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Dialog,
  EmptyState,
  Selector,
  Stack,
  Table,
  Text,
  TextInput,
} from '@qhxh/ui';
import { Plus, Search } from 'lucide-react';
import { proportional, pixel } from '@astryxdesign/core';
import type { TableColumn } from '@astryxdesign/core';
import type { HomeworkDto, HomeworkStatus } from '@qhxh/types';
import { PageHeader } from '../../features/teacher/components/PageHeader';
import {
  useHomeworkList,
  useHomeworkMutations,
} from '../../features/teacher/hooks/useHomework';
import {
  HOMEWORK_STATUS_LABEL,
  HOMEWORK_STATUS_VARIANT,
  formatDueAt,
} from '../../features/teacher/utils/format';

type Row = HomeworkDto & Record<string, unknown>;

const STATUS_OPTIONS = ['全部', '已发布', '草稿', '已截止'] as const;
const STATUS_VALUE: Record<(typeof STATUS_OPTIONS)[number], string> = {
  全部: 'all',
  已发布: 'published',
  草稿: 'draft',
  已截止: 'expired',
};
const STATUS_LABEL: Record<string, (typeof STATUS_OPTIONS)[number]> = {
  all: '全部',
  published: '已发布',
  draft: '草稿',
  expired: '已截止',
};

export default function HomeworkListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [deleting, setDeleting] = useState<HomeworkDto | null>(null);
  const { data, isLoading } = useHomeworkList({
    search: search || undefined,
    status: status === 'all' ? undefined : status,
  });
  const { remove } = useHomeworkMutations();

  const rows = (data?.rows || []) as Row[];

  const columns: TableColumn<Row>[] = [
    {
      key: 'title',
      header: '标题',
      width: proportional(1.4),
      renderCell: (row) => (
        <button
          type="button"
          onClick={() => navigate(`/homework/${row.id}/submissions`)}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            color: 'inherit',
            cursor: 'pointer',
            font: 'inherit',
            textAlign: 'left',
            textDecoration: 'underline',
          }}
        >
          {row.title}
        </button>
      ),
    },
    {
      key: 'subject',
      header: '科目',
      width: proportional(0.8),
      renderCell: (row) => row.subject || '-',
    },
    {
      key: 'status',
      header: '状态',
      width: proportional(0.8),
      renderCell: (row) => {
        const st = row.status as HomeworkStatus;
        return (
          <Badge label={HOMEWORK_STATUS_LABEL[st]} variant={HOMEWORK_STATUS_VARIANT[st]} />
        );
      },
    },
    {
      key: 'dueAt',
      header: '截止时间',
      width: proportional(1.2),
      renderCell: (row) => formatDueAt(row.dueAt),
    },
    {
      key: 'submissions',
      header: '提交 已交/应交',
      width: proportional(1),
      renderCell: (row) => `${row.submissionCount}/${row.assignedStudentCount}`,
    },
    {
      key: 'graded',
      header: '已批改',
      width: proportional(0.7),
      renderCell: (row) => row.gradedCount,
    },
    {
      key: 'actions',
      header: '操作',
      width: pixel(220),
      renderCell: (row) => (
        <Stack direction="horizontal" gap={1}>
          <Button
            label="查看提交"
            size="sm"
            variant="ghost"
            onClick={() => navigate(`/homework/${row.id}/submissions`)}
          />
          <Button
            label="编辑"
            size="sm"
            variant="ghost"
            onClick={() => navigate(`/homework/${row.id}/edit`)}
          />
          <Button
            label="删除"
            size="sm"
            variant="ghost"
            onClick={() => setDeleting(row)}
          />
        </Stack>
      ),
    },
  ];

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="作业"
        description="发布与管理作业，查看提交进度"
        createLabel="新建作业"
        onCreate={() => navigate('/homework/new')}
      />

      <Stack direction="horizontal" gap={3} vAlign="center" wrap="wrap">
        <TextInput
          label="搜索"
          isLabelHidden
          placeholder="搜索作业标题或科目"
          value={search}
          onChange={setSearch}
          startIcon={<Search size={16} />}
          style={{ maxWidth: 320 }}
        />
        <Selector
          label="状态"
          isLabelHidden
          options={[...STATUS_OPTIONS]}
          value={STATUS_LABEL[status] || '全部'}
          onChange={(label) => setStatus(STATUS_VALUE[label as keyof typeof STATUS_VALUE] || 'all')}
        />
      </Stack>

      <div
        style={{
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--color-background-100)',
        }}
      >
        <Table
          data={rows}
          columns={columns}
          idKey="id"
          emptyState={
            isLoading ? (
              <EmptyState title="Thinking · 深度思考中" isCompact />
            ) : (
              <EmptyState
                title="暂无作业"
                description="点击下方按钮发布第一份作业"
                isCompact
                actions={
                  <Button
                    label="新建作业"
                    icon={<Plus size={16} />}
                    onClick={() => navigate('/homework/new')}
                  />
                }
              />
            )
          }
        />
      </div>

      <Dialog
        isOpen={deleting !== null}
        onOpenChange={() => setDeleting(null)}
        purpose="info"
      >
        <Stack gap={4} padding={4}>
          <Stack gap={1}>
            <Text type="large">确认删除</Text>
            <Text type="supporting">
              {deleting && deleting.submissionCount > 0
                ? '将删除全部提交记录，该操作不可撤销。'
                : '该操作不可撤销，是否继续？'}
            </Text>
          </Stack>
          <Stack direction="horizontal" gap={2} justify="end">
            <Button label="取消" variant="secondary" onClick={() => setDeleting(null)} />
            <Button
              label="删除"
              variant="destructive"
              isLoading={remove.isPending}
              onClick={async () => {
                if (deleting) {
                  await remove.mutateAsync(deleting.id);
                  setDeleting(null);
                }
              }}
            />
          </Stack>
        </Stack>
      </Dialog>
    </Stack>
  );
}
