import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { RoleRoute } from './RoleRoute';
import { usePermissionStore } from '../stores/permissionStore';
import type { UserDto } from '@qhxh/types';

function renderWithRouter(ui: React.ReactNode, initialEntries = ['/']) {
  return render(<MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>);
}

describe('RoleRoute', () => {
  beforeEach(() => {
    usePermissionStore.setState({ user: null });
  });

  it('allows access when user has one of the required roles', () => {
    usePermissionStore.setState({
      user: { userId: 1, userName: 'admin', roles: ['admin'], permissions: [] } as UserDto,
    });
    renderWithRouter(
      <Routes>
        <Route element={<RoleRoute roles={['admin', 'teacher']} />}>
          <Route path="/" element={<div>Admin</div>} />
        </Route>
      </Routes>,
    );
    expect(screen.getByText('Admin')).toBeInTheDocument();
  });

  it('redirects to /403 when user lacks required roles', () => {
    usePermissionStore.setState({
      user: { userId: 2, userName: 'user', roles: ['user'], permissions: [] } as UserDto,
    });
    renderWithRouter(
      <Routes>
        <Route element={<RoleRoute roles={['admin']} />}>
          <Route path="/" element={<div>Admin</div>} />
        </Route>
        <Route path="/403" element={<div data-testid="403">Forbidden</div>} />
      </Routes>,
    );
    expect(screen.getByTestId('403')).toBeInTheDocument();
  });
});
