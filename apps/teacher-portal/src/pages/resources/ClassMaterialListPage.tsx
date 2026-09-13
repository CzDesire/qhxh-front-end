import ResourceListPage from './ResourceListPage';

export default function ClassMaterialListPage() {
  return (
    <ResourceListPage
      kind="material"
      title="课堂资料"
      description="发给指定学员的讲义 / 习题，与公开教辅资料不是同一份"
      basePath="/class-materials"
    />
  );
}
