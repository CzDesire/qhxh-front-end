import { Suspense, lazy, useMemo } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { ProtectedRoute } from '@qhxh/auth';
import { Thinking } from '@qhxh/ui';
import { AuthLayout } from '../layouts/AuthLayout';
import { AdminLayout } from '../layouts/AdminLayout';

const LoginPage = lazy(() => import('../pages/LoginPage'));
const DashboardPage = lazy(() => import('../pages/DashboardPage'));
const CarouselListPage = lazy(() => import('../pages/carousel/CarouselListPage'));
const CarouselFormPage = lazy(() => import('../pages/carousel/CarouselFormPage'));
const TeacherListPage = lazy(() => import('../pages/teachers/TeacherListPage'));
const TeacherFormPage = lazy(() => import('../pages/teachers/TeacherFormPage'));
const CourseListPage = lazy(() => import('../pages/courses/CourseListPage'));
const CourseFormPage = lazy(() => import('../pages/courses/CourseFormPage'));
const MaterialListPage = lazy(() => import('../pages/materials/MaterialListPage'));
const MaterialFormPage = lazy(() => import('../pages/materials/MaterialFormPage'));
const ScoreBoardListPage = lazy(() => import('../pages/scoreBoard/ScoreBoardListPage'));
const ScoreBoardFormPage = lazy(() => import('../pages/scoreBoard/ScoreBoardFormPage'));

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
                {
                  path: '/',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <DashboardPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/content/carousel',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <CarouselListPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/content/carousel/new',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <CarouselFormPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/content/carousel/:id/edit',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <CarouselFormPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/content/teachers',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <TeacherListPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/content/teachers/new',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <TeacherFormPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/content/teachers/:id/edit',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <TeacherFormPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/content/courses',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <CourseListPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/content/courses/new',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <CourseFormPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/content/courses/:id/edit',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <CourseFormPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/content/materials',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <MaterialListPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/content/materials/new',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <MaterialFormPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/content/materials/:id/edit',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <MaterialFormPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/content/score-board',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <ScoreBoardListPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/content/score-board/new',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <ScoreBoardFormPage />
                    </Suspense>
                  ),
                },
                {
                  path: '/content/score-board/:id/edit',
                  element: (
                    <Suspense fallback={<Thinking variant="page" />}>
                      <ScoreBoardFormPage />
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
