import { Link } from 'react-router-dom';
import { Text, Thinking } from '@qhxh/ui';
import { useMyHomeworks } from '../../features/classroom/hooks';

function submissionLabel(status?: string | null) {
  if (!status) return '待提交';
  if (status === 'graded') return '已批改';
  if (status === 'submitted') return '已提交';
  return status;
}

export default function ClassroomHomeworkListPage() {
  const { data, isLoading } = useMyHomeworks();
  const rows = data || [];

  if (isLoading) return <Thinking variant="page" label="加载中…" />;
  if (!rows.length) {
    return (
      <div className="shell-empty classroom-empty">
        <div className="shell-kicker">
          <i /> 作业
        </div>
        <h2>还没有作业</h2>
        <p>老师布置后会出现在这里。</p>
      </div>
    );
  }

  return (
    <div>
      {rows.map((item) => (
        <Link key={item.id} to={`/classroom/homework/${item.id}`} className="classroom-card">
          <Text type="body" weight="semibold">
            {item.title}
          </Text>
          <div
            className="classroom-meta"
            style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6 }}
          >
            <span className="classroom-mark">{submissionLabel(item.submission?.status)}</span>
            <span>
              {item.teacherName || '老师'}
              {item.dueAt ? ` · 截止 ${item.dueAt.replace('T', ' ').slice(0, 16)}` : ''}
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
