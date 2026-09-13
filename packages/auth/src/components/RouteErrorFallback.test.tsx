import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { RouteErrorFallback } from './RouteErrorFallback';

function renderThrowingRouter(error: Error) {
  function Boom(): never {
    throw error;
  }

  const router = createMemoryRouter(
    [
      {
        path: '/',
        errorElement: <RouteErrorFallback />,
        element: <Boom />,
      },
    ],
    { initialEntries: ['/'] },
  );

  return render(<RouterProvider router={router} />);
}

describe('RouteErrorFallback', () => {
  it('shows a refresh action instead of the default router error screen', async () => {
    renderThrowingRouter(new Error('boom'));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('页面出了点问题');
    expect(screen.getByRole('button', { name: '刷新页面' })).toBeInTheDocument();
    expect(screen.queryByText(/Unexpected Application Error/i)).not.toBeInTheDocument();
  });

  it('labels stale chunk failures as an app update', async () => {
    sessionStorage.setItem('qhxh:stale-chunk-reload', String(Date.now()));
    renderThrowingRouter(
      new TypeError(
        'Failed to fetch dynamically imported module: http://47.110.140.47/assets/LessonPlanListPage-BaniSnx2.js',
      ),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('应用已更新');
  });
});
