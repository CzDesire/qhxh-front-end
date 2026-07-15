import { Outlet } from 'react-router-dom';

export function LandingLayout() {
  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        flexDirection: 'column',
        backgroundColor: 'var(--color-background-surface)',
      }}
    >
      <Outlet />
    </div>
  );
}
