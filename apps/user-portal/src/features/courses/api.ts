import { apiClient } from '../../lib/api';
import type { CourseCollectionDetail, CourseCollectionSummary } from './types';

/** 后端课程（公开视图，不含可播 URL） */
export interface CourseApiItem {
  id: number;
  title: string;
  courseType?: string;
  examType?: string;
  contentForm?: string;
  coverUrl?: string | null;
  description?: string | null;
  hasVideo?: boolean;
  videoUrl?: string | null;
  videoDuration?: number | null;
  needPaid?: number;
  isFree?: boolean;
  trialSeconds?: number;
  liveUrl?: string | null;
  teacherName?: string | null;
  sortOrder?: number;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
  episode?: number;
  collections?: Array<{
    id: number;
    title: string;
    coverUrl?: string | null;
    episode?: number;
    episodeCount?: number;
  }>;
}

export interface CourseListQuery {
  keyword?: string;
  examType?: string;
  contentForm?: string;
  collectionId?: number;
  pageNum?: number;
  pageSize?: number;
}

export interface CourseListResponse {
  rows: CourseApiItem[];
  total: number;
  pageNum: number;
  pageSize: number;
}

export interface CourseVideoResponse {
  courseId: number;
  playUrl: string;
  type: string;
  trial: boolean;
  trialSeconds: number;
  expiresIn: number;
  durationSeconds?: number | null;
  title?: string;
}

export interface PlaybackProgress {
  courseId: number;
  progressSeconds: number;
  completed: boolean;
}

function unwrap<T>(response: unknown): T {
  if (response && typeof response === 'object' && 'data' in (response as object)) {
    const r = response as { data?: T };
    return (r.data ?? response) as T;
  }
  return response as T;
}

export async function fetchCourseList(query: CourseListQuery = {}): Promise<CourseListResponse> {
  const response = await apiClient.get('/api/v1/courses', {
    params: {
      pageNum: query.pageNum ?? 1,
      pageSize: query.pageSize ?? 12,
      keyword: query.keyword || undefined,
      examType: query.examType || undefined,
      contentForm: query.contentForm || undefined,
      collectionId: query.collectionId || undefined,
    },
  });
  const payload = unwrap<
    | { rows?: CourseApiItem[]; total?: number; pageNum?: number; pageSize?: number }
    | CourseApiItem[]
  >(response);
  if (Array.isArray(payload)) {
    return { rows: payload, total: payload.length, pageNum: 1, pageSize: payload.length };
  }
  return {
    rows: payload?.rows ?? [],
    total: Number(payload?.total ?? 0),
    pageNum: Number(payload?.pageNum ?? query.pageNum ?? 1),
    pageSize: Number(payload?.pageSize ?? query.pageSize ?? 12),
  };
}

export async function fetchCourseDetail(id: string | number): Promise<CourseApiItem> {
  const response = await apiClient.get(`/api/v1/courses/${id}`);
  return unwrap<CourseApiItem>(response);
}

export async function fetchCourseVideo(id: string | number): Promise<CourseVideoResponse> {
  const response = await apiClient.get(`/api/v1/courses/${id}/video`);
  return unwrap<CourseVideoResponse>(response);
}

export interface CourseCollectionListQuery {
  keyword?: string;
  examType?: string;
  contentForm?: string;
}

export async function fetchCourseCollections(
  query: CourseCollectionListQuery = {},
): Promise<CourseCollectionSummary[]> {
  const response = await apiClient.get('/api/v1/course-collections', {
    params: {
      keyword: query.keyword || undefined,
      examType: query.examType || undefined,
      contentForm: query.contentForm || undefined,
    },
  });
  const payload = unwrap<CourseCollectionSummary[] | { rows?: CourseCollectionSummary[] }>(
    response,
  );
  if (Array.isArray(payload)) return payload;
  return payload?.rows ?? [];
}

export async function fetchCourseCollection(id: string | number): Promise<CourseCollectionDetail> {
  const response = await apiClient.get(`/api/v1/course-collections/${id}`);
  return unwrap<CourseCollectionDetail>(response);
}

export async function fetchPlaybackProgress(courseId: string | number): Promise<PlaybackProgress> {
  const response = await apiClient.get('/api/v1/me/playback-progress', {
    params: { courseId },
  });
  return unwrap<PlaybackProgress>(response);
}

export async function savePlaybackProgress(
  courseId: string | number,
  progressSeconds: number,
): Promise<void> {
  await apiClient.post('/api/v1/me/playback-progress', {
    courseId: Number(courseId),
    progressSeconds: Math.floor(progressSeconds),
  });
}
