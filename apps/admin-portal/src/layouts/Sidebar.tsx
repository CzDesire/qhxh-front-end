import { useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { authService, type MenuItem as AuthMenuItem, useAuth } from '@qhxh/auth';
import { SideNav, Button } from '@qhxh/ui';
import { SideNavHeading, SideNavItem, SideNavSection } from '@astryxdesign/core';
import { LayoutDashboard, Image, GraduationCap, BookOpen, FileText, Trophy } from 'lucide-react';
import { RouterLink } from '../components/RouterLink';

const ICON_MAP: Record<string, React.ReactNode> = {
  dashboard: <LayoutDashboard size={16} />,
  carousel: <Image size={16} />,
  teachers: <GraduationCap size={16} />,
  courses: <BookOpen size={16} />,
  materials: <FileText size={16} />,
  scoreBoard: <Trophy size={16} />,
};

const FALLBACK_MENUS: AuthMenuItem[] = [
  { name: 'Dashboard', path: '/', meta: { title: 'Dashboard', icon: 'dashboard' } },
  { name: 'Carousel', path: '/content/carousel', meta: { title: 'Carousel', icon: 'carousel' } },
  { name: 'Teachers', path: '/content/teachers', meta: { title: 'Teachers', icon: 'teachers' } },
  { name: 'Courses', path: '/content/courses', meta: { title: 'Courses', icon: 'courses' } },
  {
    name: 'Materials',
    path: '/content/materials',
    meta: { title: 'Materials', icon: 'materials' },
  },
  {
    name: 'Score Board',
    path: '/content/score-board',
    meta: { title: 'Score Board', icon: 'scoreBoard' },
  },
];

export function Sidebar() {
  const { logout } = useAuth();
  const location = useLocation();
  const { data: menus = [] } = useQuery({
    queryKey: ['admin', 'menus'],
    queryFn: () => authService.getRouters(),
  });

  const items = menus.length > 0 ? menus : FALLBACK_MENUS;

  return (
    <SideNav
      header={<SideNavHeading heading="启汇曦和" headingHref="/" as={RouterLink} />}
      footer={<Button label="退出登录" variant="ghost" size="sm" onClick={logout} />}
    >
      <SideNavSection title="Main" isHeaderHidden>
        {items.map((item) => (
          <SideNavItem
            key={item.path}
            label={item.meta?.title || item.name}
            href={item.path}
            as={RouterLink}
            isSelected={location.pathname === item.path}
            icon={ICON_MAP[item.meta?.icon || '']}
          />
        ))}
      </SideNavSection>
    </SideNav>
  );
}
