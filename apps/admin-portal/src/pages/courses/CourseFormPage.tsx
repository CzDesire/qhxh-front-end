import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Button,
  CheckboxInput,
  Grid,
  NumberInput,
  Selector,
  Stack,
  TextArea,
  TextInput,
} from '@qhxh/ui';
import type { CourseDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { FormPageShell } from '../../features/content/components/FormPageShell';
import { ImageUploadField } from '../../features/content/components/ImageUploadField';

const CATEGORIES = ['open', 'recorded', 'ielts', 'alevel', 'jijing', 'materials'] as const;
const FORMATS = ['open', 'recorded', 'practice', 'material', 'live'] as const;
const LEVELS = ['入门', '进阶', '冲刺'] as const;
const STATUSES = ['published', 'draft', 'archived'] as const;

const DEFAULT_VALUES: Partial<CourseDto> = {
  title: '',
  coverUrl: '',
  description: '',
  teacherName: '',
  teacherTitle: '',
  isPublic: true,
  category: 'ielts',
  format: 'recorded',
  subject: '',
  durationLabel: '',
  lessonCount: 0,
  tags: [],
  level: '入门',
  isFree: false,
  isPopular: false,
  isNew: false,
  href: '',
  status: 'draft',
  videoUrl: '',
  classinUrl: '',
  students: 0,
  rating: 0,
  ratingCount: 0,
};

export default function CourseFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { list, create, update } = useContentCrud<CourseDto>('courses');
  const [values, setValues] = useState<Partial<CourseDto>>(DEFAULT_VALUES);
  const [tagsText, setTagsText] = useState('');

  useEffect(() => {
    if (isEdit && list.data) {
      const row = list.data.find((item) => item.id === Number(id));
      if (row) {
        setValues(row);
        setTagsText(row.tags?.join(', ') || '');
      }
    }
  }, [isEdit, id, list.data]);

  const handleChange = <K extends keyof CourseDto>(key: K, value: CourseDto[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Partial<CourseDto> = {
      ...values,
      tags: tagsText
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean),
      isPublic: values.status === 'published',
      createdAt: values.createdAt || new Date().toISOString(),
    };
    if (isEdit) {
      await update.mutateAsync({ id: Number(id), payload });
    } else {
      await create.mutateAsync(payload);
    }
    navigate('/content/courses');
  };

  const isSubmitting = create.isPending || update.isPending;

  return (
    <FormPageShell
      title={isEdit ? '编辑课程' : '新建课程'}
      onBack={() => navigate('/content/courses')}
      maxWidth="56rem"
    >
      <form onSubmit={handleSubmit}>
        <Stack gap={4}>
          <TextInput
            label="课程标题"
            value={values.title || ''}
            onChange={(value) => handleChange('title', value)}
            isRequired
          />
          <TextArea
            label="简介"
            value={values.description || ''}
            onChange={(value) => handleChange('description', value)}
            rows={3}
            isRequired
          />
          <ImageUploadField
            label="课程封面"
            value={values.coverUrl || ''}
            onChange={(url) => handleChange('coverUrl', url)}
            variant="cover"
            hint="建议 4:3 或 16:9 封面图"
            isRequired
          />
          <Grid columns={2} gap={4}>
            <TextInput
              label="教师名"
              value={values.teacherName || ''}
              onChange={(value) => handleChange('teacherName', value)}
              isRequired
            />
            <TextInput
              label="教师职称"
              value={values.teacherTitle || ''}
              onChange={(value) => handleChange('teacherTitle', value)}
            />
          </Grid>
          <Grid columns={3} gap={4}>
            <Selector
              label="分类 category"
              options={[...CATEGORIES]}
              value={values.category || 'ielts'}
              onChange={(value) => handleChange('category', value as CourseDto['category'])}
            />
            <Selector
              label="形态 format"
              options={[...FORMATS]}
              value={values.format || 'recorded'}
              onChange={(value) => handleChange('format', value as CourseDto['format'])}
            />
            <Selector
              label="难度"
              options={[...LEVELS]}
              value={values.level || '入门'}
              onChange={(value) => handleChange('level', value as CourseDto['level'])}
            />
          </Grid>
          <Grid columns={2} gap={4}>
            <TextInput
              label="科目"
              value={values.subject || ''}
              onChange={(value) => handleChange('subject', value)}
              placeholder="如：雅思听力"
              isRequired
            />
            <TextInput
              label="时长标签"
              value={values.durationLabel || ''}
              onChange={(value) => handleChange('durationLabel', value)}
              placeholder="90 分钟 / 48 课时"
            />
          </Grid>
          <Grid columns={2} gap={4}>
            <NumberInput
              label="课时数"
              value={values.lessonCount ?? null}
              onChange={(value) => handleChange('lessonCount', value)}
            />
            <Selector
              label="发布状态"
              options={[...STATUSES]}
              value={values.status || 'draft'}
              onChange={(value) => handleChange('status', value as CourseDto['status'])}
            />
          </Grid>
          <TextInput
            label="标签（逗号分隔）"
            value={tagsText}
            onChange={setTagsText}
            placeholder="听力, 精听"
          />
          <TextInput
            label="跳转链接 href"
            value={values.href || ''}
            onChange={(value) => handleChange('href', value)}
          />
          <Grid columns={2} gap={4}>
            <TextInput
              label="录播视频 URL"
              value={values.videoUrl || ''}
              onChange={(value) => handleChange('videoUrl', value)}
            />
            <TextInput
              label="ClassIn 链接"
              value={values.classinUrl || ''}
              onChange={(value) => handleChange('classinUrl', value)}
            />
          </Grid>
          <Stack direction="horizontal" gap={4} style={{ flexWrap: 'wrap' }}>
            <CheckboxInput
              label="免费"
              value={values.isFree ?? false}
              onChange={(value) => handleChange('isFree', value)}
            />
            <CheckboxInput
              label="热门"
              value={values.isPopular ?? false}
              onChange={(value) => handleChange('isPopular', value)}
            />
            <CheckboxInput
              label="新品"
              value={values.isNew ?? false}
              onChange={(value) => handleChange('isNew', value)}
            />
          </Stack>
          <Stack direction="horizontal" gap={3} justify="end">
            <Button
              type="button"
              label="取消"
              variant="secondary"
              onClick={() => navigate('/content/courses')}
            />
            <Button
              type="submit"
              label={isSubmitting ? '保存中…' : '保存'}
              variant="primary"
              isDisabled={isSubmitting}
              isLoading={isSubmitting}
            />
          </Stack>
        </Stack>
      </form>
    </FormPageShell>
  );
}
