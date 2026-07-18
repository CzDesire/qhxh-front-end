import { Link } from 'react-router-dom';
import { Clock, Star, Users } from 'lucide-react';
import { Badge, Stack, Text } from '@qhxh/ui';
import type { CourseCatalogItem } from '../types';

interface CourseCardProps {
  course: CourseCatalogItem;
}

const FORMAT_LABEL: Record<CourseCatalogItem['format'], string> = {
  open: '公开课',
  recorded: '录播课',
  practice: '练习',
  material: '资料',
  live: '直播课',
};

export function CourseCard({ course }: CourseCardProps) {
  return (
    <Link
      to={course.href}
      style={{ textDecoration: 'none', color: 'inherit', display: 'block', height: '100%' }}
      className="course-card-link"
    >
      <article
        className="course-card"
        style={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 12,
          overflow: 'hidden',
          backgroundColor: 'var(--color-background-surface)',
          border: '1px solid var(--color-border)',
          boxShadow: '0 2px 2px rgba(0, 0, 0, 0.04)',
          transition: 'box-shadow 200ms ease, transform 200ms ease, border-color 200ms ease',
        }}
      >
        <div
          style={{
            position: 'relative',
            aspectRatio: '16 / 10',
            overflow: 'hidden',
            backgroundColor: 'var(--color-background-muted)',
          }}
        >
          <img
            src={course.coverUrl}
            alt={course.title}
            loading="lazy"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
              transition: 'transform 200ms ease',
            }}
            className="course-card-cover"
          />
          <div
            style={{
              position: 'absolute',
              top: 12,
              left: 12,
              display: 'flex',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <Badge
              label={course.isFree ? '免费' : FORMAT_LABEL[course.format]}
              style={{
                backgroundColor:
                  course.format === 'open' || course.isFree
                    ? 'var(--geist-blue-100)'
                    : 'var(--geist-gray-100)',
                color:
                  course.format === 'open' || course.isFree
                    ? 'var(--geist-blue-800)'
                    : 'var(--geist-gray-900)',
              }}
            />
            {course.isNew && (
              <Badge
                label="新课"
                style={{ backgroundColor: 'var(--geist-amber-100)', color: 'var(--geist-amber-900)' }}
              />
            )}
          </div>
        </div>

        <Stack gap={2} style={{ padding: 'var(--spacing-4)', flex: 1 }}>
          <Text type="supporting" size="sm" color="secondary">
            {course.teacherName}
            {course.subject ? ` · ${course.subject}` : ''}
          </Text>

          <Text type="label" weight="semibold" maxLines={2} style={{ lineHeight: 1.4, minHeight: '2.8em' }}>
            {course.title}
          </Text>

          <Text type="supporting" size="sm" color="secondary" maxLines={2} style={{ lineHeight: 1.5 }}>
            {course.description}
          </Text>

          <div
            style={{
              marginTop: 'auto',
              paddingTop: 'var(--spacing-3)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {course.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  style={{
                    fontSize: 12,
                    lineHeight: '18px',
                    padding: '2px 8px',
                    borderRadius: 9999,
                    backgroundColor: 'var(--geist-gray-100)',
                    color: 'var(--geist-gray-800)',
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                color: 'var(--color-text-secondary)',
                fontSize: 13,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Star size={14} fill="var(--geist-amber-600)" color="var(--geist-amber-600)" />
                <strong style={{ color: 'var(--color-text-primary)' }}>{course.rating.toFixed(1)}</strong>
                <span>({course.ratingCount})</span>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Users size={14} />
                  {formatStudents(course.students)}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Clock size={14} />
                  {course.durationLabel}
                </span>
              </span>
            </div>
          </div>
        </Stack>
      </article>
    </Link>
  );
}

function formatStudents(n: number): string {
  if (n >= 10000) return `${(n / 10000).toFixed(1)} 万`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}
