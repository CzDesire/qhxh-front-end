import { useNavigate } from 'react-router-dom';
import { Badge, Button, EmptyState, Heading, Stack, Text, Thinking } from '@qhxh/ui';
import type { SprintTaskStatus } from '@qhxh/types';
import { useSprintTasks } from '../../features/sprint/hooks/useSprintTasks';

const STATUS_LABEL: Record<SprintTaskStatus, string> = {
  pending_teacher: '待教师处理',
  in_progress: '教师处理中',
  answered: '已有答案',
  cancelled: '已取消',
};

const STATUS_COLOR: Record<SprintTaskStatus, string> = {
  pending_teacher: 'var(--geist-gray-700, #666)',
  in_progress: 'var(--geist-amber-700)',
  answered: 'var(--geist-green-700)',
  cancelled: 'var(--geist-gray-500, #888)',
};

export default function SprintListPage() {
  const navigate = useNavigate();
  const list = useSprintTasks({ pageNum: 1, pageSize: 20 });
  const rows = list.data?.rows ?? [];

  return (
    <Stack
      gap={5}
      style={{ maxWidth: 960, margin: '0 auto', padding: 'var(--spacing-8) var(--spacing-6)' }}
    >
      <Stack direction="horizontal" justify="between" vAlign="center">
        <Stack gap={2}>
          <Heading level={1} style={{ fontSize: 'clamp(24px, 3vw, 32px)' }}>
            满绩冲刺
          </Heading>
          <Text type="body" color="secondary">
            上传作业并指定老师，完成后在此查看绑定答案
          </Text>
        </Stack>
        <Button label="上传作业" onClick={() => navigate('/sprint/new')} />
      </Stack>

      {list.isLoading ? (
        <Thinking label="加载中…" />
      ) : rows.length === 0 ? (
        <EmptyState
          title="还没有冲刺任务"
          description="上传一份作业，并选择老师"
          actions={<Button label="上传作业" onClick={() => navigate('/sprint/new')} />}
        />
      ) : (
        <Stack gap={3}>
          {rows.map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={() => navigate(`/sprint/${row.id}`)}
              style={{
                textAlign: 'left',
                padding: 'var(--spacing-4)',
                border: '1px solid var(--color-border)',
                borderRadius: 12,
                background: 'var(--color-background-100, #fff)',
                cursor: 'pointer',
              }}
            >
              <Stack gap={2}>
                <Stack direction="horizontal" justify="between" vAlign="center">
                  <Text type="large">{row.title}</Text>
                  <Badge label={STATUS_LABEL[row.status] || row.status} />
                </Stack>
                <Text type="supporting" style={{ color: STATUS_COLOR[row.status] }}>
                  {row.teacherName || '教师'} · {row.createdAt}
                </Text>
              </Stack>
            </button>
          ))}
        </Stack>
      )}
    </Stack>
  );
}
