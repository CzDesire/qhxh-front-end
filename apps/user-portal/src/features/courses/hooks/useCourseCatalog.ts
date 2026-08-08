import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchCourseList, type CourseApiItem } from '../api';
import { FALLBACK_COURSES } from '../data/catalog';
import type { CourseCatalogItem, CourseCategory, CourseFormat } from '../types';

function mapApiCourse(c: CourseApiItem): CourseCatalogItem {
  const isLive = (c.courseType || '').toLowerCase() === 'live';
  const format: CourseFormat = isLive ? 'live' : 'recorded';
  const category: Exclude<CourseCategory, 'all'> = isLive ? 'open' : 'recorded';
  const free = c.needPaid === 0;
  const durationLabel =
    c.videoDuration && c.videoDuration > 0
      ? c.videoDuration >= 3600
        ? `${Math.floor(c.videoDuration / 3600)} 小时`
        : `${Math.max(1, Math.round(c.videoDuration / 60))} 分钟`
      : isLive
        ? '直播'
        : '录播';

  return {
    id: String(c.id),
    title: c.title,
    description: c.description || '',
    coverUrl: c.coverUrl || (isLive ? '/course-open.svg' : '/course-recorded.svg'),
    teacherName: c.teacherName || '启汇曦和',
    category,
    format,
    subject: isLive ? '直播课' : '录播课',
    durationLabel,
    students: 0,
    rating: 5,
    ratingCount: 0,
    tags: [free ? '免费' : '会员', c.hasVideo ? '可在线播放' : isLive ? '直播' : '待上传视频'],
    level: free ? '入门' : '进阶',
    isFree: free,
    isPopular: free || Boolean(c.hasVideo),
    isNew: Boolean(c.hasVideo),
    href: isLive ? `/courses?tab=open` : `/courses/recorded/${c.id}`,
  };
}

async function fetchCourses(): Promise<CourseCatalogItem[]> {
  try {
    const rows = await fetchCourseList();
    if (rows.length > 0) {
      return rows.map(mapApiCourse);
    }
    return FALLBACK_COURSES;
  } catch {
    return FALLBACK_COURSES;
  }
}

export function useCourseCatalog(options?: { category?: CourseCategory; search?: string }) {
  const category = options?.category ?? 'all';
  const search = (options?.search ?? '').trim().toLowerCase();

  const query = useQuery({
    queryKey: ['courses', 'catalog'],
    queryFn: fetchCourses,
    staleTime: 5 * 60 * 1000,
  });

  const filtered = useMemo(() => {
    const list = query.data ?? [];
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
    () => (query.data ?? []).filter((c) => c.isPopular).slice(0, 8),
    [query.data],
  );

  const newest = useMemo(() => (query.data ?? []).filter((c) => c.isNew).slice(0, 6), [query.data]);

  return {
    ...query,
    courses: filtered,
    popular,
    newest,
    total: filtered.length,
  };
}
