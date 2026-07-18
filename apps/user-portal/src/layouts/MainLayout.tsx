import { Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { MobileNav } from './MobileNav';

export function MainLayout() {
  const { pathname } = useLocation();
  const isToolsPage = pathname === '/tools' || pathname.startsWith('/tools/');

  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        flexDirection: 'column',
        backgroundColor: isToolsPage ? '#ffffff' : 'var(--color-background-surface)',
      }}
    >
      <Header />
      <main style={{ flex: 1, paddingTop: 64, paddingBottom: isToolsPage ? 0 : 64 }}>
        <Outlet />
      </main>
      <MobileNav />
    </div>
  );
}
