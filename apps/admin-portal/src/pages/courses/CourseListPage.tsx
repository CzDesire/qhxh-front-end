import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Selector, Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import {
  COURSE_CONTENT_FORM_LABEL,
  COURSE_CONTENT_FORM_OPTIONS,
  COURSE_EXAM_TYPE_LABEL,
  COURSE_EXAM_TYPE_OPTIONS,
  type CourseContentForm,
  type CourseDto,
  type CourseExamType,
} from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';

const EXAM_FILTER = [{ value: '', label: '全部科目' }, ...COURSE_EXAM_TYPE_OPTIONS];
const FORM_FILTER = [{ value: '', label: '全部形态' }, ...COURSE_CONTENT_FORM_OPTIONS];

export default function CourseListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [examType, setExamType] = useState('');
  const [contentForm, setContentForm] = useState('');
  const { list, remove } = useContentCrud<CourseDto>('courses');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (list.data || []).filter((item) => {
      if (examType && item.examType !== examType) return false;
      if (contentForm && item.contentForm !== contentForm) return false;
      if (!q) return true;
      const hay = `${item.title} ${item.teacherName ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [list.data, search, examType, contentForm]);

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="课程目录"
        description="上传录播视频，选择考试科目与内容形态，可加入合集"
        createLabel="上传视频"
        onCreate={() => navigate('/content/courses/new')}
      />

      <Stack direction="horizontal" gap={3} style={{ flexWrap: 'wrap' }}>
        <TextInput
          label="按标题搜索"
          isLabelHidden
          placeholder="按标题 / 教师搜索"
          value={search}
          onChange={setSearch}
          startIcon={<Search size={16} />}
          style={{ maxWidth: 280 }}
        />
        <div style={{ width: 160 }}>
          <Selector
            label="考试科目"
            isLabelHidden
            options={EXAM_FILTER}
            value={examType}
            onChange={setExamType}
          />
        </div>
        <div style={{ width: 160 }}>
          <Selector
            label="内容形态"
            isLabelHidden
            options={FORM_FILTER}
            value={contentForm}
            onChange={setContentForm}
          />
        </div>
      </Stack>

      <CrudTable
        loading={list.isLoading}
        data={filtered}
        onEdit={(row) => navigate(`/content/courses/${row.id}/edit`)}
        onDelete={(id) => remove.mutateAsync(id)}
        columns={[
          {
            key: 'cover',
            header: '封面',
            render: (row) =>
              row.coverUrl ? (
                <img
                  src={row.coverUrl}
                  alt=""
                  style={{
                    height: 40,
                    width: 72,
                    objectFit: 'cover',
                    borderRadius: 'var(--radius-element)',
                  }}
                />
              ) : (
                '-'
              ),
          },
          { key: 'title', header: '标题', render: (row) => row.title },
          {
            key: 'examType',
            header: '科目',
            render: (row) =>
              row.examType
                ? (COURSE_EXAM_TYPE_LABEL[row.examType as CourseExamType] ?? row.examType)
                : '-',
          },
          {
            key: 'contentForm',
            header: '形态',
            render: (row) =>
              row.contentForm
                ? (COURSE_CONTENT_FORM_LABEL[row.contentForm as CourseContentForm] ??
                  row.contentForm)
                : '-',
          },
          {
            key: 'collections',
            header: '合集',
            render: (row) => {
              const n = row.collections?.length ?? row.collectionIds?.length ?? 0;
              return n > 0 ? `${n}` : '-';
            },
          },
          { key: 'teacher', header: '教师', render: (row) => row.teacherName || '-' },
          {
            key: 'free',
            header: '免费',
            render: (row) => (
              <Badge
                label={row.isFree ? '免费' : '会员'}
                variant={row.isFree ? 'success' : 'neutral'}
              />
            ),
          },
          {
            key: 'status',
            header: '状态',
            render: (row) => {
              const published = row.status === 'published' || row.isPublic;
              return (
                <Badge
                  label={published ? '已发布' : '草稿'}
                  variant={published ? 'success' : 'neutral'}
                />
              );
            },
          },
        ]}
      />
    </Stack>
  );
}
