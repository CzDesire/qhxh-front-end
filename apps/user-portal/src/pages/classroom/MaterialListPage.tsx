import { Link } from 'react-router-dom';
import { EmptyState, Text, Thinking } from '@qhxh/ui';
import { useMyClassMaterials } from '../../features/classroom/hooks';

export default function ClassMaterialListPage() {
  const { data, isLoading } = useMyClassMaterials();
  const rows = data || [];

  if (isLoading) return <Thinking variant="page" label="加载中…" />;
  if (!rows.length) {
    return <EmptyState title="还没有课堂资料" description="老师发给你的讲义、习题会显示在这里" />;
  }

  return (
    <div>
      {rows.map((item) => (
        <Link key={item.id} to={`/classroom/materials/${item.id}`} className="classroom-card">
          <Text type="body" weight="semibold">
            {item.title}
          </Text>
          <div className="classroom-meta">
            {item.teacherName || '老师'}
            {item.subject ? ` · ${item.subject}` : ''}
            {item.files?.length ? ` · ${item.files.length} 个文件` : ''}
          </div>
        </Link>
      ))}
    </div>
  );
}
