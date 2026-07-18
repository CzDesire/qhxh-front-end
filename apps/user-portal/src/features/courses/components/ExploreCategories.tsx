import { Link } from 'react-router-dom';
import {
  BookOpen,
  FileText,
  GraduationCap,
  Headphones,
  Library,
  Sparkles,
  Video,
} from 'lucide-react';
import { Heading, Stack, Text } from '@qhxh/ui';
import { COURSE_CATEGORIES } from '../data/catalog';
import type { CourseCategory } from '../types';

const ICONS: Record<Exclude<CourseCategory, 'all'>, React.ComponentType<{ size?: number }>> = {
  open: Video,
  recorded: Headphones,
  ielts: BookOpen,
  alevel: GraduationCap,
  jijing: Sparkles,
  materials: FileText,
};

interface ExploreCategoriesProps {
  onSelectCategory?: (category: CourseCategory) => void;
}

export function ExploreCategories({ onSelectCategory }: ExploreCategoriesProps) {
  const items = COURSE_CATEGORIES.filter((c) => c.id !== 'all');

  return (
    <section
      style={{
        paddingBlock: 'var(--spacing-12)',
        backgroundColor: 'var(--geist-background-200)',
      }}
    >
      <div style={{ maxWidth: 1120, margin: '0 auto', paddingInline: 'var(--spacing-6)' }}>
        <Stack gap={2} style={{ marginBottom: 'var(--spacing-6)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Library size={20} />
            <Heading level={2} style={{ fontSize: 'clamp(24px, 3vw, 32px)', letterSpacing: '-0.02em' }}>
              探索课程分类
            </Heading>
          </div>
          <Text type="body" color="secondary">
            按学习场景快速进入对应专区
          </Text>
        </Stack>

        <div
          className="explore-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 'var(--spacing-4)',
          }}
        >
          {items.map((cat) => {
            const Icon = ICONS[cat.id as Exclude<CourseCategory, 'all'>];
            const content = (
              <article
                className="explore-card"
                style={{
                  height: '100%',
                  padding: 'var(--spacing-5)',
                  borderRadius: 12,
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-background-surface)',
                  transition: 'box-shadow 200ms ease, transform 200ms ease',
                }}
              >
                <Stack gap={3}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 10,
                      display: 'grid',
                      placeItems: 'center',
                      backgroundColor: 'var(--geist-gray-100)',
                      color: 'var(--geist-gray-1000)',
                    }}
                  >
                    <Icon size={20} />
                  </div>
                  <Text type="label" weight="semibold" size="lg">
                    {cat.label}
                  </Text>
                  <Text type="supporting" color="secondary">
                    {cat.description}
                  </Text>
                </Stack>
              </article>
            );

            if (cat.href && !onSelectCategory) {
              return (
                <Link
                  key={cat.id}
                  to={cat.href}
                  style={{ textDecoration: 'none', color: 'inherit' }}
                  className="explore-link"
                >
                  {content}
                </Link>
              );
            }

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory?.(cat.id)}
                className="explore-link"
                style={{
                  textAlign: 'left',
                  padding: 0,
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  color: 'inherit',
                }}
              >
                {content}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
