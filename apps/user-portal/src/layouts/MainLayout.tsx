import { Outlet } from 'react-router-dom';
import '@fontsource-variable/fraunces/full.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import { Header } from './Header';
import { MobileNav } from './MobileNav';
import './product-shell.css';

export function MainLayout() {
  return (
    <div className="product-shell">
      <Header />
      <main>
        <Outlet />
      </main>
      <MobileNav />
    </div>
  );
}
