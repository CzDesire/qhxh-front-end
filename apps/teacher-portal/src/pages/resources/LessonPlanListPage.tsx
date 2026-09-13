import ResourceListPage from './ResourceListPage';

export default function LessonPlanListPage() {
  return (
    <ResourceListPage
      kind="lesson_plan"
      title="教案"
      description="写给学员看的教案，发布后出现在用户端「我的课堂」"
      basePath="/lesson-plans"
    />
  );
}
