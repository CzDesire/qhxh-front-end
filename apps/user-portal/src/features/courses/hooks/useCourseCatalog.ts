import { useQuery } from '@tanstack/react-query';
import {
  COURSE_CONTENT_FORM_LABEL,
  COURSE_EXAM_TYPE_LABEL,
  type CourseContentForm,
  type CourseExamType,
} from '@qhxh/types';
import { fetchCourseList, type CourseApiItem, type CourseListQuery } from '../api';
import type { CourseCatalogItem } from '../types';

/** 合集叠图固定 3 层；封面不足时用第一张补齐，避免看起来像单集。 */
export function stackCoverUrls(
  covers?: Array<string | null | undefined>,
  fallback?: string | null,
): string[] {
  const unique: string[] = [];
  for (const url of [...(covers ?? []), fallback]) {
    if (url && !unique.includes(url)) unique.push(url);
  }
  if (unique.length === 0) return [];
  while (unique.length < 3) unique.push(unique[0]);
  return unique.slice(0, 3);
}

const EXAM_TYPES: CourseExamType[] = ['ielts', 'alevel', 'other'];
const CONTENT_FORMS: CourseContentForm[] = ['open', 'lecture', 'skill', 'mock'];

export function isExamType(value: string | null | undefined): value is CourseExamType {
  return Boolean(value && EXAM_TYPES.includes(value as CourseExamType));
}

export function isContentForm(value: string | null | undefined): value is CourseContentForm {
  return Boolean(value && CONTENT_FORMS.includes(value as CourseContentForm));
}

export function formatDuration(sec?: number | null): string {
  if (sec == null || sec <= 0) return '';
  const m = Math.round(sec / 60);
  if (m < 1) return `${sec} 秒`;
  return m >= 60 ? `${Math.floor(m / 60)} 小时 ${m % 60} 分钟` : `${m} 分钟`;
}

export function mapApiCourse(c: CourseApiItem, collectionId?: number): CourseCatalogItem {
  const examType: CourseExamType = isExamType(c.examType) ? c.examType : 'other';
  const contentForm: CourseContentForm = isContentForm(c.contentForm) ? c.contentForm : 'open';
  const params = collectionId ? `?collection=${collectionId}` : '';
  return {
    id: String(c.id),
    title: c.title,
    description: c.description || '',
    coverUrl: c.coverUrl || '',
    teacherName: c.teacherName || '启汇曦和',
    examType,
    contentForm,
    durationSeconds: c.videoDuration ?? null,
    durationLabel: formatDuration(c.videoDuration) || (c.hasVideo ? '录播' : '待上传'),
    isFree: c.isFree === true || c.needPaid === 0,
    hasVideo: Boolean(c.hasVideo),
    episode: c.episode,
    collections: c.collections ?? [],
    href: `/courses/recorded/${c.id}${params}`,
    createdAt: c.createdAt,
  };
}

export function examLabel(type: CourseExamType): string {
  return COURSE_EXAM_TYPE_LABEL[type];
}

export function formLabel(type: CourseContentForm): string {
  return COURSE_CONTENT_FORM_LABEL[type];
}

export function useCourseCatalog(query: CourseListQuery) {
  const pageNum = query.pageNum ?? 1;
  const pageSize = query.pageSize ?? 12;

  const listQuery = useQuery({
    queryKey: ['courses', 'catalog', query],
    queryFn: () => fetchCourseList(query),
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });

  const rows = (listQuery.data?.rows ?? []).map((row) => mapApiCourse(row, query.collectionId));

  return {
    ...listQuery,
    courses: rows,
    total: listQuery.data?.total ?? 0,
    pageNum: listQuery.data?.pageNum ?? pageNum,
    pageSize: listQuery.data?.pageSize ?? pageSize,
  };
}

export function useLatestCourses(limit = 6) {
  return useQuery({
    queryKey: ['courses', 'latest', limit],
    queryFn: async () => {
      const res = await fetchCourseList({ pageNum: 1, pageSize: limit });
      return res.rows.map((row) => mapApiCourse(row));
    },
    staleTime: 60_000,
  });
}
