import { describe, expect, it } from 'vitest';
import type { CourseCollectionDto, CourseDto } from '@qhxh/types';
import {
  UNASSIGNED_COLLECTION_KEY,
  buildCollectionFolders,
  courseBelongsToCollection,
  isUnassignedCourse,
  parseCollectionKey,
  unassignedVideos,
  videosInCollection,
} from './courseTree';
import { titleFromVideoFileName } from './courseMedia';

function course(partial: Partial<CourseDto> & { id: number; title: string }): CourseDto {
  return {
    isPublic: true,
    createdAt: '',
    ...partial,
  };
}

describe('courseTree', () => {
  const courses: CourseDto[] = [
    course({
      id: 1,
      title: '口语 1',
      collectionIds: [10],
      collections: [{ id: 10, title: '口语', episode: 2 }],
    }),
    course({
      id: 2,
      title: '口语 2',
      collectionIds: [10],
      collections: [{ id: 10, title: '口语', episode: 1 }],
    }),
    course({
      id: 3,
      title: '听力',
      collectionIds: [10, 20],
      collections: [
        { id: 10, title: '口语', episode: 3 },
        { id: 20, title: '听力', episode: 1 },
      ],
    }),
    course({ id: 4, title: '散片' }),
  ];

  it('orders videos by collection episode', () => {
    expect(videosInCollection(courses, 10).map((row) => row.id)).toEqual([2, 1, 3]);
  });

  it('keeps N:N videos in every collection they belong to', () => {
    expect(courseBelongsToCollection(courses[2], 10)).toBe(true);
    expect(courseBelongsToCollection(courses[2], 20)).toBe(true);
    expect(videosInCollection(courses, 20).map((row) => row.id)).toEqual([3]);
  });

  it('collects videos with no collection as unassigned', () => {
    expect(isUnassignedCourse(courses[3])).toBe(true);
    expect(unassignedVideos(courses).map((row) => row.id)).toEqual([4]);
  });

  it('builds folders with video counts', () => {
    const collections: CourseCollectionDto[] = [
      { id: 10, title: '口语' },
      { id: 20, title: '听力' },
    ];
    const folders = buildCollectionFolders(collections, courses);
    expect(folders).toEqual([
      expect.objectContaining({ key: '10', title: '口语', videoCount: 3 }),
      expect.objectContaining({ key: '20', title: '听力', videoCount: 1 }),
    ]);
  });

  it('parses collection query keys', () => {
    expect(parseCollectionKey('12')).toBe(12);
    expect(parseCollectionKey(UNASSIGNED_COLLECTION_KEY)).toBeNull();
    expect(parseCollectionKey('')).toBeNull();
  });
});

describe('titleFromVideoFileName', () => {
  it('strips extension and normalizes separators', () => {
    expect(titleFromVideoFileName('IELTS_Speaking_01.mp4')).toBe('IELTS Speaking 01');
    expect(titleFromVideoFileName('/tmp/口语-第1集.mov')).toBe('口语-第1集');
  });
});
