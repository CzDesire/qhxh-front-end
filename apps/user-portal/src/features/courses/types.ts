export type CourseCategory =
  | 'all'
  | 'open'
  | 'recorded'
  | 'ielts'
  | 'alevel'
  | 'jijing'
  | 'materials';

export type CourseFormat = 'open' | 'recorded' | 'practice' | 'material' | 'live';

export interface CourseCatalogItem {
  id: string;
  title: string;
  description: string;
  coverUrl: string;
  teacherName: string;
  teacherTitle?: string;
  category: Exclude<CourseCategory, 'all'>;
  format: CourseFormat;
  subject: string;
  durationLabel: string;
  lessonCount?: number;
  students: number;
  rating: number;
  ratingCount: number;
  tags: string[];
  level: '入门' | '进阶' | '冲刺';
  isFree: boolean;
  isPopular?: boolean;
  isNew?: boolean;
  href: string;
}

export interface CourseCategoryMeta {
  id: CourseCategory;
  label: string;
  description: string;
  href?: string;
}

export interface CoursePathway {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  cta: string;
  href: string;
  coverUrl: string;
  accent: string;
}
