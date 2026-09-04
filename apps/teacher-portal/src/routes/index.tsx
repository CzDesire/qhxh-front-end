import { Suspense, lazy, useMemo } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { ProtectedRoute, RoleRoute } from '@qhxh/auth';
import { Thinking } from '@qhxh/ui';
import { AuthLayout } from '../layouts/AuthLayout';
import { TeacherLayout } from '../layouts/TeacherLayout';

const LoginPage = lazy(() => import('../pages/LoginPage'));
const ForbiddenPage = lazy(() => import('../pages/ForbiddenPage'));
const DashboardPage = lazy(() => import('../pages/DashboardPage'));
const ClassroomPage = lazy(() => import('../pages/classroom/ClassroomPage'));
const GradingListPage = lazy(() => import('../pages/grading/GradingListPage'));
const GradingDetailPage = lazy(() => import('../pages/grading/GradingDetailPage'));
const SchedulePage = lazy(() => import('../pages/schedule/SchedulePage'));
const AvailabilityPage = lazy(() => import('../pages/availability/AvailabilityPage'));
const HomeworkListPage = lazy(() => import('../pages/homework/HomeworkListPage'));
const HomeworkFormPage = lazy(() => import('../pages/homework/HomeworkFormPage'));
const HomeworkSubmissionsPage = lazy(() => import('../pages/homework/HomeworkSubmissionsPage'));
const ProgressPage = lazy(() => import('../pages/progress/ProgressPage'));
const NotesPage = lazy(() => import('../pages/notes/NotesPage'));
const SprintListPage = lazy(() => import('../pages/sprint/SprintListPage'));
const SprintDetailPage = lazy(() => import('../pages/sprint/SprintDetailPage'));

function SuspensePage({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<Thinking variant="page" />}>{children}</Suspense>;
}

export function AppRouter() {
  const router = useMemo(
    () =>
      createBrowserRouter([
        {
          path: '/login',
          element: (
            <AuthLayout>
              <SuspensePage>
                <LoginPage />
              </SuspensePage>
            </AuthLayout>
          ),
        },
        {
          path: '/403',
          element: (
            <SuspensePage>
              <ForbiddenPage />
            </SuspensePage>
          ),
        },
        {
          element: <ProtectedRoute />,
          children: [
            {
              element: <RoleRoute roles={['teacher']} />,
              children: [
                {
                  element: <TeacherLayout />,
                  children: [
                    {
                      path: '/',
                      element: (
                        <SuspensePage>
                          <DashboardPage />
                        </SuspensePage>
                      ),
                    },
                    {
                      path: '/schedule',
                      element: (
                        <SuspensePage>
                          <SchedulePage />
                        </SuspensePage>
                      ),
                    },
                    {
                      path: '/availability',
                      element: (
                        <SuspensePage>
                          <AvailabilityPage />
                        </SuspensePage>
                      ),
                    },
                    {
                      path: '/homework',
                      element: (
                        <SuspensePage>
                          <HomeworkListPage />
                        </SuspensePage>
                      ),
                    },
                    {
                      path: '/homework/new',
                      element: (
                        <SuspensePage>
                          <HomeworkFormPage />
                        </SuspensePage>
                      ),
                    },
                    {
                      path: '/homework/:id/edit',
                      element: (
                        <SuspensePage>
                          <HomeworkFormPage />
                        </SuspensePage>
                      ),
                    },
                    {
                      path: '/homework/:id/submissions',
                      element: (
                        <SuspensePage>
                          <HomeworkSubmissionsPage />
                        </SuspensePage>
                      ),
                    },
                    {
                      path: '/sprint',
                      element: (
                        <SuspensePage>
                          <SprintListPage />
                        </SuspensePage>
                      ),
                    },
                    {
                      path: '/sprint/:id',
                      element: (
                        <SuspensePage>
                          <SprintDetailPage />
                        </SuspensePage>
                      ),
                    },
                    {
                      path: '/grading',
                      element: (
                        <SuspensePage>
                          <GradingListPage />
                        </SuspensePage>
                      ),
                    },
                    {
                      path: '/grading/:id',
                      element: (
                        <SuspensePage>
                          <GradingDetailPage />
                        </SuspensePage>
                      ),
                    },
                    {
                      path: '/progress',
                      element: (
                        <SuspensePage>
                          <ProgressPage />
                        </SuspensePage>
                      ),
                    },
                    {
                      path: '/classroom',
                      element: (
                        <SuspensePage>
                          <ClassroomPage />
                        </SuspensePage>
                      ),
                    },
                    {
                      path: '/notes',
                      element: (
                        <SuspensePage>
                          <NotesPage />
                        </SuspensePage>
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
