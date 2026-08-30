import { Heading, Stack, Text } from '@qhxh/ui';
import type { CourseCatalogItem } from '../types';
import { CourseCard } from './CourseCard';

interface PopularCoursesProps {
  courses: CourseCatalogItem[];
  title?: string;
  subtitle?: string;
}

export function PopularCourses({
  courses,
  title = '热门与推荐',
  subtitle = '最近加入课程中心的录播',
}: PopularCoursesProps) {
  if (courses.length === 0) return null;

  return (
    <section style={{ paddingBlock: 'var(--spacing-8)' }}>
      <div style={{ maxWidth: 1120, margin: '0 auto', paddingInline: 'var(--spacing-6)' }}>
        <Stack gap={2} style={{ marginBottom: 'var(--spacing-6)' }}>
          <Heading
            level={2}
            style={{ fontSize: 'clamp(24px, 3vw, 32px)', letterSpacing: '-0.02em' }}
          >
            {title}
          </Heading>
          <Text type="body" color="secondary">
            {subtitle}
          </Text>
        </Stack>

        <div
          className="popular-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: 'var(--spacing-4)',
          }}
        >
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      </div>
    </section>
  );
}
