import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Star, User } from 'lucide-react';
import { Badge, Button, Stack, Text } from '@qhxh/ui';
import type { CourseCatalogItem } from '../types';

interface CourseListItemProps {
  course: CourseCatalogItem;
}

const FORMAT_LABEL: Record<CourseCatalogItem['format'], string> = {
  open: '公开课',
  recorded: '录播课',
  practice: '练习',
  material: '资料',
  live: '直播课',
};

export function CourseListItem({ course }: CourseListItemProps) {
  return (
    <Link to={course.href} style={{ textDecoration: 'none', color: 'inherit' }} className="course-row-link">
      <article
        className="course-row"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(180px, 280px) 1fr auto',
          gap: 'var(--spacing-6)',
          alignItems: 'center',
          padding: 'var(--spacing-4)',
          borderRadius: 12,
          border: '1px solid var(--color-border)',
          backgroundColor: 'var(--color-background-surface)',
          transition: 'box-shadow 200ms ease, border-color 200ms ease, transform 200ms ease',
        }}
      >
        <div
          style={{
            borderRadius: 10,
            overflow: 'hidden',
            aspectRatio: '16 / 10',
            backgroundColor: 'var(--color-background-muted)',
          }}
        >
          <img
            src={course.coverUrl}
            alt={course.title}
            loading="lazy"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </div>

        <Stack gap={2} style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <Badge
              label={course.isFree ? '免费' : FORMAT_LABEL[course.format]}
              style={{
                backgroundColor: course.isFree ? 'var(--geist-blue-100)' : 'var(--geist-gray-100)',
                color: course.isFree ? 'var(--geist-blue-800)' : 'var(--geist-gray-900)',
              }}
            />
            <Badge
              label={course.level}
              style={{ backgroundColor: 'var(--geist-gray-100)', color: 'var(--geist-gray-800)' }}
            />
            <Text type="supporting" size="sm" color="secondary">
              {course.subject}
            </Text>
          </div>

          <Text type="label" weight="semibold" size="lg" maxLines={2} style={{ lineHeight: 1.35 }}>
            {course.title}
          </Text>

          <Text type="body" color="secondary" maxLines={2} style={{ lineHeight: 1.55 }}>
            {course.description}
          </Text>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 'var(--spacing-4)',
              color: 'var(--color-text-secondary)',
              fontSize: 13,
              marginTop: 4,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <User size={14} />
              {course.teacherName}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Clock size={14} />
              {course.durationLabel}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Star size={14} fill="var(--geist-amber-600)" color="var(--geist-amber-600)" />
              {course.rating.toFixed(1)} · {course.students.toLocaleString()} 学员
            </span>
          </div>
        </Stack>

        <div className="course-row-cta" style={{ paddingInline: 'var(--spacing-2)' }}>
          <Button
            label="查看详情"
            variant="secondary"
            size="md"
            icon={<ArrowRight size={16} />}
            style={{ pointerEvents: 'none' }}
          />
        </div>
      </article>
    </Link>
  );
}
