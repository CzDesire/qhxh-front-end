import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
import { FALLBACK_COURSES } from '../data/catalog';
import type { CourseCatalogItem, CourseCategory } from '../types';

async function fetchCourses(): Promise<CourseCatalogItem[]> {
  try {
    const response = await apiClient.get('/courses');
    const payload = response.data ?? response;
    const rows = Array.isArray(payload)
      ? payload
      : Array.isArray((payload as { rows?: unknown }).rows)
        ? (payload as { rows: CourseCatalogItem[] }).rows
        : Array.isArray((payload as { data?: unknown }).data)
          ? (payload as { data: CourseCatalogItem[] }).data
          : [];

    return rows.length > 0 ? rows : FALLBACK_COURSES;
  } catch {
    return FALLBACK_COURSES;
  }
}

export function useCourseCatalog(options?: {
  category?: CourseCategory;
  search?: string;
}) {
  const category = options?.category ?? 'all';
  const search = (options?.search ?? '').trim().toLowerCase();

  const query = useQuery({
    queryKey: ['courses', 'catalog'],
    queryFn: fetchCourses,
    staleTime: 5 * 60 * 1000,
    initialData: FALLBACK_COURSES,
  });

  const filtered = useMemo(() => {
    const list = query.data ?? FALLBACK_COURSES;
    return list.filter((course) => {
      if (category !== 'all' && course.category !== category) return false;
      if (!search) return true;
      const haystack = [
        course.title,
        course.description,
        course.teacherName,
        course.subject,
        ...course.tags,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(search);
    });
  }, [query.data, category, search]);

  const popular = useMemo(
    () => (query.data ?? FALLBACK_COURSES).filter((c) => c.isPopular).slice(0, 8),
    [query.data],
  );

  const newest = useMemo(
    () => (query.data ?? FALLBACK_COURSES).filter((c) => c.isNew).slice(0, 6),
    [query.data],
  );

  return {
    ...query,
    courses: filtered,
    popular,
    newest,
    total: filtered.length,
  };
}
