import { useEffect, useMemo } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AppShell, recoverGhostModal } from '@qhxh/ui';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export function TeacherLayout() {
  const location = useLocation();

  // AppShell's mobile sidebar is a native modal <dialog>. Hiding it (or
  // navigating away while it is open) can leave Chromium's document inert so
  // the whole teacher page stops taking clicks. MobileNav delays close() by
  // ~250ms for the slide animation, so recover once more after that.
  useEffect(() => {
    recoverGhostModal();
    const id = window.setTimeout(() => recoverGhostModal(), 300);
    return () => window.clearTimeout(id);
  }, [location.pathname]);

  const mobileNav = useMemo(
    () => ({
      onOpenChange: (open: boolean) => {
        if (open) return;
        recoverGhostModal();
        window.setTimeout(() => recoverGhostModal(), 300);
      },
    }),
    [],
  );

  return (
    <AppShell
      variant="section"
      topNav={<Header />}
      sideNav={<Sidebar />}
      mobileNav={mobileNav}
      contentPadding={6}
    >
      <Outlet />
    </AppShell>
  );
}
