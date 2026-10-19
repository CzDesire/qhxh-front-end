/** Shared primary navigation — must stay identical across HeroNav / Header / MobileNav */

export type NavLink = {
  label: string;
  to: string;
  /** Optional path match for active state; defaults to exact + prefix match on `to` */
  isActive?: (pathname: string) => boolean;
};

function defaultIsActive(to: string, pathname: string) {
  if (to === '/') return pathname === '/';
  return pathname === to || pathname.startsWith(`${to}/`);
}

/** 雅思真题库：套题 + 单科练习链路 */
function isExamLibraryPath(pathname: string) {
  if (pathname === '/ielts') return true;
  if (pathname.startsWith('/ielts/practice')) return true;
  if (pathname.startsWith('/ielts/records')) return true;
  if (pathname === '/ielts/portrait') return true;
  if (pathname.startsWith('/ielts/papers')) return true;
  // 兼容旧练习报告路径（非学习报告 /ielts/report）
  if (/^\/ielts\/report\/[^/]+/.test(pathname)) return true;
  return false;
}

/** A-Level 模块：主页 / 真题 / 拍照 / 报告 / 知识点 */
function isAlevelPath(pathname: string) {
  return pathname === '/alevel' || pathname.startsWith('/alevel/');
}

/** 备考工具箱：工具入口 + 机经 / 词汇 / AI / 错题 / 学习报告 */
function isPrepToolsPath(pathname: string) {
  if (pathname === '/tools' || pathname.startsWith('/tools/')) return true;
  if (pathname === '/ielts/tools' || pathname.startsWith('/ielts/tools/')) return true;
  if (pathname.startsWith('/ielts/jijing')) return true;
  if (pathname.startsWith('/ielts/vocabulary')) return true;
  if (pathname.startsWith('/ielts/ai-practice')) return true;
  if (pathname.startsWith('/ielts/ai-review')) return true;
  if (pathname.startsWith('/ielts/wrong-questions')) return true;
  if (pathname === '/ielts/report') return true;
  return false;
}

export const NAV_LINKS: readonly NavLink[] = [
  { label: '首页', to: '/' },
  { label: '课程中心', to: '/courses' },
  { label: '雅思真题', to: '/ielts/practice', isActive: isExamLibraryPath },
  { label: 'A-Level', to: '/alevel', isActive: isAlevelPath },
  { label: '备考工具箱', to: '/tools', isActive: isPrepToolsPath },
] as const;

/** 登录后追加；未登录的 NAV_LINKS 保持不变 */
export const AUTH_NAV_LINKS: readonly NavLink[] = [
  {
    label: '我的课堂',
    to: '/classroom',
    isActive: (pathname) => pathname === '/classroom' || pathname.startsWith('/classroom/'),
  },
  { label: '满绩冲刺', to: '/sprint' },
];

export function navLinksForSession(isAuthenticated: boolean): readonly NavLink[] {
  return isAuthenticated ? [...NAV_LINKS, ...AUTH_NAV_LINKS] : NAV_LINKS;
}

/** 手机底栏固定 5 项中的前 4 项；第 5 项「我的 / 登录」由 MobileNav 补。不含首页。 */
export const MOBILE_TAB_LINKS: readonly NavLink[] = [
  { label: '雅思', to: '/ielts/practice', isActive: isExamLibraryPath },
  { label: 'A-Level', to: '/alevel', isActive: isAlevelPath },
  { label: '工具', to: '/tools', isActive: isPrepToolsPath },
  { label: '课程', to: '/courses' },
];

export function isNavLinkActive(link: NavLink, pathname: string) {
  return link.isActive ? link.isActive(pathname) : defaultIsActive(link.to, pathname);
}

export const BRAND_NAME = '启汇曦和';
