import { useLocation } from 'react-router-dom';
import { Breadcrumbs } from '@qhxh/ui';
import { BreadcrumbItem } from '@astryxdesign/core';
import { ChevronRight, Home } from 'lucide-react';
import { RouterLink } from '../components/RouterLink';

const LABEL_MAP: Record<string, string> = {
  content: '内容管理',
  carousel: '轮播图',
  teachers: '教师管理',
  people: '人员管理',
  students: '学生管理',
  bindings: '师生绑定',
  testimonials: '学员评价',
  courses: '课程目录',
  materials: '教辅资料',
  'score-board': '提分案例',
  'ielts-sets': '雅思套题',
  'alevel-papers': 'A-Level 试卷',
  'batch-import': '批量导入',
  jijing: '机经',
  'word-books': '单词书',
  'ai-topics': 'AI 话题',
  users: '用户管理',
  list: '列表',
  permissions: '权限配置',
  schedule: '排课管理',
  system: '系统配置',
  subjects: '科目管理',
  'knowledge-points': '知识点管理',
  'global-params': '全局参数',
  logs: '操作日志',
  profile: '个人',
  settings: '账号设置',
  new: '新建',
  edit: '编辑',
  questions: '录入题目',
};

/**
 * 仅作侧栏分组、没有独立页面的路径段。
 * 面包屑中直接隐藏（例如 /content/carousel → 仪表盘 / 轮播图）。
 */
const GROUP_ONLY_SEGMENTS = new Set(['content', 'people', 'users', 'schedule', 'system']);

function isNavigableSegment(segment: string): boolean {
  // 动态 id 段（纯数字）本身不可作为列表入口
  if (/^\d+$/.test(segment)) return false;
  return true;
}

function segmentLabel(segment: string): string {
  if (LABEL_MAP[segment]) return LABEL_MAP[segment];
  if (/^\d+$/.test(segment)) return '详情';
  return segment;
}

export function Breadcrumb() {
  const location = useLocation();
  const segments = location.pathname.split('/').filter(Boolean);

  return (
    <Breadcrumbs
      label="Breadcrumb"
      separator={<ChevronRight size={14} />}
      style={{
        height: 40,
        paddingInline: 'var(--spacing-6)',
        backgroundColor: 'var(--color-background-surface)',
        borderBottom: '1px solid var(--color-border)',
      }}
    >
      <BreadcrumbItem href="/" as={RouterLink} startIcon={<Home size={14} />}>
        仪表盘
      </BreadcrumbItem>
      {segments.map((segment, idx) => {
        // 分组段不展示
        if (GROUP_ONLY_SEGMENTS.has(segment)) return null;

        const path = '/' + segments.slice(0, idx + 1).join('/');
        const isLast = idx === segments.length - 1;
        const canNavigate = !isLast && isNavigableSegment(segment);
        const label = segmentLabel(segment);
        return (
          <BreadcrumbItem
            key={path}
            href={canNavigate ? path : undefined}
            as={canNavigate ? RouterLink : undefined}
            isCurrent={isLast}
          >
            {label}
          </BreadcrumbItem>
        );
      })}
    </Breadcrumbs>
  );
}
