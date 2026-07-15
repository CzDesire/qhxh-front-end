import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
import { useAuthStore } from '@qhxh/auth';
import {
  FALLBACK_CAROUSEL,
  FALLBACK_TEACHERS,
  FALLBACK_SCOREBOARD,
  FALLBACK_TESTIMONIALS,
} from '../data/fallback';
import type {
  CarouselDto,
  CourseDto,
  ScoreBoardCaseDto,
  TeacherDto,
  TestimonialDto,
} from '@qhxh/types';

type PaginatedResponse<T> = { rows?: T[] };

function normalizeRows<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data;
  const paginated = data as PaginatedResponse<T> | undefined;
  return paginated?.rows ?? [];
}

async function fetchHomeList<T>(url: string, fallback: T[]): Promise<T[]> {
  try {
    const response = await apiClient.get(url);
    const payload = response.data ?? response;
    const rows = normalizeRows<T>(payload);
    return rows.length > 0 ? rows : fallback;
  } catch {
    return fallback;
  }
}

export function useHomeData() {
  const token = useAuthStore((s) => s.accessToken);
  const hydrated = useAuthStore((s) => s.hydrated);
  const isAnonymous = hydrated && !token;

  const carousel = useQuery({
    queryKey: ['home', 'carousel'],
    queryFn: () => fetchHomeList<CarouselDto>('/home/carousel', FALLBACK_CAROUSEL),
    enabled: !isAnonymous,
    initialData: isAnonymous ? FALLBACK_CAROUSEL : undefined,
  });
  const teachers = useQuery({
    queryKey: ['home', 'teachers'],
    queryFn: () => fetchHomeList<TeacherDto>('/home/teachers', FALLBACK_TEACHERS),
    enabled: !isAnonymous,
    initialData: isAnonymous ? FALLBACK_TEACHERS : undefined,
  });
  const scoreBoard = useQuery({
    queryKey: ['home', 'scoreBoard'],
    queryFn: () => fetchHomeList<ScoreBoardCaseDto>('/home/scoreBoard', FALLBACK_SCOREBOARD),
    enabled: !isAnonymous,
    initialData: isAnonymous ? FALLBACK_SCOREBOARD : undefined,
  });
  const courses = useQuery({
    queryKey: ['home', 'courses'],
    queryFn: () => fetchHomeList<CourseDto>('/home/courses', []),
    enabled: !isAnonymous,
    initialData: isAnonymous ? [] : undefined,
  });
  const testimonials = useQuery({
    queryKey: ['home', 'testimonials'],
    queryFn: () => fetchHomeList<TestimonialDto>('/home/testimonials', FALLBACK_TESTIMONIALS),
    enabled: !isAnonymous,
    initialData: isAnonymous ? FALLBACK_TESTIMONIALS : undefined,
  });

  return { carousel, teachers, scoreBoard, courses, testimonials };
}
