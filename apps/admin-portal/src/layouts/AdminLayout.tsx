import { Outlet } from 'react-router-dom';
import { Stack } from '@qhxh/ui';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { Breadcrumb } from './Breadcrumb';

export function AdminLayout() {
  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        backgroundColor: 'var(--color-background-body)',
      }}
    >
      <Sidebar />
      <Stack direction="vertical" style={{ flex: 1 }}>
        <Header />
        <Breadcrumb />
        <main style={{ flex: 1, padding: 'var(--spacing-6)' }}>
          <Outlet />
        </main>
      </Stack>
    </div>
  );
}
