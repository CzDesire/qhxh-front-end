import { Outlet } from 'react-router-dom';
import { AppShell } from '@qhxh/ui';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export function TeacherLayout() {
  return (
    <AppShell variant="section" topNav={<Header />} sideNav={<Sidebar />} contentPadding={6}>
      <Outlet />
    </AppShell>
  );
}
