import { Button, EmptyState, Heading, Stack, Text } from '@qhxh/ui';
import type { CourseCatalogItem, CourseCategory } from '../types';
import { CategoryPills } from './CategoryPills';
import { CourseListItem } from './CourseListItem';

interface CourseCatalogSectionProps {
  courses: CourseCatalogItem[];
  category: CourseCategory;
  onCategoryChange: (category: CourseCategory) => void;
  search: string;
  onClearSearch: () => void;
  counts: Partial<Record<CourseCategory, number>>;
}

export function CourseCatalogSection({
  courses,
  category,
  onCategoryChange,
  search,
  onClearSearch,
  counts,
}: CourseCatalogSectionProps) {
  return (
    <section id="course-catalog" style={{ paddingBlock: 'var(--spacing-10)' }}>
      <div style={{ maxWidth: 1120, margin: '0 auto', paddingInline: 'var(--spacing-6)' }}>
        <Stack gap={2} style={{ marginBottom: 'var(--spacing-5)' }}>
          <Heading level={2} style={{ fontSize: 'clamp(24px, 3vw, 32px)', letterSpacing: '-0.02em' }}>
            课程体系
          </Heading>
          <Text type="body" color="secondary">
            从入门到冲刺，全链路覆盖雅思与 A-Level 备考场景
          </Text>
        </Stack>

        <div style={{ marginBottom: 'var(--spacing-6)' }}>
          <CategoryPills active={category} onChange={onCategoryChange} counts={counts} />
        </div>

        {courses.length === 0 ? (
          <EmptyState
            title="未找到相关课程"
            description={
              search
                ? `没有匹配「${search}」的结果，试试其他关键词或清除筛选。`
                : '当前分类暂无课程，请切换其他分类查看。'
            }
            actions={
              search || category !== 'all' ? (
                <Button
                  label="清除筛选条件"
                  variant="secondary"
                  onClick={() => {
                    onClearSearch();
                    onCategoryChange('all');
                  }}
                />
              ) : undefined
            }
          />
        ) : (
          <Stack gap={4}>
            <Text type="supporting" color="secondary">
              共 {courses.length} 门课程
            </Text>
            {courses.map((course) => (
              <CourseListItem key={course.id} course={course} />
            ))}
          </Stack>
        )}
      </div>
    </section>
  );
}
