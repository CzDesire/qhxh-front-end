import { useState } from 'react';
import { EmptyState, Thinking } from '@qhxh/ui';
import { useSprintTasks } from '../../features/sprint/hooks/useSprintTasks';
import { SprintEmpty } from '../../features/sprint/components/SprintEmpty';
import { SprintHero } from '../../features/sprint/components/SprintHero';
import { SprintStatusTabs } from '../../features/sprint/components/SprintStatusTabs';
import { SprintTaskCard } from '../../features/sprint/components/SprintTaskCard';
import '../../features/sprint/sprint.css';

export default function SprintListPage() {
  const [status, setStatus] = useState('');
  const list = useSprintTasks({
    status: status || undefined,
    pageNum: 1,
    pageSize: 20,
  });
  const rows = list.data?.rows ?? [];

  return (
    <div className="sprint-page">
      <SprintHero />
      <div className="sprint-shell">
        <SprintStatusTabs value={status} onChange={setStatus} />
        <div style={{ marginTop: 20 }}>
          {list.isLoading ? (
            <Thinking label="加载中…" />
          ) : rows.length === 0 ? (
            status ? (
              <EmptyState title="这个状态下没有任务" />
            ) : (
              <SprintEmpty />
            )
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {rows.map((row) => (
                <SprintTaskCard key={row.id} task={row} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
