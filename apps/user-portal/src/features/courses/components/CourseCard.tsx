import { Link } from 'react-router-dom';
import { Clock, Play } from 'lucide-react';
import { Badge, Stack, Text } from '@qhxh/ui';
import type { CourseCatalogItem } from '../types';
import { examLabel, formLabel } from '../hooks/useCourseCatalog';

interface CourseCardProps {
  course: CourseCatalogItem;
}

export function CourseCard({ course }: CourseCardProps) {
  const collectionHint =
    course.collections.length === 1
      ? course.collections[0].title
      : course.collections.length > 1
        ? `${course.collections[0].title} +${course.collections.length - 1}`
        : null;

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
          borderRadius: 14,
          overflow: 'hidden',
          backgroundColor: 'var(--color-background-surface)',
          border: '1px solid var(--color-border)',
          boxShadow: '0 1px 2px rgba(15, 15, 15, 0.04)',
        }}
      >
        <div
          style={{
            position: 'relative',
            aspectRatio: '16 / 9',
            overflow: 'hidden',
            backgroundColor: '#111',
          }}
        >
          {course.coverUrl ? (
            <img
              src={course.coverUrl}
              alt=""
              loading="lazy"
              className="course-card-cover"
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          ) : (
            <div
              style={{
                width: '100%',
                height: '100%',
                background: 'linear-gradient(145deg, #1a1a1a 0%, #2a241c 55%, #3a2f22 100%)',
              }}
            />
          )}
          <div
            className="course-card-play"
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'linear-gradient(180deg, transparent 40%, rgba(0,0,0,0.45) 100%)',
            }}
          >
            <span
              style={{
                width: 44,
                height: 44,
                borderRadius: 999,
                background: 'rgba(255,255,255,0.92)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#111',
              }}
            >
              <Play size={18} fill="currentColor" />
            </span>
          </div>
          {typeof course.episode === 'number' ? (
            <span className="course-card-ep">{`第 ${course.episode} 集`}</span>
          ) : null}
          <span className="course-card-duration">
            <Clock size={12} />
            {course.durationLabel}
          </span>
        </div>

        <Stack gap={2} style={{ padding: '14px 14px 16px', flex: 1 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <Badge
              label={examLabel(course.examType)}
              style={{ backgroundColor: 'var(--geist-gray-100)', color: 'var(--geist-gray-900)' }}
            />
            <Badge
              label={formLabel(course.contentForm)}
              style={{ backgroundColor: 'var(--geist-amber-100)', color: 'var(--geist-amber-900)' }}
            />
            {course.isFree ? (
              <Badge
                label="免费"
                style={{ backgroundColor: 'var(--geist-blue-100)', color: 'var(--geist-blue-800)' }}
              />
            ) : (
              <Badge label="会员" style={{ backgroundColor: 'var(--geist-gray-100)' }} />
            )}
          </div>

          <Text
            type="label"
            weight="semibold"
            maxLines={2}
            style={{ lineHeight: 1.4, minHeight: '2.8em' }}
          >
            {course.title}
          </Text>

          <Text type="supporting" size="sm" color="secondary" maxLines={1}>
            {course.teacherName}
            {collectionHint ? ` · ${collectionHint}` : ''}
          </Text>
        </Stack>
      </article>
    </Link>
  );
}
