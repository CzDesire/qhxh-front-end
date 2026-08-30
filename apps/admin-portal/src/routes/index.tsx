import { Suspense, lazy, type ComponentType, useMemo } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { ProtectedRoute } from '@qhxh/auth';
import { Thinking } from '@qhxh/ui';
import { AuthLayout } from '../layouts/AuthLayout';
import { AdminLayout } from '../layouts/AdminLayout';

const LoginPage = lazy(() => import('../pages/LoginPage'));
const DashboardPage = lazy(() => import('../pages/DashboardPage'));
const CarouselListPage = lazy(() => import('../pages/carousel/CarouselListPage'));
const CarouselFormPage = lazy(() => import('../pages/carousel/CarouselFormPage'));
const PeopleTeacherListPage = lazy(() => import('../pages/people/TeacherListPage'));
const PeopleTeacherFormPage = lazy(() => import('../pages/people/TeacherFormPage'));
const PeopleStudentListPage = lazy(() => import('../pages/people/StudentListPage'));
const PeopleStudentFormPage = lazy(() => import('../pages/people/StudentFormPage'));
const PeopleBindingListPage = lazy(() => import('../pages/people/BindingListPage'));
const TestimonialListPage = lazy(() => import('../pages/testimonials/TestimonialListPage'));
const TestimonialFormPage = lazy(() => import('../pages/testimonials/TestimonialFormPage'));
const CourseListPage = lazy(() => import('../pages/courses/CourseListPage'));
const CourseFormPage = lazy(() => import('../pages/courses/CourseFormPage'));
const CollectionListPage = lazy(() => import('../pages/collections/CollectionListPage'));
const CollectionFormPage = lazy(() => import('../pages/collections/CollectionFormPage'));
const MaterialListPage = lazy(() => import('../pages/materials/MaterialListPage'));
const MaterialFormPage = lazy(() => import('../pages/materials/MaterialFormPage'));
const ScoreBoardListPage = lazy(() => import('../pages/scoreBoard/ScoreBoardListPage'));
const ScoreBoardFormPage = lazy(() => import('../pages/scoreBoard/ScoreBoardFormPage'));
const IeltsSetListPage = lazy(() => import('../pages/ieltsSets/IeltsSetListPage'));
const IeltsSetDetailPage = lazy(() => import('../pages/ieltsSets/IeltsSetDetailPage'));
const AlevelPaperListPage = lazy(() => import('../pages/alevelPapers/AlevelPaperListPage'));
const AlevelPaperFormPage = lazy(() => import('../pages/alevelPapers/AlevelPaperFormPage'));
const AlevelPaperBatchImportPage = lazy(
  () => import('../pages/alevelPapers/AlevelPaperBatchImportPage'),
);
const AlevelQuestionEditorPage = lazy(
  () => import('../pages/alevelPapers/AlevelQuestionEditorPage'),
);
const JijingListPage = lazy(() => import('../pages/jijing/JijingListPage'));
const JijingFormPage = lazy(() => import('../pages/jijing/JijingFormPage'));
const WordBookListPage = lazy(() => import('../pages/wordBooks/WordBookListPage'));
const WordBookDetailPage = lazy(() => import('../pages/wordBooks/WordBookDetailPage'));
const AiTopicListPage = lazy(() => import('../pages/aiTopics/AiTopicListPage'));
const UserListPage = lazy(() => import('../pages/users/UserListPage'));
const UserDetailPage = lazy(() => import('../pages/users/UserDetailPage'));
const ScheduleListPage = lazy(() => import('../pages/schedule/ScheduleListPage'));
const ScheduleBookPage = lazy(() => import('../pages/schedule/ScheduleBookPage'));
const ScheduleDetailPage = lazy(() => import('../pages/schedule/ScheduleDetailPage'));
const SubjectsPage = lazy(() => import('../pages/system/SubjectsPage'));
const KnowledgePointsPage = lazy(() => import('../pages/system/KnowledgePointsPage'));
const GlobalParamsPage = lazy(() => import('../pages/system/GlobalParamsPage'));
const LogsPage = lazy(() => import('../pages/system/LogsPage'));

function lazyPage(Page: ComponentType) {
  return (
    <Suspense fallback={<Thinking variant="page" />}>
      <Page />
    </Suspense>
  );
}

export function AppRouter() {
  const router = useMemo(
    () =>
      createBrowserRouter([
        {
          path: '/login',
          element: (
            <AuthLayout>
              <Suspense fallback={<Thinking variant="page" />}>
                <LoginPage />
              </Suspense>
            </AuthLayout>
          ),
        },
        {
          element: <ProtectedRoute />,
          children: [
            {
              element: <AdminLayout />,
              children: [
                { path: '/', element: lazyPage(DashboardPage) },
                // 内容管理
                { path: '/content/carousel', element: lazyPage(CarouselListPage) },
                { path: '/content/carousel/new', element: lazyPage(CarouselFormPage) },
                { path: '/content/carousel/:id/edit', element: lazyPage(CarouselFormPage) },
                // 旧名师内容入口：重定向到人员管理
                { path: '/content/teachers', element: lazyPage(PeopleTeacherListPage) },
                { path: '/content/teachers/new', element: lazyPage(PeopleTeacherFormPage) },
                { path: '/content/teachers/:id/edit', element: lazyPage(PeopleTeacherFormPage) },
                // 人员管理
                { path: '/people/teachers', element: lazyPage(PeopleTeacherListPage) },
                { path: '/people/teachers/new', element: lazyPage(PeopleTeacherFormPage) },
                { path: '/people/teachers/:userId', element: lazyPage(PeopleTeacherFormPage) },
                { path: '/people/students', element: lazyPage(PeopleStudentListPage) },
                { path: '/people/students/new', element: lazyPage(PeopleStudentFormPage) },
                { path: '/people/students/:userId', element: lazyPage(PeopleStudentFormPage) },
                { path: '/people/bindings', element: lazyPage(PeopleBindingListPage) },
                { path: '/content/testimonials', element: lazyPage(TestimonialListPage) },
                { path: '/content/testimonials/new', element: lazyPage(TestimonialFormPage) },
                { path: '/content/testimonials/:id/edit', element: lazyPage(TestimonialFormPage) },
                { path: '/content/courses', element: lazyPage(CourseListPage) },
                { path: '/content/courses/new', element: lazyPage(CourseFormPage) },
                { path: '/content/courses/:id/edit', element: lazyPage(CourseFormPage) },
                { path: '/content/collections', element: lazyPage(CollectionListPage) },
                { path: '/content/collections/new', element: lazyPage(CollectionFormPage) },
                { path: '/content/collections/:id/edit', element: lazyPage(CollectionFormPage) },
                { path: '/content/materials', element: lazyPage(MaterialListPage) },
                { path: '/content/materials/new', element: lazyPage(MaterialFormPage) },
                { path: '/content/materials/:id/edit', element: lazyPage(MaterialFormPage) },
                { path: '/content/score-board', element: lazyPage(ScoreBoardListPage) },
                { path: '/content/score-board/new', element: lazyPage(ScoreBoardFormPage) },
                { path: '/content/score-board/:id/edit', element: lazyPage(ScoreBoardFormPage) },
                { path: '/content/ielts-sets', element: lazyPage(IeltsSetListPage) },
                { path: '/content/ielts-sets/new', element: lazyPage(IeltsSetDetailPage) },
                { path: '/content/ielts-sets/:setId', element: lazyPage(IeltsSetDetailPage) },
                { path: '/content/alevel-papers', element: lazyPage(AlevelPaperListPage) },
                { path: '/content/alevel-papers/new', element: lazyPage(AlevelPaperFormPage) },
                {
                  path: '/content/alevel-papers/batch-import',
                  element: lazyPage(AlevelPaperBatchImportPage),
                },
                {
                  path: '/content/alevel-papers/:id/questions',
                  element: lazyPage(AlevelQuestionEditorPage),
                },
                { path: '/content/alevel-papers/:id', element: lazyPage(AlevelPaperFormPage) },
                { path: '/content/jijing', element: lazyPage(JijingListPage) },
                { path: '/content/jijing/new', element: lazyPage(JijingFormPage) },
                { path: '/content/jijing/:id/edit', element: lazyPage(JijingFormPage) },
                { path: '/content/word-books', element: lazyPage(WordBookListPage) },
                { path: '/content/word-books/new', element: lazyPage(WordBookDetailPage) },
                { path: '/content/word-books/:id', element: lazyPage(WordBookDetailPage) },
                { path: '/content/ai-topics', element: lazyPage(AiTopicListPage) },
                // 用户
                { path: '/users/list', element: lazyPage(UserListPage) },
                { path: '/users/:id', element: lazyPage(UserDetailPage) },
                // 排课
                { path: '/schedule/list', element: lazyPage(ScheduleListPage) },
                { path: '/schedule/book', element: lazyPage(ScheduleBookPage) },
                { path: '/schedule/:id', element: lazyPage(ScheduleDetailPage) },
                // 系统
                { path: '/system/subjects', element: lazyPage(SubjectsPage) },
                { path: '/system/knowledge-points', element: lazyPage(KnowledgePointsPage) },
                { path: '/system/global-params', element: lazyPage(GlobalParamsPage) },
                { path: '/system/logs', element: lazyPage(LogsPage) },
              ],
            },
          ],
        },
      ]),
    [],
  );

  return <RouterProvider router={router} />;
}
