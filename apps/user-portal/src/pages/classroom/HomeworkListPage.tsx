import { Link } from 'react-router-dom';
import { Badge, EmptyState, Text, Thinking } from '@qhxh/ui';
import { useMyHomeworks } from '../../features/classroom/hooks';

function submissionLabel(status?: string | null) {
  if (!status) return { label: '待提交', variant: 'warning' as const };
  if (status === 'graded') return { label: '已批改', variant: 'success' as const };
  if (status === 'submitted') return { label: '已提交', variant: 'info' as const };
  return { label: status, variant: 'neutral' as const };
}

export default function ClassroomHomeworkListPage() {
  const { data, isLoading } = useMyHomeworks();
  const rows = data || [];

  if (isLoading) return <Thinking variant="page" label="加载中…" />;
  if (!rows.length) {
    return <EmptyState title="还没有作业" description="老师布置后会出现在这里" />;
  }

  return (
    <div>
      {rows.map((item) => {
        const badge = submissionLabel(item.submission?.status);
        return (
          <Link key={item.id} to={`/classroom/homework/${item.id}`} className="classroom-card">
            <Text type="body" weight="semibold">
              {item.title}
            </Text>
            <div
              className="classroom-meta"
              style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6 }}
            >
              <Badge label={badge.label} variant={badge.variant} />
              <span>
                {item.teacherName || '老师'}
                {item.dueAt ? ` · 截止 ${item.dueAt.replace('T', ' ').slice(0, 16)}` : ''}
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
