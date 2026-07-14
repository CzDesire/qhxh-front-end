import type { CourseDto } from '@qhxh/types';
import { Card, Grid, Heading, Stack, Text } from '@qhxh/ui';

interface CourseSectionProps {
  courses: CourseDto[];
}

export function CourseSection({ courses }: CourseSectionProps) {
  if (courses.length === 0) return null;

  return (
    <Stack gap={3}>
      <Heading level={3}>Public Courses</Heading>
      <Grid columns={{ minWidth: 240, max: 3 }} gap={4}>
        {courses.map((course) => (
          <Card key={course.id} padding={0} style={{ overflow: 'hidden' }}>
            {course.coverUrl ? (
              <img
                src={course.coverUrl}
                alt={course.title}
                style={{
                  width: '100%',
                  aspectRatio: '16 / 9',
                  objectFit: 'cover',
                }}
              />
            ) : (
              <div
                style={{
                  width: '100%',
                  aspectRatio: '16 / 9',
                  backgroundColor: 'var(--color-background-muted)',
                }}
              />
            )}
            <Stack gap={1} style={{ padding: 'var(--spacing-4)' }}>
              <Text type="label" weight="medium" maxLines={1}>
                {course.title}
              </Text>
              {course.teacherName && <Text type="supporting">{course.teacherName}</Text>}
            </Stack>
          </Card>
        ))}
      </Grid>
    </Stack>
  );
}
