import { useLocation } from 'react-router-dom';
import { Breadcrumbs } from '@qhxh/ui';
import { BreadcrumbItem } from '@astryxdesign/core';
import { ChevronRight, Home } from 'lucide-react';
import { RouterLink } from '../components/RouterLink';

const LABEL_MAP: Record<string, string> = {
  content: 'Content',
  carousel: 'Carousel',
  teachers: 'Teachers',
  courses: 'Courses',
  materials: 'Materials',
  'score-board': 'Score Board',
};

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
        Home
      </BreadcrumbItem>
      {segments.map((segment, idx) => {
        const path = '/' + segments.slice(0, idx + 1).join('/');
        const isLast = idx === segments.length - 1;
        return (
          <BreadcrumbItem
            key={path}
            href={isLast ? undefined : path}
            as={isLast ? undefined : RouterLink}
            isCurrent={isLast}
          >
            {LABEL_MAP[segment] || segment}
          </BreadcrumbItem>
        );
      })}
    </Breadcrumbs>
  );
}
