import { useLocation } from 'react-router-dom';
import { useAuth } from '@qhxh/auth';
import { SideNav, Button } from '@qhxh/ui';
import { SideNavHeading, SideNavItem, SideNavSection } from '@astryxdesign/core';
import {
  Presentation,
  ClipboardCheck,
  CalendarDays,
  BookOpen,
  TrendingUp,
  StickyNote,
  LayoutDashboard,
} from 'lucide-react';
import { RouterLink } from '../components/RouterLink';

const MENU_ITEMS = [
  { path: '/', title: '首页', icon: LayoutDashboard },
  { path: '/classroom', title: '课堂', icon: Presentation },
  { path: '/grading', title: '批改', icon: ClipboardCheck },
  { path: '/schedule', title: '课表', icon: CalendarDays },
  { path: '/homework', title: '作业', icon: BookOpen },
  { path: '/progress', title: '学生进度', icon: TrendingUp },
  { path: '/notes', title: '班级笔记', icon: StickyNote },
];

export function Sidebar() {
  const { logout } = useAuth();
  const location = useLocation();

  return (
    <SideNav
      header={<SideNavHeading heading="启汇曦和" headingHref="/" as={RouterLink} />}
      footer={<Button label="退出登录" variant="ghost" size="sm" onClick={logout} />}
    >
      <SideNavSection title="Main" isHeaderHidden>
        {MENU_ITEMS.map((item) => (
          <SideNavItem
            key={item.path}
            label={item.title}
            href={item.path}
            as={RouterLink}
            isSelected={location.pathname === item.path}
            icon={<item.icon size={16} />}
          />
        ))}
      </SideNavSection>
    </SideNav>
  );
}
