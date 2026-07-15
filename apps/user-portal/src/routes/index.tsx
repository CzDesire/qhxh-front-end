import { Suspense, lazy, useMemo } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { ProtectedRoute } from '@qhxh/auth';
import { Thinking } from '@qhxh/ui';
import { AuthLayout } from '../layouts/AuthLayout';
import { LandingLayout } from '../layouts/LandingLayout';
import { MainLayout } from '../layouts/MainLayout';

const LoginPage = lazy(() => import('../pages/LoginPage'));
const HomePage = lazy(() => import('../pages/home/HomePage'));
const IeltsPage = lazy(() => import('../pages/ielts/IeltsPage'));
const IeltsPaperListPage = lazy(() => import('../pages/ielts/PaperListPage'));
const IeltsPracticePage = lazy(() => import('../pages/ielts/PracticePage'));
const IeltsReportPage = lazy(() => import('../pages/ielts/ReportPage'));
const VocabularyBookListPage = lazy(() => import('../pages/vocabulary/WordBookListPage'));
const VocabularyStudyPage = lazy(() => import('../pages/vocabulary/StudyPage'));
const VocabularyReviewPage = lazy(() => import('../pages/vocabulary/ReviewPage'));
const AlevelPage = lazy(() => import('../pages/alevel/AlevelPage'));
const AlevelPracticePage = lazy(() => import('../pages/alevel/PracticePage'));
const AlevelReportPage = lazy(() => import('../pages/alevel/ReportPage'));
const CoursesPage = lazy(() => import('../pages/courses/CoursesPage'));
const MaterialsPage = lazy(() => import('../pages/materials/MaterialsPage'));
const ScoreBoardPage = lazy(() => import('../pages/scoreBoard/ScoreBoardPage'));
const ProfilePage = lazy(() => import('../pages/profile/ProfilePage'));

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
          element: <LandingLayout />,
          children: [
            {
              path: '/',
              element: (
                <Suspense fallback={<Thinking variant="page" />}>
                  <HomePage />
                </Suspense>
              ),
            },
          ],
        },
        {
          element: <MainLayout />,
          children: [
            // 公开页面（访客可浏览）
            {
              path: '/ielts',
              element: (
                <Suspense fallback={<Thinking variant="page" />}>
                  <IeltsPage />
                </Suspense>
              ),
            },
            {
              path: '/ielts/papers/:module',
              element: (
                <Suspense fallback={<Thinking variant="page" />}>
                  <IeltsPaperListPage />
                </Suspense>
              ),
            },
            {
              path: '/vocabulary',
              element: (
                <Suspense fallback={<Thinking variant="page" />}>
                  <VocabularyBookListPage />
                </Suspense>
              ),
            },
            {
              path: '/alevel',
              element: (
                <Suspense fallback={<Thinking variant="page" />}>
                  <AlevelPage />
                </Suspense>
              ),
            },
            {
              path: '/courses',
              element: (
                <Suspense fallback={<Thinking variant="page" />}>
                  <CoursesPage />
                </Suspense>
              ),
            },
            {
              path: '/materials',
              element: (
                <Suspense fallback={<Thinking variant="page" />}>
                  <MaterialsPage />
                </Suspense>
              ),
            },
            {
              path: '/score-board',
              element: (
                <Suspense fallback={<Thinking variant="page" />}>
                  <ScoreBoardPage />
                </Suspense>
              ),
            },
            // 需登录页面
            {
              element: <ProtectedRoute />,
              children: [
                {
                  path: '/ielts/practice/:paperId',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <IeltsPracticePage />
                    </Suspense>
                  ),
                },
                {
                  path: '/ielts/report/:recordId',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <IeltsReportPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/vocabulary/study/:bookId',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <VocabularyStudyPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/vocabulary/review',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <VocabularyReviewPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/alevel/practice/:paperId',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <AlevelPracticePage />
                    </Suspense>
                  ),
                },
                {
                  path: '/alevel/report/:recordId',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <AlevelReportPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/profile',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <ProfilePage />
                    </Suspense>
                  ),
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
