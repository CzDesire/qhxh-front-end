import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Thinking } from '@qhxh/ui';
import { CoursesHero } from '../../features/courses/components/CoursesHero';
import { PathwayCards } from '../../features/courses/components/PathwayCards';
import { PopularCourses } from '../../features/courses/components/PopularCourses';
import { CourseCatalogSection } from '../../features/courses/components/CourseCatalogSection';
import { ExploreCategories } from '../../features/courses/components/ExploreCategories';
import { CoursesCTA } from '../../features/courses/components/CoursesCTA';
import { FALLBACK_COURSES } from '../../features/courses/data/catalog';
import { useCourseCatalog } from '../../features/courses/hooks/useCourseCatalog';
import type { CourseCategory } from '../../features/courses/types';
import '../../features/courses/courses.css';

const VALID_TABS: CourseCategory[] = [
  'all',
  'open',
  'recorded',
  'ielts',
  'alevel',
  'jijing',
  'materials',
];

function parseTab(value: string | null): CourseCategory {
  if (value && VALID_TABS.includes(value as CourseCategory)) {
    return value as CourseCategory;
  }
  return 'all';
}

export default function CoursesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [category, setCategory] = useState<CourseCategory>(() => parseTab(searchParams.get('tab')));

  const { courses, popular, newest, total, isLoading, isFetching } = useCourseCatalog({
    category,
    search,
  });

  // Sync URL → state when browser navigation changes params
  useEffect(() => {
    setCategory(parseTab(searchParams.get('tab')));
    const q = searchParams.get('search') ?? '';
    setSearch((prev) => (prev === q ? prev : q));
  }, [searchParams]);

  // Debounced URL sync for search + immediate for tab
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (category === 'all') next.delete('tab');
      else next.set('tab', category);

      if (search.trim()) next.set('search', search.trim());
      else next.delete('search');

      if (next.toString() !== searchParams.toString()) {
        setSearchParams(next, { replace: true });
      }
    }, 250);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-sync when filter inputs change
  }, [category, search]);

  const counts = useMemo(() => {
    const base = FALLBACK_COURSES;
    const result: Partial<Record<CourseCategory, number>> = {
      all: base.length,
    };
    for (const item of base) {
      result[item.category] = (result[item.category] ?? 0) + 1;
    }
    return result;
  }, []);

  const handleCategoryChange = (next: CourseCategory, scrollToCatalog = false) => {
    setCategory(next);
    if (scrollToCatalog) {
      requestAnimationFrame(() => {
        document
          .getElementById('course-catalog')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  if (isLoading && courses.length === 0) {
    return <Thinking variant="page" />;
  }

  return (
    <div style={{ backgroundColor: 'var(--color-background-surface)' }}>
      <CoursesHero
        search={search}
        onSearchChange={setSearch}
        total={total || courses.length || FALLBACK_COURSES.length}
      />

      <PathwayCards />

      <PopularCourses courses={popular} />

      {newest.length > 0 ? (
        <PopularCourses courses={newest} title="新上线" subtitle="最新加入课程中心的内容" />
      ) : null}

      <CourseCatalogSection
        courses={courses}
        category={category}
        onCategoryChange={(next) => handleCategoryChange(next)}
        search={search}
        onClearSearch={() => setSearch('')}
        counts={counts}
      />

      <ExploreCategories onSelectCategory={(next) => handleCategoryChange(next, true)} />

      <CoursesCTA />

      {isFetching ? (
        <span
          style={{
            position: 'fixed',
            bottom: 88,
            right: 20,
            fontSize: 12,
            color: 'var(--color-text-secondary)',
            pointerEvents: 'none',
          }}
        >
          更新中…
        </span>
      ) : null}
    </div>
  );
}
