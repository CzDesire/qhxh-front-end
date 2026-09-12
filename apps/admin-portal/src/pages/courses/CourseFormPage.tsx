import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button, CheckboxInput, Grid, Selector, Stack, Text, TextArea, TextInput } from '@qhxh/ui';
import { COURSE_CONTENT_FORM_OPTIONS, COURSE_EXAM_TYPE_OPTIONS, type CourseDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { FormPageShell } from '../../features/content/components/FormPageShell';
import { FileUploadField } from '../../features/content/components/FileUploadField';
import { ImageUploadField } from '../../features/content/components/ImageUploadField';
import { contentPaths } from '../../routes/contentPaths';
import { VIDEO_ACCEPT, VIDEO_MAX_BYTES, probeVideoDuration } from './courseMedia';

const STATUS_OPTIONS = [
  { value: 'published', label: '已发布（用户端可见）' },
  { value: 'draft', label: '草稿（用户端不可见）' },
] as const;
const EXAM_OPTIONS = [{ value: '', label: '请选择考试科目' }, ...COURSE_EXAM_TYPE_OPTIONS];
const FORM_OPTIONS = [{ value: '', label: '请选择内容形态' }, ...COURSE_CONTENT_FORM_OPTIONS];

const DEFAULT_VALUES: Partial<CourseDto> = {
  title: '',
  coverUrl: '',
  description: '',
  teacherName: '',
  isPublic: true,
  isFree: false,
  status: 'published',
  videoUrl: '',
  videoDuration: undefined,
  examType: undefined,
  contentForm: undefined,
  collectionIds: [],
};

export default function CourseFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isEdit = Boolean(id);
  const collectionQuery = searchParams.get('collection');
  const presetCollectionId = Number(collectionQuery);
  const backTo = contentPaths.coursesAt(
    collectionQuery && collectionQuery !== '_unassigned' ? collectionQuery : undefined,
  );
  const { list, create, update } = useContentCrud<CourseDto>('courses');
  const [values, setValues] = useState<Partial<CourseDto>>(() =>
    Number.isFinite(presetCollectionId) && presetCollectionId > 0
      ? { ...DEFAULT_VALUES, collectionIds: [presetCollectionId] }
      : DEFAULT_VALUES,
  );
  const [videoUploading, setVideoUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isEdit && list.data) {
      const row = list.data.find((item) => item.id === Number(id));
      if (row) {
        setValues({
          ...row,
          collectionIds: row.collectionIds ?? row.collections?.map((c) => c.id) ?? [],
        });
      }
    }
  }, [isEdit, id, list.data]);

  const handleChange = <K extends keyof CourseDto>(key: K, value: CourseDto[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!values.examType) {
      setError('请选择考试科目');
      return;
    }
    if (!values.contentForm) {
      setError('请选择内容形态');
      return;
    }
    const payload: Partial<CourseDto> = {
      title: values.title,
      description: values.description,
      coverUrl: values.coverUrl,
      teacherName: values.teacherName,
      examType: values.examType,
      contentForm: values.contentForm,
      videoUrl: values.videoUrl,
      videoDuration: values.videoDuration,
      isFree: values.isFree ?? false,
      status: values.status || 'published',
      isPublic: values.status === 'published',
      collectionIds: values.collectionIds ?? [],
      courseType: 'recorded',
    };
    try {
      if (isEdit) {
        await update.mutateAsync({ id: Number(id), payload });
      } else {
        await create.mutateAsync(payload);
      }
      navigate(backTo);
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败');
    }
  };

  const isSubmitting = create.isPending || update.isPending;

  return (
    <FormPageShell
      title={isEdit ? '编辑视频' : '上传视频'}
      onBack={() => navigate(backTo)}
      maxWidth="56rem"
    >
      <form onSubmit={handleSubmit}>
        <Stack gap={4}>
          <TextInput
            label="标题"
            value={values.title || ''}
            onChange={(value) => handleChange('title', value)}
            isRequired
          />
          <TextArea
            label="简介"
            value={values.description || ''}
            onChange={(value) => handleChange('description', value)}
            rows={3}
          />
          <ImageUploadField
            label="封面"
            value={values.coverUrl || ''}
            onChange={(url) => handleChange('coverUrl', url)}
            variant="cover"
            hint="建议 16:9"
            isRequired
          />
          <TextInput
            label="教师名"
            value={values.teacherName || ''}
            onChange={(value) => handleChange('teacherName', value)}
            isRequired
          />
          <Grid columns={2} gap={4}>
            <Selector
              label="考试科目"
              options={EXAM_OPTIONS}
              value={values.examType || ''}
              onChange={(value) =>
                handleChange('examType', (value || undefined) as CourseDto['examType'])
              }
              isRequired
            />
            <Selector
              label="内容形态"
              options={FORM_OPTIONS}
              value={values.contentForm || ''}
              onChange={(value) =>
                handleChange('contentForm', (value || undefined) as CourseDto['contentForm'])
              }
              isRequired
            />
          </Grid>
          <Selector
            label="发布状态"
            options={[...STATUS_OPTIONS]}
            value={values.status || 'published'}
            onChange={(value) => handleChange('status', value as CourseDto['status'])}
          />
          {values.status !== 'published' ? (
            <Text type="supporting" style={{ color: 'var(--geist-red-700, #b42318)' }}>
              草稿不会出现在用户端课程中心。要让学员看到，请改为「已发布」。
            </Text>
          ) : null}

          <FileUploadField
            label="录播视频"
            value={values.videoUrl || ''}
            onChange={(url, meta) => {
              handleChange('videoUrl', url);
              if (!url) {
                handleChange('videoDuration', undefined);
                return;
              }
              if (meta?.file) {
                void probeVideoDuration(meta.file).then((seconds) => {
                  if (seconds != null) handleChange('videoDuration', seconds);
                });
              }
            }}
            accept={VIDEO_ACCEPT}
            maxBytes={VIDEO_MAX_BYTES}
            onUploadingChange={setVideoUploading}
            hint="选择 MP4 / WebM / MOV 上传到 OSS（最大 5GB）。推荐 H.264 + AAC 的 MP4。"
          />
          <TextInput
            label="或粘贴已有 OSS 地址"
            value={values.videoUrl || ''}
            onChange={(value) => handleChange('videoUrl', value)}
            placeholder="上传后自动填入；也可粘贴 objectKey 或无签名的 OSS URL"
          />

          <CheckboxInput
            label="免费完整观看（不勾选则需会员，支持试看）"
            value={values.isFree ?? false}
            onChange={(value) => handleChange('isFree', value)}
          />

          {error ? (
            <Text type="supporting" style={{ color: 'var(--geist-red-700, #b42318)' }}>
              {error}
            </Text>
          ) : null}

          <Stack direction="horizontal" gap={3} justify="end">
            <Button
              type="button"
              label="取消"
              variant="secondary"
              onClick={() => navigate(backTo)}
            />
            <Button
              type="submit"
              label={isSubmitting ? '保存中…' : '保存'}
              variant="primary"
              isDisabled={isSubmitting || videoUploading}
              isLoading={isSubmitting}
            />
          </Stack>
        </Stack>
      </form>
    </FormPageShell>
  );
}
