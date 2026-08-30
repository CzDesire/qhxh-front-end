import { useLocation } from 'react-router-dom';
import { useAuth } from '@qhxh/auth';
import type { MenuItem as AuthMenuItem } from '@qhxh/auth';
import { SideNav, Button } from '@qhxh/ui';
import { SideNavHeading, SideNavItem, SideNavSection } from '@astryxdesign/core';
import {
  LayoutDashboard,
  Image,
  Users,
  MessageSquareQuote,
  Trophy,
  Video,
  FileText,
  FileQuestion,
  GraduationCap,
  Newspaper,
  BookOpen,
  Layers,
  Sparkles,
  UserRound,
  Calendar,
  BookMarked,
  Network,
  Settings,
  ScrollText,
  Link2,
  UserCog,
  FolderInput,
} from 'lucide-react';
import { RouterLink } from '../components/RouterLink';

const ICON_MAP: Record<string, React.ReactNode> = {
  dashboard: <LayoutDashboard size={16} />,
  carousel: <Image size={16} />,
  teachers: <Users size={16} />,
  testimonials: <MessageSquareQuote size={16} />,
  scoreBoard: <Trophy size={16} />,
  courses: <Video size={16} />,
  collections: <Layers size={16} />,
  materials: <FileText size={16} />,
  ieltsSets: <FileQuestion size={16} />,
  alevelPapers: <GraduationCap size={16} />,
  alevelBatchImport: <FolderInput size={16} />,
  jijing: <Newspaper size={16} />,
  wordBooks: <BookOpen size={16} />,
  aiTopics: <Sparkles size={16} />,
  users: <UserRound size={16} />,
  peopleTeachers: <GraduationCap size={16} />,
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
 * 管理端 SPA 的完整侧栏（路径与 react-router 静态路由一致）。
 * 注意：后端 getRouters 返回的是 RuoYi 风格 path（如 content/alevel-papers），
 * 且前端此前只渲染一级节点，会导致「只剩 5 个大类、子菜单全丢」。
 * 因此侧栏固定使用本表；权限仍由各接口 Sa-Token 校验。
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
    title: '内容管理',
    items: [
      { name: '轮播图', path: '/content/carousel', meta: { title: '轮播图', icon: 'carousel' } },
      {
        name: '学员评价',
        path: '/content/testimonials',
        meta: { title: '学员评价', icon: 'testimonials' },
      },
      {
        name: '提分案例',
        path: '/content/score-board',
        meta: { title: '提分案例', icon: 'scoreBoard' },
      },
      { name: '课程目录', path: '/content/courses', meta: { title: '课程目录', icon: 'courses' } },
      {
        name: '视频合集',
        path: '/content/collections',
        meta: { title: '视频合集', icon: 'collections' },
      },
      {
        name: '教辅资料',
        path: '/content/materials',
        meta: { title: '教辅资料', icon: 'materials' },
      },
      {
        name: '雅思套题',
        path: '/content/ielts-sets',
        meta: { title: '雅思套题', icon: 'ieltsSets' },
      },
      {
        name: 'A-Level 试卷',
        path: '/content/alevel-papers',
        meta: { title: 'A-Level 试卷', icon: 'alevelPapers' },
      },
      {
        name: 'A-Level 批量导入',
        path: '/content/alevel-papers/batch-import',
        meta: { title: 'A-Level 批量导入', icon: 'alevelBatchImport' },
      },
      { name: '机经', path: '/content/jijing', meta: { title: '机经', icon: 'jijing' } },
      {
        name: '单词书',
        path: '/content/word-books',
        meta: { title: '单词书', icon: 'wordBooks' },
      },
      {
        name: 'AI 话题',
        path: '/content/ai-topics',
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
      { name: '排课管理', path: '/schedule/list', meta: { title: '排课管理', icon: 'schedule' } },
    ],
  },
  {
    title: '系统配置',
    items: [
      {
        name: '科目管理',
        path: '/system/subjects',
        meta: { title: '科目管理', icon: 'subjects' },
      },
      {
        name: '知识点管理',
        path: '/system/knowledge-points',
        meta: { title: '知识点管理', icon: 'knowledge' },
      },
      {
        name: '全局参数',
        path: '/system/global-params',
        meta: { title: '全局参数', icon: 'globalParams' },
      },
      { name: '操作日志', path: '/system/logs', meta: { title: '操作日志', icon: 'logs' } },
    ],
  },
];

function isSelected(pathname: string, itemPath: string) {
  if (itemPath === '/') return pathname === '/';
  return pathname === itemPath || pathname.startsWith(`${itemPath}/`);
}

export function Sidebar() {
  const { logout } = useAuth();
  const location = useLocation();

  return (
    <SideNav
      header={<SideNavHeading heading="启汇曦和 · 管理后台" headingHref="/" as={RouterLink} />}
      footer={<Button label="退出登录" variant="ghost" size="sm" onClick={logout} />}
    >
      {MENU_GROUPS.map((group) => (
        <SideNavSection key={group.title} title={group.title}>
          {group.items.map((item) => (
            <SideNavItem
              key={item.path}
              label={item.meta?.title || item.name}
              href={item.path}
              as={RouterLink}
              isSelected={isSelected(location.pathname, item.path)}
              icon={ICON_MAP[item.meta?.icon || '']}
            />
          ))}
        </SideNavSection>
      ))}
    </SideNav>
  );
}
