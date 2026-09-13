import { Link } from 'react-router-dom';
import { Text, Thinking } from '@qhxh/ui';
import { useMyLessonPlans } from '../../features/classroom/hooks';

export default function LessonPlanListPage() {
  const { data, isLoading } = useMyLessonPlans();
  const rows = data || [];

  if (isLoading) return <Thinking variant="page" label="加载中…" />;
  if (!rows.length) {
    return (
      <div className="shell-empty classroom-empty">
        <div className="shell-kicker">
          <i /> 教案
        </div>
        <h2>还没有教案</h2>
        <p>老师发布后会出现在这里。</p>
      </div>
    );
  }

  return (
    <div>
      {rows.map((item) => (
        <Link key={item.id} to={`/classroom/lesson-plans/${item.id}`} className="classroom-card">
          <Text type="body" weight="semibold">
            {item.title}
          </Text>
          <div className="classroom-meta">
            {item.teacherName || '老师'}
            {item.subject ? ` · ${item.subject}` : ''}
            {item.files?.length ? ` · ${item.files.length} 个附件` : ''}
          </div>
        </Link>
      ))}
    </div>
  );
}
