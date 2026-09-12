import type { CourseCollectionDto, CourseDto } from '@qhxh/types';

/** 未加入任何合集的视频。 */
export const UNASSIGNED_COLLECTION_KEY = '_unassigned';

export function collectionKeyOf(id: number | string): string {
  return String(id);
}

export function isUnassignedKey(key: string): boolean {
  return key === UNASSIGNED_COLLECTION_KEY;
}

export function parseCollectionKey(key: string): number | null {
  if (!key || isUnassignedKey(key)) return null;
  const id = Number(key);
  return Number.isFinite(id) && id > 0 ? id : null;
}

export function courseBelongsToCollection(course: CourseDto, collectionId: number): boolean {
  if (course.collectionIds?.includes(collectionId)) return true;
  return course.collections?.some((item) => item.id === collectionId) ?? false;
}

export function courseCollectionIds(course: CourseDto): number[] {
  if (course.collectionIds?.length) return course.collectionIds;
  return (course.collections ?? []).map((item) => item.id);
}

export function isUnassignedCourse(course: CourseDto): boolean {
  return courseCollectionIds(course).length === 0;
}

function episodeOf(course: CourseDto, collectionId: number): number {
  const ref = course.collections?.find((item) => item.id === collectionId);
  if (typeof ref?.episode === 'number') return ref.episode;
  return Number.MAX_SAFE_INTEGER;
}

export function videosInCollection(courses: CourseDto[], collectionId: number): CourseDto[] {
  return courses
    .filter((course) => courseBelongsToCollection(course, collectionId))
    .slice()
    .sort((a, b) => {
      const diff = episodeOf(a, collectionId) - episodeOf(b, collectionId);
      if (diff) return diff;
      return a.id - b.id;
    });
}

export function unassignedVideos(courses: CourseDto[]): CourseDto[] {
  return courses.filter(isUnassignedCourse);
}

export type CollectionFolder = {
  key: string;
  id: number;
  title: string;
  coverUrl?: string | null;
  status?: string;
  isPublic?: boolean;
  videoCount: number;
};

export function buildCollectionFolders(
  collections: CourseCollectionDto[] | undefined,
  courses: CourseDto[],
): CollectionFolder[] {
  return (collections || []).map((coll) => ({
    key: collectionKeyOf(coll.id),
    id: coll.id,
    title: coll.title,
    coverUrl: coll.coverUrl,
    status: coll.status,
    isPublic: coll.isPublic,
    videoCount: videosInCollection(courses, coll.id).length,
  }));
}
