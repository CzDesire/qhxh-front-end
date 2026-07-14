import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { PermissionRoute } from './PermissionRoute';
import { usePermissionStore } from '../stores/permissionStore';

function renderWithRouter(ui: React.ReactNode, initialEntries = ['/']) {
  return render(<MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>);
}

describe('PermissionRoute', () => {
  beforeEach(() => {
    usePermissionStore.setState({ permissions: [] });
  });

  it('allows access when user has the permission', () => {
    usePermissionStore.setState({ permissions: ['admin:carousel:list'] });
    renderWithRouter(
      <Routes>
        <Route element={<PermissionRoute permission="admin:carousel:list" />}>
          <Route path="/" element={<div>List</div>} />
        </Route>
      </Routes>,
    );
    expect(screen.getByText('List')).toBeInTheDocument();
  });

  it('redirects to /403 when user lacks permission', () => {
    usePermissionStore.setState({ permissions: ['admin:carousel:list'] });
    renderWithRouter(
      <Routes>
        <Route element={<PermissionRoute permission="admin:user:list" />}>
          <Route path="/" element={<div>List</div>} />
        </Route>
        <Route path="/403" element={<div data-testid="403">Forbidden</div>} />
      </Routes>,
    );
    expect(screen.getByTestId('403')).toBeInTheDocument();
  });
});
