import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, MemoryRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { useAuthStore } from '../stores/authStore';

describe('ProtectedRoute', () => {
  beforeEach(() => {
    useAuthStore.setState({ accessToken: null, hydrated: true });
  });

  it('redirects to login with return_url when unauthenticated', () => {
    const router = createMemoryRouter(
      [
        {
          path: '/protected',
          element: <ProtectedRoute />,
          children: [{ index: true, element: <div>Home</div> }],
        },
        { path: '/login', element: <div data-testid="login">Login</div> },
      ],
      { initialEntries: ['/protected'] },
    );

    render(<RouterProvider router={router} />);

    expect(screen.getByTestId('login')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    expect(router.state.location.search).toContain('return_url=%2Fprotected');
  });

  it('renders outlet when authenticated', () => {
    useAuthStore.setState({ accessToken: 'token', hydrated: true });
    const router = createMemoryRouter(
      [
        {
          path: '/',
          element: <ProtectedRoute />,
          children: [{ index: true, element: <div>Home</div> }],
        },
      ],
      { initialEntries: ['/'] },
    );

    render(<RouterProvider router={router} />);
    expect(screen.getByText('Home')).toBeInTheDocument();
  });

  it('renders fallback while not hydrated', () => {
    useAuthStore.setState({ accessToken: null, hydrated: false });
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<ProtectedRoute fallback={<div data-testid="loading">Loading</div>} />}>
            <Route path="/" element={<div>Home</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByTestId('loading')).toBeInTheDocument();
  });
});
