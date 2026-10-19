import { useLocation } from 'react-router-dom';
import { useAuth } from '@qhxh/auth';
import { Badge, SideNav, Button } from '@qhxh/ui';
import { SideNavHeading, SideNavItem, SideNavSection } from '@astryxdesign/core';
import {
  Presentation,
  ClipboardCheck,
  CalendarClock,
  CalendarDays,
  BookOpen,
  Inbox,
  TrendingUp,
  StickyNote,
  LayoutDashboard,
  Rocket,
  FileText,
  FolderOpen,
  BarChart3,
} from 'lucide-react';
import { RouterLink } from '../components/RouterLink';
import { useDashboard } from '../features/teacher/hooks/useDashboard';
import { useTeacherInbox } from '../features/teacher/hooks/useTeacherIelts';

const MENU_ITEMS = [
  { path: '/', title: '首页', icon: LayoutDashboard },
  { path: '/schedule', title: '课表', icon: CalendarDays },
  { path: '/availability', title: '可用时间', icon: CalendarClock },
  { path: '/homework', title: '作业', icon: BookOpen },
  { path: '/lesson-plans', title: '教案', icon: FileText },
  { path: '/class-materials', title: '资料', icon: FolderOpen },
  { path: '/sprint', title: '满绩冲刺', icon: Rocket, badgeKey: 'sprint' as const },
  { path: '/grading', title: '批改', icon: ClipboardCheck, badgeKey: 'pending' as const },
  { path: '/ielts-inbox', title: '雅思待看', icon: Inbox, badgeKey: 'inbox' as const },
  { path: '/ielts-distribution', title: '班级对照', icon: BarChart3 },
  { path: '/progress', title: '学生进度', icon: TrendingUp },
  { path: '/classroom', title: '课堂', icon: Presentation },
  { path: '/notes', title: '笔记', icon: StickyNote },
];

function isSelected(pathname: string, itemPath: string) {
  if (itemPath === '/') return pathname === '/';
  return pathname === itemPath || pathname.startsWith(`${itemPath}/`);
}

export function Sidebar() {
  const { logout } = useAuth();
  const location = useLocation();
  const { data } = useDashboard();
  const { data: inbox } = useTeacherInbox();
  const pending = data?.pendingGrading ?? 0;
  const pendingSprint = data?.pendingSprintTasks ?? 0;
  const pendingIelts = inbox?.count ?? 0;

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
            isSelected={isSelected(location.pathname, item.path)}
            icon={<item.icon size={16} />}
            endContent={
              item.badgeKey === 'pending' && pending > 0 ? (
                <Badge label={String(pending)} variant="warning" />
              ) : item.badgeKey === 'sprint' && pendingSprint > 0 ? (
                <Badge label={String(pendingSprint)} variant="warning" />
              ) : item.badgeKey === 'inbox' && pendingIelts > 0 ? (
                <Badge label={String(pendingIelts)} variant="warning" />
              ) : undefined
            }
          />
        ))}
      </SideNavSection>
    </SideNav>
  );
}
