import { useLocation } from 'react-router-dom';
import { useAuth } from '@qhxh/auth';
import type { MenuItem as AuthMenuItem } from '@qhxh/auth';
import { BrandLogo, SideNav, Button } from '@qhxh/ui';
import { SideNavHeading, SideNavItem, SideNavSection } from '@astryxdesign/core';
import {
  LayoutDashboard,
  Image,
  Users,
  Video,
  FileText,
  FileQuestion,
  GraduationCap,
  Newspaper,
  BookOpen,
  Sparkles,
  UserRound,
  Calendar,
  BookMarked,
  Network,
  Settings,
  ScrollText,
  Link2,
  UserCog,
  QrCode,
  Mic,
  ClipboardCheck,
} from 'lucide-react';
import { RouterLink } from '../components/RouterLink';
import { contentPaths } from '../routes/contentPaths';
import { matchingMenuPath } from './navSelection';

const ICON_MAP: Record<string, React.ReactNode> = {
  dashboard: <LayoutDashboard size={16} />,
  carousel: <Image size={16} />,
  consult: <QrCode size={16} />,
  courses: <Video size={16} />,
  materials: <FileText size={16} />,
  ieltsSets: <FileQuestion size={16} />,
  ieltsSpeaking: <Mic size={16} />,
  alevelPapers: <GraduationCap size={16} />,
  jijing: <Newspaper size={16} />,
  wordBooks: <BookOpen size={16} />,
  aiTopics: <Sparkles size={16} />,
  users: <UserRound size={16} />,
  peopleTeachers: <GraduationCap size={16} />,
  teacherApplications: <ClipboardCheck size={16} />,
  peopleStudents: <Users size={16} />,
  peopleBindings: <Link2 size={16} />,
  people: <UserCog size={16} />,
  schedule: <Calendar size={16} />,
  subjects: <BookMarked size={16} />,
  knowledge: <Network size={16} />,
  globalParams: <Settings size={16} />,
  logs: <ScrollText size={16} />,
};

interface MenuGroup {
  title: string;
  items: AuthMenuItem[];
}

/**
 * 侧栏按用户端顶栏分组（首页 / 课程中心 / 雅思 / A-Level / 工具箱）。
 * 权限仍由各接口 Sa-Token 校验；不渲染后端 getRouters。
 */
const MENU_GROUPS: MenuGroup[] = [
  {
    title: '总览',
    items: [{ name: '仪表盘', path: '/', meta: { title: '仪表盘', icon: 'dashboard' } }],
  },
  {
    title: '人员管理',
    items: [
      {
        name: '教师管理',
        path: '/people/teachers',
        meta: { title: '教师管理', icon: 'peopleTeachers' },
      },
      {
        name: '教师注册审核',
        path: '/people/teacher-applications',
        meta: { title: '教师注册审核', icon: 'teacherApplications' },
      },
      {
        name: '学生管理',
        path: '/people/students',
        meta: { title: '学生管理', icon: 'peopleStudents' },
      },
      {
        name: '师生绑定',
        path: '/people/bindings',
        meta: { title: '师生绑定', icon: 'peopleBindings' },
      },
    ],
  },
  {
    title: '用户端 · 首页',
    items: [
      {
        name: 'Hero 图',
        path: contentPaths.homeHero,
        meta: { title: 'Hero 图', icon: 'carousel' },
      },
      {
        name: '预约咨询',
        path: contentPaths.homeConsult,
        meta: { title: '预约咨询', icon: 'consult' },
      },
    ],
  },
  {
    title: '用户端 · 课程中心',
    items: [
      {
        name: '课程中心',
        path: contentPaths.courses,
        meta: { title: '课程中心', icon: 'courses' },
      },
      {
        name: '教辅资料',
        path: contentPaths.materials,
        meta: { title: '教辅资料', icon: 'materials' },
      },
    ],
  },
  {
    title: '用户端 · 雅思真题',
    items: [
      {
        name: '真题库',
        path: contentPaths.ieltsSets,
        meta: { title: '真题库', icon: 'ieltsSets' },
      },
      {
        name: '口语场次',
        path: '/content/ielts-speaking',
        meta: { title: '口语场次', icon: 'ieltsSpeaking' },
      },
    ],
  },
  {
    title: '用户端 · A-Level',
    items: [
      {
        name: '题库',
        path: contentPaths.alevelPapers,
        meta: { title: '题库', icon: 'alevelPapers' },
      },
      {
        name: '知识点',
        path: contentPaths.alevelKnowledge,
        meta: { title: '知识点', icon: 'knowledge' },
      },
    ],
  },
  {
    title: '用户端 · 备考工具箱',
    items: [
      {
        name: '机经资料库',
        path: contentPaths.toolsJijing,
        meta: { title: '机经资料库', icon: 'jijing' },
      },
      {
        name: '单词书',
        path: contentPaths.toolsWordBooks,
        meta: { title: '单词书', icon: 'wordBooks' },
      },
      {
        name: 'AI 话题',
        path: contentPaths.toolsAiTopics,
        meta: { title: 'AI 话题', icon: 'aiTopics' },
      },
    ],
  },
  {
    title: '用户管理',
    items: [{ name: '用户列表', path: '/users/list', meta: { title: '用户列表', icon: 'users' } }],
  },
  {
    title: '排课',
    items: [
      { name: '预约排课', path: '/schedule/book', meta: { title: '预约排课', icon: 'schedule' } },
      {
        name: '排课日历',
        path: '/schedule/calendar',
        meta: { title: '排课日历', icon: 'schedule' },
      },
      { name: '排课管理', path: '/schedule/list', meta: { title: '排课管理', icon: 'schedule' } },
    ],
  },
  {
    title: '系统配置',
    items: [
      {
        name: '全局参数',
        path: '/system/global-params',
        meta: { title: '全局参数', icon: 'globalParams' },
      },
      { name: '操作日志', path: '/system/logs', meta: { title: '操作日志', icon: 'logs' } },
    ],
  },
];

const ALL_MENU_PATHS = MENU_GROUPS.flatMap((group) => group.items.map((item) => item.path));

export function Sidebar() {
  const { logout } = useAuth();
  const location = useLocation();
  const selected = matchingMenuPath(location.pathname, ALL_MENU_PATHS);

  return (
    <SideNav
      header={
        <SideNavHeading
          icon={<BrandLogo size={24} />}
          heading="启汇曦和 · 管理后台"
          headingHref="/"
          as={RouterLink}
        />
      }
      footer={<Button label="退出登录" variant="ghost" size="sm" onClick={logout} />}
      style={{ flexShrink: 0 }}
    >
      {MENU_GROUPS.map((group) => (
        <SideNavSection key={group.title} title={group.title}>
          {group.items.map((item) => (
            <SideNavItem
              key={item.path}
              label={item.meta?.title || item.name}
              href={item.path}
              as={RouterLink}
              isSelected={selected === item.path}
              icon={ICON_MAP[item.meta?.icon || '']}
            />
          ))}
        </SideNavSection>
      ))}
    </SideNav>
  );
}
