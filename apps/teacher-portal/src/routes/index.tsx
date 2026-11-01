import { Suspense, useMemo } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { ProtectedRoute, RoleRoute, RouteErrorFallback, lazyWithRetry } from '@qhxh/auth';
import { Thinking } from '@qhxh/ui';
import { AuthLayout } from '../layouts/AuthLayout';
import { TeacherLayout } from '../layouts/TeacherLayout';

const LoginPage = lazyWithRetry(() => import('../pages/LoginPage'));
const RegisterPage = lazyWithRetry(() => import('../pages/RegisterPage'));
const ForbiddenPage = lazyWithRetry(() => import('../pages/ForbiddenPage'));
const DashboardPage = lazyWithRetry(() => import('../pages/DashboardPage'));
const ClassroomPage = lazyWithRetry(() => import('../pages/classroom/ClassroomPage'));
const GradingListPage = lazyWithRetry(() => import('../pages/grading/GradingListPage'));
const GradingDetailPage = lazyWithRetry(() => import('../pages/grading/GradingDetailPage'));
const SchedulePage = lazyWithRetry(() => import('../pages/schedule/SchedulePage'));
const AvailabilityPage = lazyWithRetry(() => import('../pages/availability/AvailabilityPage'));
const HomeworkListPage = lazyWithRetry(() => import('../pages/homework/HomeworkListPage'));
const HomeworkFormPage = lazyWithRetry(() => import('../pages/homework/HomeworkFormPage'));
const HomeworkSubmissionsPage = lazyWithRetry(
  () => import('../pages/homework/HomeworkSubmissionsPage'),
);
const LessonPlanListPage = lazyWithRetry(() => import('../pages/resources/LessonPlanListPage'));
const LessonPlanFormPage = lazyWithRetry(() => import('../pages/resources/LessonPlanFormPage'));
const ClassMaterialListPage = lazyWithRetry(
  () => import('../pages/resources/ClassMaterialListPage'),
);
const ClassMaterialFormPage = lazyWithRetry(
  () => import('../pages/resources/ClassMaterialFormPage'),
);
const ProgressPage = lazyWithRetry(() => import('../pages/progress/ProgressPage'));
const InboxPage = lazyWithRetry(() => import('../pages/ielts/InboxPage'));
const StudentIeltsPage = lazyWithRetry(() => import('../pages/ielts/StudentIeltsPage'));
const AttemptDetailPage = lazyWithRetry(() => import('../pages/ielts/AttemptDetailPage'));
const SetDistributionPage = lazyWithRetry(() => import('../pages/ielts/SetDistributionPage'));
const NotesPage = lazyWithRetry(() => import('../pages/notes/NotesPage'));
const SprintListPage = lazyWithRetry(() => import('../pages/sprint/SprintListPage'));
const SprintDetailPage = lazyWithRetry(() => import('../pages/sprint/SprintDetailPage'));

function SuspensePage({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<Thinking variant="page" />}>{children}</Suspense>;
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
                  <SuspensePage>
                    <LoginPage />
                  </SuspensePage>
                </AuthLayout>
              ),
            },
            {
              path: '/register',
              element: (
                <AuthLayout>
                  <SuspensePage>
                    <RegisterPage />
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
                  element: (
                    <RoleRoute roles={['teacher']} loadingFallback={<Thinking variant="page" />} />
                  ),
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
                          path: '/lesson-plans',
                          element: (
                            <SuspensePage>
                              <LessonPlanListPage />
                            </SuspensePage>
                          ),
                        },
                        {
                          path: '/lesson-plans/new',
                          element: (
                            <SuspensePage>
                              <LessonPlanFormPage />
                            </SuspensePage>
                          ),
                        },
                        {
                          path: '/lesson-plans/:id/edit',
                          element: (
                            <SuspensePage>
                              <LessonPlanFormPage />
                            </SuspensePage>
                          ),
                        },
                        {
                          path: '/class-materials',
                          element: (
                            <SuspensePage>
                              <ClassMaterialListPage />
                            </SuspensePage>
                          ),
                        },
                        {
                          path: '/class-materials/new',
                          element: (
                            <SuspensePage>
                              <ClassMaterialFormPage />
                            </SuspensePage>
                          ),
                        },
                        {
                          path: '/class-materials/:id/edit',
                          element: (
                            <SuspensePage>
                              <ClassMaterialFormPage />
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
                          path: '/progress/:studentId/ielts',
                          element: (
                            <SuspensePage>
                              <StudentIeltsPage />
                            </SuspensePage>
                          ),
                        },
                        {
                          path: '/progress/:studentId/ielts/:attemptId',
                          element: (
                            <SuspensePage>
                              <AttemptDetailPage />
                            </SuspensePage>
                          ),
                        },
                        {
                          path: '/ielts-inbox',
                          element: (
                            <SuspensePage>
                              <InboxPage />
                            </SuspensePage>
                          ),
                        },
                        {
                          path: '/ielts-distribution',
                          element: (
                            <SuspensePage>
                              <SetDistributionPage />
                            </SuspensePage>
                          ),
                        },
                        {
                          path: '/ielts-distribution/:setId',
                          element: (
                            <SuspensePage>
                              <SetDistributionPage />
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
          ],
        },
      ]),
    [],
  );

  return <RouterProvider router={router} />;
}
