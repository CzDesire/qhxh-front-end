import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { MobileNav } from './MobileNav';

export function MainLayout() {
  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        flexDirection: 'column',
        backgroundColor: 'var(--color-background-surface)',
      }}
    >
      <Header />
      <main style={{ flex: 1, paddingTop: 64, paddingBottom: 64 }}>
        <Outlet />
      </main>
      <MobileNav />
    </div>
  );
}
