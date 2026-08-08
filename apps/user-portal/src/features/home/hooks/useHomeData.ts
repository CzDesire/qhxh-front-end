import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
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

type LooseRecord = Record<string, unknown>;

type HomeAggregate = {
  carousels?: unknown;
  carousel?: unknown;
  teachers?: unknown;
  testimonials?: unknown;
  scoreCases?: unknown;
  scoreBoard?: unknown;
  courses?: unknown;
};

function asArray<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === 'object') {
    const p = data as { rows?: T[]; data?: T[] };
    if (Array.isArray(p.rows)) return p.rows;
    if (Array.isArray(p.data)) return p.data;
  }
  return [];
}

function pickStr(...vals: unknown[]): string {
  for (const v of vals) {
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return '';
}

function isEnabledStatus(raw: LooseRecord): boolean {
  if (typeof raw.isEnabled === 'boolean') return raw.isEnabled;
  const status = raw.status;
  if (status === undefined || status === null) return true;
  const s = String(status).toLowerCase();
  return s === '0' || s === 'active' || s === 'published' || s === 'true';
}

/** 后端可能返回空 avatar / 字符串 subjects；用本地宣传图与数组字段补齐 */
function normalizeTeacher(raw: TeacherDto, index: number): TeacherDto {
  const r = raw as TeacherDto & LooseRecord;
  const fallback = FALLBACK_TEACHERS[index % FALLBACK_TEACHERS.length]!;
  const byName = FALLBACK_TEACHERS.find((t) => t.name === raw.name);
  const seed = byName || fallback;
  const subjects = Array.isArray(raw.subjects)
    ? raw.subjects
    : typeof r.subjects === 'string'
      ? String(r.subjects)
          .split(/[,，]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : seed.subjects;

  return {
    ...raw,
    name: pickStr(raw.name, r.displayName, seed.name) || seed.name,
    avatar: pickStr(raw.avatar, r.avatarUrl, seed.avatar),
    subjects: subjects?.length ? subjects : seed.subjects,
    title: pickStr(raw.title, seed.title) || undefined,
    introduction: pickStr(raw.introduction, r.intro, seed.introduction) || undefined,
    displayOrder:
      typeof raw.displayOrder === 'number'
        ? raw.displayOrder
        : typeof r.sortOrder === 'number'
          ? (r.sortOrder as number)
          : seed.displayOrder,
  };
}

function normalizeCarousel(raw: CarouselDto): CarouselDto | null {
  const r = raw as CarouselDto & LooseRecord;
  if (!isEnabledStatus(r)) return null;
  const title = pickStr(raw.title);
  const imageUrl = pickStr(raw.imageUrl, r.image_url);
  if (!title && !imageUrl) return null;
  return {
    id: Number(raw.id) || 0,
    title: title || '启汇曦和',
    subtitle: pickStr(raw.subtitle, r.subTitle) || undefined,
    imageUrl: imageUrl || '',
    linkUrl: pickStr(raw.linkUrl, r.link_url) || undefined,
    buttonText: pickStr(raw.buttonText, r.button_text) || undefined,
    sortOrder: Number(raw.sortOrder ?? r.sort_order ?? 0) || 0,
    isEnabled: true,
  };
}

function normalizeTestimonial(raw: TestimonialDto, index: number): TestimonialDto | null {
  const r = raw as TestimonialDto & LooseRecord;
  if (!isEnabledStatus(r)) return null;
  const seed = FALLBACK_TESTIMONIALS[index % FALLBACK_TESTIMONIALS.length]!;
  const nickname = pickStr(raw.nickname, r.studentName, r.student_name, seed.nickname);
  const content = pickStr(raw.content, seed.content);
  if (!nickname && !content) return null;
  return {
    id: Number(raw.id) || index + 1,
    nickname: nickname || seed.nickname,
    avatar: pickStr(raw.avatar, r.avatarUrl, r.avatar_url, seed.avatar),
    content: content || seed.content,
    courseName: pickStr(raw.courseName, r.scoreText, r.score_text, seed.courseName) || undefined,
    rating: Number(raw.rating || seed.rating || 5) || 5,
    sortOrder: Number(raw.sortOrder ?? r.sort_order ?? index) || index,
    isEnabled: true,
  };
}

function normalizeScoreCase(raw: ScoreBoardCaseDto): ScoreBoardCaseDto | null {
  const r = raw as ScoreBoardCaseDto & LooseRecord;
  if (!isEnabledStatus(r)) return null;
  const studentName = pickStr(raw.studentName, r.student_name);
  if (!studentName) return null;
  const before = raw.beforeScore ?? r.beforeScoreText;
  const after = raw.afterScore ?? r.afterScoreText;
  return {
    id: Number(raw.id) || 0,
    studentName,
    beforeScore: typeof before === 'number' ? before : Number(before) || 0,
    afterScore: typeof after === 'number' ? after : Number(after) || 0,
    examType:
      (pickStr(raw.examType, r.exam_type, 'ielts') as ScoreBoardCaseDto['examType']) || 'ielts',
    subject: pickStr(raw.subject) || undefined,
    testDate: pickStr(raw.testDate, r.test_date) || undefined,
    comment: pickStr(raw.comment, r.summary) || undefined,
    description: pickStr(raw.description, r.detail) || undefined,
  };
}

function normalizeCourse(raw: CourseDto): CourseDto | null {
  const r = raw as CourseDto & LooseRecord;
  if (r.status !== undefined && r.status !== null && !isEnabledStatus(r)) {
    return null;
  }
  const title = pickStr(raw.title);
  if (!title) return null;
  return {
    ...raw,
    id: Number(raw.id) || 0,
    title,
    coverUrl: pickStr(raw.coverUrl, r.cover_url) || undefined,
    description: pickStr(raw.description) || undefined,
    teacherName: pickStr(raw.teacherName, r.teacher_name) || undefined,
    isPublic: true,
    createdAt: pickStr(raw.createdAt, r.created_at) || new Date().toISOString(),
    videoUrl: pickStr(raw.videoUrl, r.video_url) || undefined,
    classinUrl: pickStr(raw.classinUrl, r.liveUrl, r.live_url) || undefined,
    status: 'published',
  };
}

/**
 * 首页 CMS：匿名与登录统一走公开接口 GET /api/v1/home。
 * 仅在接口失败或区块为空时使用本地 fallback，避免未登录永远看不到后台内容。
 */
async function fetchHomeAggregate(): Promise<{
  carousel: CarouselDto[];
  teachers: TeacherDto[];
  testimonials: TestimonialDto[];
  scoreBoard: ScoreBoardCaseDto[];
  courses: CourseDto[];
  fromApi: boolean;
}> {
  try {
    const response = await apiClient.get('/api/v1/home');
    const payload = (response as HomeAggregate) ?? {};
    const carousel = asArray<CarouselDto>(payload.carousels ?? payload.carousel)
      .map(normalizeCarousel)
      .filter((x): x is CarouselDto => Boolean(x))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

    const teachers = asArray<TeacherDto>(payload.teachers).map((t, i) => normalizeTeacher(t, i));

    const testimonials = asArray<TestimonialDto>(payload.testimonials)
      .map((t, i) => normalizeTestimonial(t, i))
      .filter((x): x is TestimonialDto => Boolean(x));

    const scoreBoard = asArray<ScoreBoardCaseDto>(payload.scoreCases ?? payload.scoreBoard)
      .map(normalizeScoreCase)
      .filter((x): x is ScoreBoardCaseDto => Boolean(x));

    const courses = asArray<CourseDto>(payload.courses)
      .map(normalizeCourse)
      .filter((x): x is CourseDto => Boolean(x));

    return {
      carousel: carousel.length > 0 ? carousel : FALLBACK_CAROUSEL,
      teachers: teachers.length > 0 ? teachers : FALLBACK_TEACHERS,
      testimonials: testimonials.length > 0 ? testimonials : FALLBACK_TESTIMONIALS,
      scoreBoard: scoreBoard.length > 0 ? scoreBoard : FALLBACK_SCOREBOARD,
      courses,
      fromApi: true,
    };
  } catch {
    return {
      carousel: FALLBACK_CAROUSEL,
      teachers: FALLBACK_TEACHERS,
      testimonials: FALLBACK_TESTIMONIALS,
      scoreBoard: FALLBACK_SCOREBOARD,
      courses: [],
      fromApi: false,
    };
  }
}

export function useHomeData() {
  const home = useQuery({
    queryKey: ['home', 'aggregate'],
    queryFn: fetchHomeAggregate,
    staleTime: 60_000,
  });

  const data = home.data;

  return {
    home,
    carousel: {
      ...home,
      data: data?.carousel ?? FALLBACK_CAROUSEL,
    },
    teachers: {
      ...home,
      data: data?.teachers ?? FALLBACK_TEACHERS,
    },
    scoreBoard: {
      ...home,
      data: data?.scoreBoard ?? FALLBACK_SCOREBOARD,
    },
    courses: {
      ...home,
      data: data?.courses ?? [],
    },
    testimonials: {
      ...home,
      data: data?.testimonials ?? FALLBACK_TESTIMONIALS,
    },
  };
}
