import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button, EmptyState, Text, Thinking } from '@qhxh/ui';
import { CoursesHero } from '../../features/courses/components/CoursesHero';
import { CatalogFilters } from '../../features/courses/components/CatalogFilters';
import { CollectionCard } from '../../features/courses/components/CollectionCard';
import { CourseCard } from '../../features/courses/components/CourseCard';
import { PopularCourses } from '../../features/courses/components/PopularCourses';
import { fetchCourseCollections } from '../../features/courses/api';
import {
  isContentForm,
  isExamType,
  useCourseCatalog,
  useLatestCourses,
} from '../../features/courses/hooks/useCourseCatalog';
import type { CourseContentForm, CourseExamType } from '../../features/courses/types';
import '../../features/courses/courses.css';

const PAGE_SIZE = 12;

function parseExam(params: URLSearchParams): CourseExamType | '' {
  const exam = params.get('exam') || params.get('examType');
  if (isExamType(exam)) return exam;
  const tab = params.get('tab');
  if (tab === 'ielts' || tab === 'alevel') return tab;
  return '';
}

export default function CoursesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') ?? searchParams.get('search') ?? '');
  const [examType, setExamType] = useState<CourseExamType | ''>(() => parseExam(searchParams));
  const [contentForm, setContentForm] = useState<CourseContentForm | ''>(() => {
    const form = searchParams.get('form') || searchParams.get('contentForm');
    return isContentForm(form) ? form : '';
  });
  const [collectionId, setCollectionId] = useState<number | ''>(() => {
    const raw = searchParams.get('collection');
    const n = raw ? Number(raw) : NaN;
    return Number.isFinite(n) && n > 0 ? n : '';
  });
  const [page, setPage] = useState(() => Math.max(1, Number(searchParams.get('page') || 1)));

  useEffect(() => {
    setExamType(parseExam(searchParams));
    const form = searchParams.get('form') || searchParams.get('contentForm');
    setContentForm(isContentForm(form) ? form : '');
    const raw = searchParams.get('collection');
    const n = raw ? Number(raw) : NaN;
    setCollectionId(Number.isFinite(n) && n > 0 ? n : '');
    const q = searchParams.get('q') ?? searchParams.get('search') ?? '';
    setSearch((prev) => (prev === q ? prev : q));
    setPage(Math.max(1, Number(searchParams.get('page') || 1)));
  }, [searchParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = new URLSearchParams();
      if (examType) next.set('exam', examType);
      if (contentForm) next.set('form', contentForm);
      if (collectionId) next.set('collection', String(collectionId));
      if (search.trim()) next.set('q', search.trim());
      if (page > 1) next.set('page', String(page));
      if (next.toString() !== searchParams.toString()) {
        setSearchParams(next, { replace: true });
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [examType, contentForm, collectionId, search, page, searchParams, setSearchParams]);

  const { courses, total, isLoading, isFetching, isError } = useCourseCatalog({
    keyword: search.trim() || undefined,
    examType: examType || undefined,
    contentForm: contentForm || undefined,
    collectionId: collectionId || undefined,
    pageNum: page,
    pageSize: PAGE_SIZE,
  });

  const collectionsQuery = useQuery({
    queryKey: ['courses', 'collections'],
    queryFn: () => fetchCourseCollections(),
    staleTime: 60_000,
  });

  const catalogCollectionsQuery = useQuery({
    queryKey: ['courses', 'collections', 'catalog', { search, examType, contentForm }],
    queryFn: () =>
      fetchCourseCollections({
        keyword: search.trim() || undefined,
        examType: examType || undefined,
        contentForm: contentForm || undefined,
      }),
    enabled: !collectionId,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });

  const latest = useLatestCourses(6);
  const showLatest =
    !search.trim() &&
    !examType &&
    !contentForm &&
    !collectionId &&
    page === 1 &&
    total > PAGE_SIZE &&
    (latest.data?.length ?? 0) > 0;

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const hasFilter = Boolean(search.trim() || examType || contentForm || collectionId);

  const handleClear = () => {
    setSearch('');
    setExamType('');
    setContentForm('');
    setCollectionId('');
    setPage(1);
  };

  const changeFilter =
    <T,>(setter: (v: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  const emptyDescription = useMemo(() => {
    if (isError) return '列表加载失败，请稍后重试。';
    if (hasFilter) return '没有匹配的合集或视频，试试其他关键词或清除筛选。';
    return '运营还没有上架录播课。';
  }, [hasFilter, isError]);

  const allCatalogCollections = collectionId ? [] : (catalogCollectionsQuery.data ?? []);
  const catalogCollections = page === 1 ? allCatalogCollections : [];
  const collectionsLoading = !collectionId && catalogCollectionsQuery.isLoading;
  const hasItems = allCatalogCollections.length > 0 || courses.length > 0;

  if (
    (isLoading || collectionsLoading) &&
    courses.length === 0 &&
    catalogCollections.length === 0 &&
    !latest.data
  ) {
    return <Thinking variant="page" />;
  }

  return (
    <div style={{ backgroundColor: 'var(--color-background-surface)' }}>
      <CoursesHero
        search={search}
        onSearchChange={changeFilter(setSearch)}
        collectionCount={allCatalogCollections.length}
        videoCount={total}
        inCollection={Boolean(collectionId)}
      />

      <div style={{ maxWidth: 1120, margin: '0 auto', paddingInline: 'var(--spacing-6)' }}>
        <div style={{ paddingBlock: 'var(--spacing-6)' }}>
          <CatalogFilters
            examType={examType}
            contentForm={contentForm}
            collectionId={collectionId}
            collections={collectionsQuery.data ?? []}
            onExamType={changeFilter(setExamType)}
            onContentForm={changeFilter(setContentForm)}
            onCollectionId={changeFilter(setCollectionId)}
          />
        </div>

        {showLatest ? (
          <PopularCourses
            courses={latest.data ?? []}
            title="最近上线"
            subtitle="刚加入课程中心的录播"
          />
        ) : null}

        <section style={{ paddingBottom: 'var(--spacing-10)' }}>
          {!hasItems ? (
            <EmptyState
              title={isError ? '加载失败' : '暂无内容'}
              description={emptyDescription}
              actions={
                hasFilter ? (
                  <Button label="清除筛选条件" variant="secondary" onClick={handleClear} />
                ) : undefined
              }
            />
          ) : (
            <>
              <Text
                type="supporting"
                color="secondary"
                style={{ display: 'block', marginBottom: 16 }}
              >
                {collectionId
                  ? `按合集顺序 ${total} 条`
                  : `${allCatalogCollections.length} 个合集 · ${total} 条视频`}
              </Text>
              <div className="course-video-grid">
                {catalogCollections.map((collection) => (
                  <CollectionCard key={`col-${collection.id}`} collection={collection} />
                ))}
                {courses.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
              {pageCount > 1 ? (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    gap: 8,
                    marginTop: 28,
                    alignItems: 'center',
                  }}
                >
                  <Button
                    label="上一页"
                    variant="secondary"
                    size="sm"
                    isDisabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  />
                  <Text type="supporting">
                    {page} / {pageCount}
                  </Text>
                  <Button
                    label="下一页"
                    variant="secondary"
                    size="sm"
                    isDisabled={page >= pageCount}
                    onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                  />
                </div>
              ) : null}
            </>
          )}
        </section>
      </div>

      {isFetching ? (
        <span
          style={{
            position: 'fixed',
            bottom: 88,
            right: 20,
            fontSize: 12,
            color: 'var(--color-text-secondary)',
            pointerEvents: 'none',
          }}
        >
          更新中…
        </span>
      ) : null}
    </div>
  );
}
