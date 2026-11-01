import { Suspense, type ComponentType, useMemo } from 'react';
import {
  Navigate,
  createBrowserRouter,
  generatePath,
  RouterProvider,
  useLocation,
  useParams,
} from 'react-router-dom';
import { ProtectedRoute, RoleRoute, RouteErrorFallback, lazyWithRetry } from '@qhxh/auth';
import { Thinking } from '@qhxh/ui';
import { AuthLayout } from '../layouts/AuthLayout';
import { AdminLayout } from '../layouts/AdminLayout';
import { contentPaths } from './contentPaths';

const LoginPage = lazyWithRetry(() => import('../pages/LoginPage'));
const DashboardPage = lazyWithRetry(() => import('../pages/DashboardPage'));
const CarouselListPage = lazyWithRetry(() => import('../pages/carousel/CarouselListPage'));
const CarouselFormPage = lazyWithRetry(() => import('../pages/carousel/CarouselFormPage'));
const HomeConsultPage = lazyWithRetry(() => import('../pages/homeConsult/HomeConsultPage'));
const PeopleTeacherListPage = lazyWithRetry(() => import('../pages/people/TeacherListPage'));
const PeopleTeacherFormPage = lazyWithRetry(() => import('../pages/people/TeacherFormPage'));
const TeacherApplicationListPage = lazyWithRetry(
  () => import('../pages/people/TeacherApplicationListPage'),
);
const ForbiddenPage = lazyWithRetry(() => import('../pages/ForbiddenPage'));
const PeopleStudentListPage = lazyWithRetry(() => import('../pages/people/StudentListPage'));
const PeopleStudentFormPage = lazyWithRetry(() => import('../pages/people/StudentFormPage'));
const StudentIeltsPage = lazyWithRetry(() => import('../pages/people/StudentIeltsPage'));
const ExamPreviewPage = lazyWithRetry(() => import('../pages/ieltsSets/ExamPreviewPage'));
const PeopleBindingListPage = lazyWithRetry(() => import('../pages/people/BindingListPage'));
const TestimonialListPage = lazyWithRetry(
  () => import('../pages/testimonials/TestimonialListPage'),
);
const TestimonialFormPage = lazyWithRetry(
  () => import('../pages/testimonials/TestimonialFormPage'),
);
const CourseListPage = lazyWithRetry(() => import('../pages/courses/CourseListPage'));
const CourseFormPage = lazyWithRetry(() => import('../pages/courses/CourseFormPage'));
const CollectionFormPage = lazyWithRetry(() => import('../pages/collections/CollectionFormPage'));
const MaterialListPage = lazyWithRetry(() => import('../pages/materials/MaterialListPage'));
const MaterialFormPage = lazyWithRetry(() => import('../pages/materials/MaterialFormPage'));
const IeltsSetListPage = lazyWithRetry(() => import('../pages/ieltsSets/IeltsSetListPage'));
const IeltsSetDetailPage = lazyWithRetry(() => import('../pages/ieltsSets/IeltsSetDetailPage'));
const SpeakingQueuePage = lazyWithRetry(() => import('../pages/ieltsSpeaking/SpeakingQueuePage'));
const AlevelPaperListPage = lazyWithRetry(
  () => import('../pages/alevelPapers/AlevelPaperListPage'),
);
const AlevelPaperFormPage = lazyWithRetry(
  () => import('../pages/alevelPapers/AlevelPaperFormPage'),
);
const AlevelPaperBatchImportPage = lazyWithRetry(
  () => import('../pages/alevelPapers/AlevelPaperBatchImportPage'),
);
const AlevelQuestionEditorPage = lazyWithRetry(
  () => import('../pages/alevelPapers/AlevelQuestionEditorPage'),
);
const JijingListPage = lazyWithRetry(() => import('../pages/jijing/JijingListPage'));
const JijingFormPage = lazyWithRetry(() => import('../pages/jijing/JijingFormPage'));
const WordBookListPage = lazyWithRetry(() => import('../pages/wordBooks/WordBookListPage'));
const WordBookDetailPage = lazyWithRetry(() => import('../pages/wordBooks/WordBookDetailPage'));
const AiTopicListPage = lazyWithRetry(() => import('../pages/aiTopics/AiTopicListPage'));
const UserListPage = lazyWithRetry(() => import('../pages/users/UserListPage'));
const UserDetailPage = lazyWithRetry(() => import('../pages/users/UserDetailPage'));
const ScheduleListPage = lazyWithRetry(() => import('../pages/schedule/ScheduleListPage'));
const ScheduleBookPage = lazyWithRetry(() => import('../pages/schedule/ScheduleBookPage'));
const ScheduleCalendarPage = lazyWithRetry(() => import('../pages/schedule/ScheduleCalendarPage'));
const ScheduleDetailPage = lazyWithRetry(() => import('../pages/schedule/ScheduleDetailPage'));
const KnowledgePointsPage = lazyWithRetry(() => import('../pages/system/KnowledgePointsPage'));
const GlobalParamsPage = lazyWithRetry(() => import('../pages/system/GlobalParamsPage'));
const LogsPage = lazyWithRetry(() => import('../pages/system/LogsPage'));

function lazyPage(Page: ComponentType) {
  return (
    <Suspense fallback={<Thinking variant="page" />}>
      <Page />
    </Suspense>
  );
}

function RedirectTo({ to }: { to: string }) {
  const params = useParams();
  const location = useLocation();
  return <Navigate to={{ pathname: generatePath(to, params), search: location.search }} replace />;
}

export function AppRouter() {
  const router = useMemo(
    () =>
      createBrowserRouter([
        {
          errorElement: <RouteErrorFallback />,
          children: [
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
              path: '/403',
              element: (
                <Suspense fallback={<Thinking variant="page" />}>
                  <ForbiddenPage />
                </Suspense>
              ),
            },
            {
              element: <ProtectedRoute />,
              children: [
                {
                  element: (
                    <RoleRoute roles={['admin']} loadingFallback={<Thinking variant="page" />} />
                  ),
                  children: [
                    {
                      element: <AdminLayout />,
                      children: [
                        { path: '/', element: lazyPage(DashboardPage) },
                        // —— 用户端 · 首页 ——
                        { path: contentPaths.homeHero, element: lazyPage(CarouselListPage) },
                        { path: contentPaths.homeHeroNew, element: lazyPage(CarouselFormPage) },
                        {
                          path: '/content/home/hero/:id/edit',
                          element: lazyPage(CarouselFormPage),
                        },
                        { path: contentPaths.homeConsult, element: lazyPage(HomeConsultPage) },
                        {
                          path: '/content/carousel',
                          element: <Navigate to={contentPaths.homeHero} replace />,
                        },
                        {
                          path: '/content/carousel/new',
                          element: <Navigate to={contentPaths.homeHeroNew} replace />,
                        },
                        {
                          path: '/content/carousel/:id/edit',
                          element: <RedirectTo to="/content/home/hero/:id/edit" />,
                        },
                        // 旧名师内容入口 → 人员管理
                        {
                          path: '/content/teachers',
                          element: <Navigate to="/people/teachers" replace />,
                        },
                        {
                          path: '/content/teachers/new',
                          element: <Navigate to="/people/teachers/new" replace />,
                        },
                        {
                          path: '/content/teachers/:id/edit',
                          element: <RedirectTo to="/people/teachers/:id" />,
                        },
                        // 人员管理
                        { path: '/people/teachers', element: lazyPage(PeopleTeacherListPage) },
                        { path: '/people/teachers/new', element: lazyPage(PeopleTeacherFormPage) },
                        {
                          path: '/people/teachers/:userId',
                          element: lazyPage(PeopleTeacherFormPage),
                        },
                        {
                          path: '/people/teacher-applications',
                          element: lazyPage(TeacherApplicationListPage),
                        },
                        { path: '/people/students', element: lazyPage(PeopleStudentListPage) },
                        { path: '/people/students/new', element: lazyPage(PeopleStudentFormPage) },
                        {
                          path: '/people/students/:userId',
                          element: lazyPage(PeopleStudentFormPage),
                        },
                        {
                          path: '/people/students/:userId/ielts',
                          element: lazyPage(StudentIeltsPage),
                        },
                        {
                          path: '/students/:userId/ielts',
                          element: <RedirectTo to="/people/students/:userId/ielts" />,
                        },
                        { path: '/people/bindings', element: lazyPage(PeopleBindingListPage) },
                        // 学员评价：现网首页已不消费，路由保留、侧栏隐藏
                        { path: '/content/testimonials', element: lazyPage(TestimonialListPage) },
                        {
                          path: '/content/testimonials/new',
                          element: lazyPage(TestimonialFormPage),
                        },
                        {
                          path: '/content/testimonials/:id/edit',
                          element: lazyPage(TestimonialFormPage),
                        },
                        // —— 用户端 · 课程中心 ——
                        { path: contentPaths.courses, element: lazyPage(CourseListPage) },
                        { path: contentPaths.courseVideosNew, element: lazyPage(CourseFormPage) },
                        {
                          path: '/content/courses/videos/:id/edit',
                          element: lazyPage(CourseFormPage),
                        },
                        {
                          path: '/content/courses/videos',
                          element: <Navigate to={contentPaths.courses} replace />,
                        },
                        {
                          path: contentPaths.collectionsNew,
                          element: lazyPage(CollectionFormPage),
                        },
                        {
                          path: '/content/courses/collections/:id/edit',
                          element: lazyPage(CollectionFormPage),
                        },
                        {
                          path: '/content/courses/collections',
                          element: <Navigate to={contentPaths.courses} replace />,
                        },
                        { path: contentPaths.materials, element: lazyPage(MaterialListPage) },
                        { path: contentPaths.materialsNew, element: lazyPage(MaterialFormPage) },
                        {
                          path: '/content/courses/materials/:id/edit',
                          element: lazyPage(MaterialFormPage),
                        },
                        {
                          path: '/content/courses/new',
                          element: <Navigate to={contentPaths.courseVideosNew} replace />,
                        },
                        {
                          path: '/content/courses/:id/edit',
                          element: <RedirectTo to="/content/courses/videos/:id/edit" />,
                        },
                        {
                          path: '/content/collections',
                          element: <Navigate to={contentPaths.courses} replace />,
                        },
                        {
                          path: '/content/collections/new',
                          element: <Navigate to={contentPaths.collectionsNew} replace />,
                        },
                        {
                          path: '/content/collections/:id/edit',
                          element: <RedirectTo to="/content/courses/collections/:id/edit" />,
                        },
                        {
                          path: '/content/materials',
                          element: <Navigate to={contentPaths.materials} replace />,
                        },
                        {
                          path: '/content/materials/new',
                          element: <Navigate to={contentPaths.materialsNew} replace />,
                        },
                        {
                          path: '/content/materials/:id/edit',
                          element: <RedirectTo to="/content/courses/materials/:id/edit" />,
                        },
                        { path: '/content/score-board', element: <Navigate to="/" replace /> },
                        { path: '/content/score-board/new', element: <Navigate to="/" replace /> },
                        {
                          path: '/content/score-board/:id/edit',
                          element: <Navigate to="/" replace />,
                        },
                        // —— 用户端 · 雅思真题（五目录：听说读写 + 套题）——
                        { path: contentPaths.ieltsSets, element: lazyPage(IeltsSetListPage) },
                        { path: '/content/ielts-speaking', element: lazyPage(SpeakingQueuePage) },
                        {
                          path: '/content/ielts/sets/new',
                          element: <Navigate to={contentPaths.ieltsBankNew('set')} replace />,
                        },
                        {
                          path: '/content/ielts/sets/:bank/new',
                          element: lazyPage(IeltsSetDetailPage),
                        },
                        {
                          path: '/content/ielts/sets/:bank/:setId',
                          element: lazyPage(IeltsSetDetailPage),
                        },
                        { path: '/content/ielts/sets/:bank', element: lazyPage(IeltsSetListPage) },
                        {
                          path: '/content/ielts-sets',
                          element: <Navigate to={contentPaths.ieltsSets} replace />,
                        },
                        {
                          path: '/content/ielts-sets/new',
                          element: <Navigate to={contentPaths.ieltsBankNew('set')} replace />,
                        },
                        {
                          path: '/content/ielts-sets/:setId',
                          element: <RedirectTo to="/content/ielts/sets/set/:setId" />,
                        },
                        // —— 用户端 · A-Level ——
                        { path: contentPaths.alevelPapers, element: lazyPage(AlevelPaperListPage) },
                        {
                          path: contentPaths.alevelPapersNew,
                          element: lazyPage(AlevelPaperFormPage),
                        },
                        {
                          path: contentPaths.alevelBatchImport,
                          element: lazyPage(AlevelPaperBatchImportPage),
                        },
                        {
                          path: '/content/alevel/papers/:id/questions',
                          element: lazyPage(AlevelQuestionEditorPage),
                        },
                        {
                          path: '/content/alevel/papers/:id',
                          element: lazyPage(AlevelPaperFormPage),
                        },
                        {
                          path: contentPaths.alevelSubjects,
                          element: <Navigate to={contentPaths.alevelPapers} replace />,
                        },
                        {
                          path: contentPaths.alevelKnowledge,
                          element: lazyPage(KnowledgePointsPage),
                        },
                        {
                          path: '/content/alevel-papers',
                          element: <Navigate to={contentPaths.alevelPapers} replace />,
                        },
                        {
                          path: '/content/alevel-papers/new',
                          element: <Navigate to={contentPaths.alevelPapersNew} replace />,
                        },
                        {
                          path: '/content/alevel-papers/batch-import',
                          element: <Navigate to={contentPaths.alevelBatchImport} replace />,
                        },
                        {
                          path: '/content/alevel-papers/:id/questions',
                          element: <RedirectTo to="/content/alevel/papers/:id/questions" />,
                        },
                        {
                          path: '/content/alevel-papers/:id',
                          element: <RedirectTo to="/content/alevel/papers/:id" />,
                        },
                        {
                          path: '/system/subjects',
                          element: <Navigate to={contentPaths.alevelPapers} replace />,
                        },
                        {
                          path: '/system/knowledge-points',
                          element: <Navigate to={contentPaths.alevelKnowledge} replace />,
                        },
                        // —— 用户端 · 备考工具箱 ——
                        { path: contentPaths.toolsJijing, element: lazyPage(JijingListPage) },
                        {
                          path: `${contentPaths.toolsJijing}/new`,
                          element: lazyPage(JijingFormPage),
                        },
                        {
                          path: `${contentPaths.toolsJijing}/:id/edit`,
                          element: lazyPage(JijingFormPage),
                        },
                        { path: contentPaths.toolsWordBooks, element: lazyPage(WordBookListPage) },
                        {
                          path: contentPaths.toolsWordBooksNew,
                          element: lazyPage(WordBookDetailPage),
                        },
                        {
                          path: '/content/tools/word-books/:id',
                          element: lazyPage(WordBookDetailPage),
                        },
                        { path: contentPaths.toolsAiTopics, element: lazyPage(AiTopicListPage) },
                        {
                          path: '/content/jijing',
                          element: <Navigate to={contentPaths.toolsJijing} replace />,
                        },
                        {
                          path: '/content/jijing/new',
                          element: <Navigate to={`${contentPaths.toolsJijing}/new`} replace />,
                        },
                        {
                          path: '/content/jijing/:id/edit',
                          element: <RedirectTo to="/content/tools/jijing/:id/edit" />,
                        },
                        {
                          path: '/content/word-books',
                          element: <Navigate to={contentPaths.toolsWordBooks} replace />,
                        },
                        {
                          path: '/content/word-books/new',
                          element: <Navigate to={contentPaths.toolsWordBooksNew} replace />,
                        },
                        {
                          path: '/content/word-books/:id',
                          element: <RedirectTo to="/content/tools/word-books/:id" />,
                        },
                        {
                          path: '/content/ai-topics',
                          element: <Navigate to={contentPaths.toolsAiTopics} replace />,
                        },
                        // 用户
                        { path: '/users/list', element: lazyPage(UserListPage) },
                        { path: '/users/:id', element: lazyPage(UserDetailPage) },
                        // 排课
                        { path: '/schedule/list', element: lazyPage(ScheduleListPage) },
                        { path: '/schedule/book', element: lazyPage(ScheduleBookPage) },
                        { path: '/schedule/calendar', element: lazyPage(ScheduleCalendarPage) },
                        { path: '/schedule/:id', element: lazyPage(ScheduleDetailPage) },
                        // 系统
                        { path: '/system/global-params', element: lazyPage(GlobalParamsPage) },
                        { path: '/system/logs', element: lazyPage(LogsPage) },
                      ],
                    },
                  ],
                },
                {
                  path: '/content/ielts-sets/:setId/preview/:attemptId',
                  element: lazyPage(ExamPreviewPage),
                },
              ],
            },
          ],
        },
      ]),
    [],
  );

  return <RouterProvider router={router} />;
}
