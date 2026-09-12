import { Suspense, lazy, useMemo } from 'react';
import { Navigate, createBrowserRouter, RouterProvider } from 'react-router-dom';
import { ProtectedRoute } from '@qhxh/auth';
import { Thinking } from '@qhxh/ui';
import { AuthLayout } from '../layouts/AuthLayout';
import { LandingLayout } from '../layouts/LandingLayout';
import { MainLayout } from '../layouts/MainLayout';

const LoginPage = lazy(() => import('../pages/LoginPage'));
const HomePage = lazy(() => import('../pages/home/HomePage'));
const TechHero1Page = lazy(() => import('../pages/hero/TechHero1Page'));

// 雅思模块
const ToolsPage = lazy(() => import('../pages/ielts/ToolsPage'));
const PracticeListPage = lazy(() => import('../pages/ielts/PracticeListPage'));
const SetPracticePage = lazy(() => import('../pages/ielts/SetPracticePage'));
const ListeningPracticePage = lazy(() => import('../pages/ielts/ListeningPracticePage'));
const ReadingPracticePage = lazy(() => import('../pages/ielts/ReadingPracticePage'));
const WritingPracticePage = lazy(() => import('../pages/ielts/WritingPracticePage'));
const SpeakingPracticePage = lazy(() => import('../pages/ielts/SpeakingPracticePage'));
const PracticeReportPage = lazy(() => import('../pages/ielts/PracticeReportPage'));
const JijingListPage = lazy(() => import('../pages/ielts/JijingListPage'));
const JijingDetailPage = lazy(() => import('../pages/ielts/JijingDetailPage'));
const VocabularyHomePage = lazy(() => import('../pages/ielts/VocabularyHomePage'));
const VocabularyLearnPage = lazy(() => import('../pages/ielts/VocabularyLearnPage'));
const VocabularyStatsPage = lazy(() => import('../pages/ielts/VocabularyStatsPage'));
const AIPracticePage = lazy(() => import('../pages/ielts/AIPracticePage'));
const AIPracticeHistoryPage = lazy(() => import('../pages/ielts/AIPracticeHistoryPage'));
const AIReviewPage = lazy(() => import('../pages/ielts/AIReviewPage'));
const WrongQuestionsPage = lazy(() => import('../pages/ielts/WrongQuestionsPage'));
const WrongQuestionRetryPage = lazy(() => import('../pages/ielts/WrongQuestionRetryPage'));
const LearningReportPage = lazy(() => import('../pages/ielts/LearningReportPage'));

// 兼容旧词汇路由
const VocabularyBookListPage = lazy(() => import('../pages/vocabulary/WordBookListPage'));
const VocabularyStudyPage = lazy(() => import('../pages/vocabulary/StudyPage'));
const VocabularyReviewPage = lazy(() => import('../pages/vocabulary/ReviewPage'));

const AlevelPage = lazy(() => import('../pages/alevel/AlevelPage'));
const AlevelPracticeListPage = lazy(() => import('../pages/alevel/PracticeListPage'));
const AlevelPracticePage = lazy(() => import('../pages/alevel/PracticePage'));
const AlevelPaperTaskPage = lazy(() => import('../pages/alevel/PaperTaskPage'));
const AlevelPaperTaskReviewPage = lazy(() => import('../pages/alevel/PaperTaskReviewPage'));
const AlevelPhotoUploadPage = lazy(() => import('../pages/alevel/PhotoUploadPage'));
const AlevelPhotoResultPage = lazy(() => import('../pages/alevel/PhotoResultPage'));
const AlevelReportsPage = lazy(() => import('../pages/alevel/ReportsPage'));
const AlevelReportPage = lazy(() => import('../pages/alevel/ReportPage'));
const AlevelKnowledgePointsPage = lazy(() => import('../pages/alevel/KnowledgePointsPage'));
const CoursesPage = lazy(() => import('../pages/courses/CoursesPage'));
const RecordedCoursePage = lazy(() => import('../pages/courses/RecordedCoursePage'));
const MaterialsPage = lazy(() => import('../pages/materials/MaterialsPage'));
const MaterialPreviewPage = lazy(() => import('../pages/materials/MaterialPreviewPage'));
const ProfilePage = lazy(() => import('../pages/profile/ProfilePage'));
const ProfileInfoPage = lazy(() => import('../pages/profile/InfoPage'));
const ProfileSecurityPage = lazy(() => import('../pages/profile/SecurityPage'));
const SprintListPage = lazy(() => import('../pages/sprint/SprintListPage'));
const SprintCreatePage = lazy(() => import('../pages/sprint/SprintCreatePage'));
const SprintDetailPage = lazy(() => import('../pages/sprint/SprintDetailPage'));

function Lazy({ children }: { children: React.ReactNode }) {
  // 路由懒加载只是在拉 JS chunk，不是 AI 推理——文案用「加载中」
  return <Suspense fallback={<Thinking variant="page" label="加载中…" />}>{children}</Suspense>;
}

export function AppRouter() {
  const router = useMemo(
    () =>
      createBrowserRouter([
        {
          path: '/login',
          element: (
            <AuthLayout>
              <Lazy>
                <LoginPage />
              </Lazy>
            </AuthLayout>
          ),
        },
        {
          element: <LandingLayout />,
          children: [
            {
              path: '/',
              element: (
                <Lazy>
                  <HomePage />
                </Lazy>
              ),
            },
            {
              path: '/hero',
              element: (
                <Lazy>
                  <TechHero1Page />
                </Lazy>
              ),
            },
          ],
        },
        {
          element: <MainLayout />,
          children: [
            // —— 雅思：公开浏览 ——
            {
              path: '/ielts',
              element: <Navigate to="/ielts/practice" replace />,
            },
            // —— 备考工具箱（与真题库平行） ——
            {
              path: '/tools',
              element: (
                <Lazy>
                  <ToolsPage />
                </Lazy>
              ),
            },
            // 兼容旧路径：/ielts/tools → /tools
            {
              path: '/ielts/tools',
              element: <Navigate to="/tools" replace />,
            },
            {
              path: '/ielts/practice',
              element: (
                <Lazy>
                  <PracticeListPage />
                </Lazy>
              ),
            },
            {
              path: '/ielts/practice/:setId',
              element: (
                <Lazy>
                  <SetPracticePage />
                </Lazy>
              ),
            },
            {
              path: '/ielts/jijing',
              element: (
                <Lazy>
                  <JijingListPage />
                </Lazy>
              ),
            },
            {
              path: '/ielts/jijing/folder/:folderId',
              element: (
                <Lazy>
                  <JijingListPage />
                </Lazy>
              ),
            },
            {
              path: '/ielts/jijing/preview/:id',
              element: (
                <Lazy>
                  <JijingDetailPage />
                </Lazy>
              ),
            },
            {
              path: '/ielts/jijing/:jijingId',
              element: (
                <Lazy>
                  <JijingDetailPage />
                </Lazy>
              ),
            },
            {
              path: '/ielts/vocabulary',
              element: (
                <Lazy>
                  <VocabularyHomePage />
                </Lazy>
              ),
            },
            // 兼容旧路径
            {
              path: '/ielts/papers/:module',
              element: (
                <Lazy>
                  <PracticeListPage />
                </Lazy>
              ),
            },
            {
              path: '/vocabulary',
              element: (
                <Lazy>
                  <VocabularyBookListPage />
                </Lazy>
              ),
            },
            {
              path: '/alevel',
              element: (
                <Lazy>
                  <AlevelPage />
                </Lazy>
              ),
            },
            {
              path: '/alevel/practice',
              element: (
                <Lazy>
                  <AlevelPracticeListPage />
                </Lazy>
              ),
            },
            {
              path: '/alevel/knowledge-points',
              element: (
                <Lazy>
                  <AlevelKnowledgePointsPage />
                </Lazy>
              ),
            },
            {
              path: '/courses',
              element: (
                <Lazy>
                  <CoursesPage />
                </Lazy>
              ),
            },
            {
              path: '/courses/recorded/:id',
              element: (
                <Lazy>
                  <RecordedCoursePage />
                </Lazy>
              ),
            },
            {
              path: '/materials',
              element: (
                <Lazy>
                  <MaterialsPage />
                </Lazy>
              ),
            },
            {
              path: '/materials/:id',
              element: (
                <Lazy>
                  <MaterialPreviewPage />
                </Lazy>
              ),
            },
            {
              path: '/score-board',
              element: <Navigate to="/" replace />,
            },
            // —— 需登录 ——
            {
              element: <ProtectedRoute />,
              children: [
                {
                  path: '/ielts/practice/:setId/listening',
                  element: (
                    <Lazy>
                      <ListeningPracticePage />
                    </Lazy>
                  ),
                },
                {
                  path: '/ielts/practice/:setId/reading',
                  element: (
                    <Lazy>
                      <ReadingPracticePage />
                    </Lazy>
                  ),
                },
                {
                  path: '/ielts/practice/:setId/writing',
                  element: (
                    <Lazy>
                      <WritingPracticePage />
                    </Lazy>
                  ),
                },
                {
                  path: '/ielts/practice/:setId/speaking',
                  element: (
                    <Lazy>
                      <SpeakingPracticePage />
                    </Lazy>
                  ),
                },
                {
                  path: '/ielts/practice/report/:recordId',
                  element: (
                    <Lazy>
                      <PracticeReportPage />
                    </Lazy>
                  ),
                },
                // 兼容旧报告路径
                {
                  path: '/ielts/report/:recordId',
                  element: (
                    <Lazy>
                      <PracticeReportPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/ielts/vocabulary/learn',
                  element: (
                    <Lazy>
                      <VocabularyLearnPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/ielts/vocabulary/stats',
                  element: (
                    <Lazy>
                      <VocabularyStatsPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/ielts/ai-practice',
                  element: (
                    <Lazy>
                      <AIPracticePage />
                    </Lazy>
                  ),
                },
                {
                  path: '/ielts/ai-practice/history',
                  element: (
                    <Lazy>
                      <AIPracticeHistoryPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/ielts/ai-review',
                  element: (
                    <Lazy>
                      <AIReviewPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/ielts/wrong-questions',
                  element: (
                    <Lazy>
                      <WrongQuestionsPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/ielts/wrong-questions/:wqId',
                  element: (
                    <Lazy>
                      <WrongQuestionRetryPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/ielts/report',
                  element: (
                    <Lazy>
                      <LearningReportPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/vocabulary/study/:bookId',
                  element: (
                    <Lazy>
                      <VocabularyStudyPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/vocabulary/review',
                  element: (
                    <Lazy>
                      <VocabularyReviewPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/alevel/practice/:paperId/task',
                  element: (
                    <Lazy>
                      <AlevelPaperTaskPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/alevel/practice/task/:practiceId/review',
                  element: (
                    <Lazy>
                      <AlevelPaperTaskReviewPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/alevel/practice/:paperId',
                  element: (
                    <Lazy>
                      <AlevelPracticePage />
                    </Lazy>
                  ),
                },
                {
                  path: '/alevel/photo-upload',
                  element: (
                    <Lazy>
                      <AlevelPhotoUploadPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/alevel/photo-upload/result/:id',
                  element: (
                    <Lazy>
                      <AlevelPhotoResultPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/alevel/reports',
                  element: (
                    <Lazy>
                      <AlevelReportsPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/alevel/report/:recordId',
                  element: (
                    <Lazy>
                      <AlevelReportPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/sprint',
                  element: (
                    <Lazy>
                      <SprintListPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/sprint/new',
                  element: (
                    <Lazy>
                      <SprintCreatePage />
                    </Lazy>
                  ),
                },
                {
                  path: '/sprint/:id',
                  element: (
                    <Lazy>
                      <SprintDetailPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/profile',
                  element: (
                    <Lazy>
                      <ProfilePage />
                    </Lazy>
                  ),
                  children: [
                    {
                      index: true,
                      element: <Navigate to="/profile/info" replace />,
                    },
                    {
                      path: 'info',
                      element: (
                        <Lazy>
                          <ProfileInfoPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: 'security',
                      element: (
                        <Lazy>
                          <ProfileSecurityPage />
                        </Lazy>
                      ),
                    },
                  ],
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
