import type { CourseCategory } from '../types';
import { COURSE_CATEGORIES } from '../data/catalog';

interface CategoryPillsProps {
  active: CourseCategory;
  onChange: (category: CourseCategory) => void;
  counts?: Partial<Record<CourseCategory, number>>;
}

export function CategoryPills({ active, onChange, counts }: CategoryPillsProps) {
  return (
    <div
      role="tablist"
      aria-label="课程分类"
      style={{
        display: 'flex',
        gap: 8,
        overflowX: 'auto',
        paddingBottom: 4,
        scrollbarWidth: 'thin',
      }}
    >
      {COURSE_CATEGORIES.map((cat) => {
        const isActive = active === cat.id;
        const count = counts?.[cat.id];
        return (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(cat.id)}
            style={{
              flex: '0 0 auto',
              height: 40,
              paddingInline: 16,
              borderRadius: 9999,
              border: isActive ? '1px solid var(--geist-gray-1000)' : '1px solid var(--color-border)',
              backgroundColor: isActive ? 'var(--geist-gray-1000)' : 'var(--color-background-surface)',
              color: isActive ? '#fff' : 'var(--color-text-primary)',
              fontSize: 14,
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'background-color 150ms ease, color 150ms ease, border-color 150ms ease',
              whiteSpace: 'nowrap',
            }}
          >
            {cat.label}
            {typeof count === 'number' ? (
              <span style={{ marginLeft: 6, opacity: 0.72 }}>{count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
