import { Suspense, lazy, useMemo } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { ProtectedRoute } from '@qhxh/auth';
import { Thinking } from '@qhxh/ui';
import { AuthLayout } from '../layouts/AuthLayout';
import { TeacherLayout } from '../layouts/TeacherLayout';

const LoginPage = lazy(() => import('../pages/LoginPage'));
const DashboardPage = lazy(() => import('../pages/DashboardPage'));
const ClassroomPage = lazy(() => import('../pages/classroom/ClassroomPage'));
const GradingListPage = lazy(() => import('../pages/grading/GradingListPage'));
const GradingDetailPage = lazy(() => import('../pages/grading/GradingDetailPage'));
const SchedulePage = lazy(() => import('../pages/schedule/SchedulePage'));
const HomeworkListPage = lazy(() => import('../pages/homework/HomeworkListPage'));
const HomeworkFormPage = lazy(() => import('../pages/homework/HomeworkFormPage'));
const ProgressPage = lazy(() => import('../pages/progress/ProgressPage'));
const NotesPage = lazy(() => import('../pages/notes/NotesPage'));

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
              element: <TeacherLayout />,
              children: [
                {
                  path: '/',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <DashboardPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/classroom',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <ClassroomPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/grading',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <GradingListPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/grading/:id',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <GradingDetailPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/schedule',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <SchedulePage />
                    </Suspense>
                  ),
                },
                {
                  path: '/homework',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <HomeworkListPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/homework/new',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <HomeworkFormPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/homework/:id/edit',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <HomeworkFormPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/progress',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <ProgressPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/notes',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <NotesPage />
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
