import { apiClient } from '../../lib/api';

/** 后端课程（公开视图，不含可播 URL） */
export interface CourseApiItem {
  id: number;
  title: string;
  courseType?: string;
  coverUrl?: string | null;
  description?: string | null;
  hasVideo?: boolean;
  videoUrl?: string | null;
  videoDuration?: number | null;
  needPaid?: number;
  trialSeconds?: number;
  liveUrl?: string | null;
  teacherName?: string | null;
  sortOrder?: number;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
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
  // interceptor already returns data payload; keep defensive for raw axios
  if (response && typeof response === 'object' && 'data' in (response as object)) {
    const r = response as { data?: T };
    return (r.data ?? response) as T;
  }
  return response as T;
}

export async function fetchCourseList(pageNum = 1, pageSize = 50): Promise<CourseApiItem[]> {
  const response = await apiClient.get('/api/v1/courses', { params: { pageNum, pageSize } });
  const payload = unwrap<{ rows?: CourseApiItem[] } | CourseApiItem[]>(response);
  if (Array.isArray(payload)) return payload;
  return payload?.rows ?? [];
}

export async function fetchCourseDetail(id: string | number): Promise<CourseApiItem> {
  const response = await apiClient.get(`/api/v1/courses/${id}`);
  return unwrap<CourseApiItem>(response);
}

export async function fetchCourseVideo(id: string | number): Promise<CourseVideoResponse> {
  const response = await apiClient.get(`/api/v1/courses/${id}/video`);
  return unwrap<CourseVideoResponse>(response);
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
