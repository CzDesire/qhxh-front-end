import { Card, Heading, Stack, Text } from '@qhxh/ui';
import type { TeacherDto } from '@qhxh/types';

interface TeacherSectionProps {
  teachers: TeacherDto[];
}

export function TeacherSection({ teachers }: TeacherSectionProps) {
  if (teachers.length === 0) return null;

  return (
    <Stack gap={3}>
      <Heading level={3}>Featured Teachers</Heading>
      <Stack
        direction="horizontal"
        gap={4}
        style={{
          overflowX: 'auto',
          paddingBottom: 'var(--spacing-2)',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        }}
      >
        {teachers.map((teacher) => (
          <Card
            key={teacher.id}
            padding={4}
            style={{ minWidth: 160, flexShrink: 0, textAlign: 'center' }}
          >
            {teacher.avatar ? (
              <img
                src={teacher.avatar}
                alt={teacher.name}
                style={{
                  width: 64,
                  height: 64,
                  margin: '0 auto',
                  borderRadius: '50%',
                  border: '1px solid var(--color-border)',
                  objectFit: 'cover',
                }}
              />
            ) : (
              <Stack
                vAlign="center"
                hAlign="center"
                style={{
                  width: 64,
                  height: 64,
                  margin: '0 auto',
                  borderRadius: '50%',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-background-muted)',
                }}
              >
                <Heading level={3}>{teacher.name[0]}</Heading>
              </Stack>
            )}
            <Text type="label" weight="medium" style={{ marginTop: 'var(--spacing-3)' }}>
              {teacher.name}
            </Text>
            {teacher.title && <Text type="supporting">{teacher.title}</Text>}
          </Card>
        ))}
      </Stack>
    </Stack>
  );
}
