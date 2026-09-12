import { useState } from 'react';
import { EmptyState, Stack, Thinking } from '@qhxh/ui';
import { PageHeader } from '../../features/teacher/components/PageHeader';
import { SprintInboxCard } from '../../features/teacher/components/sprint/SprintInboxCard';
import { SprintStatusTabs } from '../../features/teacher/components/sprint/SprintStatusTabs';
import { useSprintList } from '../../features/teacher/hooks/useSprint';
import '../../features/teacher/components/sprint/sprint.css';

export default function SprintListPage() {
  const [status, setStatus] = useState('');
  const list = useSprintList({ status: status || undefined, pageNum: 1, pageSize: 20 });
  const rows = list.data?.rows ?? [];

  const emptyTitle =
    status === '' || status === 'pending_teacher' ? '没有待处理的卷' : '这个状态下没有任务';

  return (
    <Stack gap={4} padding={0}>
      <PageHeader title="满绩冲刺" description="学员交给你的卷。下载原件，把答案绑回同一条任务。" />
      <SprintStatusTabs value={status} onChange={setStatus} />
      {list.isLoading ? (
        <Thinking label="加载中…" />
      ) : rows.length === 0 ? (
        <EmptyState title={emptyTitle} />
      ) : (
        <Stack gap={3}>
          {rows.map((row) => (
            <SprintInboxCard key={row.id} task={row} />
          ))}
        </Stack>
      )}
    </Stack>
  );
}
