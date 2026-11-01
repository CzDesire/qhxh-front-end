import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/api';
import { PROJECTS } from './content';

export type LandingTeacher = {
  slug: string;
  name: string;
  blurb: string;
  tags: string[];
  image: string;
};

/** /hero 底部「预约咨询」弹窗内容（后台「用户端 · 首页 / 预约咨询」可改） */
export type LandingConsult = {
  title: string;
  description: string;
  qrImageUrl: string;
  wechatId: string;
};

const CONSULT_FALLBACK: LandingConsult = {
  title: '扫码添加顾问微信',
  description:
    '长按识别二维码添加顾问微信，备注「年级 + 目标方向」，顾问会在 1 个工作日内与你联系。',
  qrImageUrl: '',
  wechatId: '',
};

const FALLBACK_HERO = `${import.meta.env.BASE_URL}hero-ripple.jpg`;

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

function splitTags(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map(String)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (typeof raw === 'string') {
    return raw
      .split(/[,，]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function isPlausibleImageUrl(url: string): boolean {
  if (!url) return false;
  const lower = url.toLowerCase();
  if (lower.includes('example.com') || lower.includes('placeholder')) return false;
  return true;
}

function isEnabled(row: Record<string, unknown>): boolean {
  if (typeof row.isEnabled === 'boolean') return row.isEnabled;
  const status = row.status;
  if (status === undefined || status === null) return true;
  const s = String(status).toLowerCase();
  return s === '0' || s === 'true' || s === 'active' || s === 'published';
}

function fallbackTeachers(): LandingTeacher[] {
  return PROJECTS.map((p) => ({
    slug: p.slug,
    name: p.name,
    blurb: p.blurb,
    tags: [...p.tags],
    image: p.image,
  }));
}

type HomePayload = {
  carousels?: unknown;
  carousel?: unknown;
  teachers?: unknown;
  consult?: unknown;
};

function normalizeConsult(raw: unknown): LandingConsult {
  if (!raw || typeof raw !== 'object') return { ...CONSULT_FALLBACK };
  const row = raw as Record<string, unknown>;
  return {
    title: pickStr(row.title) || CONSULT_FALLBACK.title,
    description: pickStr(row.description) || CONSULT_FALLBACK.description,
    qrImageUrl: pickStr(row.qrImageUrl, row.qr_image_url),
    wechatId: pickStr(row.wechatId, row.wechat_id),
  };
}

export async function fetchLanding(): Promise<{
  heroImage: string;
  teachers: LandingTeacher[];
  consult: LandingConsult;
}> {
  try {
    const payload = ((await apiClient.get('/api/v1/home')) as HomePayload) ?? {};
    const carousels = asArray<Record<string, unknown>>(payload.carousels ?? payload.carousel)
      .filter(isEnabled)
      .sort(
        (a, b) =>
          Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0) ||
          Number(a.id ?? 0) - Number(b.id ?? 0),
      );
    const hero = carousels.find((c) => isPlausibleImageUrl(pickStr(c.imageUrl, c.image_url)));
    const teachers = asArray<Record<string, unknown>>(payload.teachers)
      .map((t, i) => {
        const name = pickStr(t.name, t.displayName);
        const rawImage = pickStr(t.avatar, t.avatarUrl);
        const image = isPlausibleImageUrl(rawImage)
          ? rawImage
          : fallbackTeachers()[i % PROJECTS.length]!.image;
        const tags = splitTags(t.subjects);
        const title = pickStr(t.title);
        return {
          slug: String(t.userId ?? t.id ?? name ?? i),
          name: name || `名师 ${i + 1}`,
          blurb: pickStr(t.introduction, t.intro, title),
          tags: tags.length ? tags : title ? [title] : [],
          image,
        } satisfies LandingTeacher;
      })
      .filter((t) => t.name);

    return {
      heroImage: pickStr(hero?.imageUrl, hero?.image_url) || FALLBACK_HERO,
      teachers: teachers.length ? teachers : fallbackTeachers(),
      consult: normalizeConsult(payload.consult),
    };
  } catch {
    return {
      heroImage: FALLBACK_HERO,
      teachers: fallbackTeachers(),
      consult: { ...CONSULT_FALLBACK },
    };
  }
}

/** Home query 未返回前不要用本地 fallback 占位，否则刷新会先闪旧图再换成 CMS 图。 */
export function heroImageForView(data?: { heroImage: string }): string | undefined {
  return data?.heroImage;
}

export function useLandingContent() {
  const query = useQuery({
    queryKey: ['home', 'landing'],
    queryFn: fetchLanding,
    staleTime: 60_000,
  });

  return {
    heroImage: heroImageForView(query.data),
    teachers: query.data?.teachers?.length ? query.data.teachers : fallbackTeachers(),
    consult: query.data?.consult ?? { ...CONSULT_FALLBACK },
    isLoading: query.isPending,
  };
}
