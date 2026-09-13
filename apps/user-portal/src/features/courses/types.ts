import type { CourseCollectionRef, CourseContentForm, CourseExamType } from '@qhxh/types';

export type { CourseCollectionRef, CourseContentForm, CourseExamType };

export interface CourseCatalogItem {
  id: string;
  title: string;
  description: string;
  coverUrl: string;
  teacherName: string;
  examType: CourseExamType;
  contentForm: CourseContentForm;
  durationSeconds: number | null;
  durationLabel: string;
  isFree: boolean;
  hasVideo: boolean;
  episode?: number;
  collections: CourseCollectionRef[];
  href: string;
  createdAt?: string;
}

export interface CourseCollectionSummary {
  id: number;
  title: string;
  coverUrl?: string | null;
  description?: string | null;
  episodeCount: number;
  sortOrder?: number;
  previewCovers?: string[];
  firstCourseId?: number | null;
}

export interface CourseCollectionEpisode {
  courseId: number;
  title: string;
  coverUrl?: string | null;
  videoDuration?: number | null;
  examType?: string;
  contentForm?: string;
  sortOrder: number;
  episode: number;
  hasVideo: boolean;
  needPaid?: number;
  isFree?: boolean;
  progressSeconds?: number;
  completed?: boolean;
}

export interface CourseCollectionDetail extends CourseCollectionSummary {
  items: CourseCollectionEpisode[];
}
