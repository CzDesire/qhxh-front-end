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
      {/* minWidth: 0 lets wide tables scroll inside the pane instead of shrinking the sidebar */}
      <Stack direction="vertical" style={{ flex: 1, minWidth: 0 }}>
        <Header />
        <Breadcrumb />
        <main style={{ flex: 1, minWidth: 0, overflowX: 'auto', padding: 'var(--spacing-6)' }}>
          <Outlet />
        </main>
      </Stack>
    </div>
  );
}
