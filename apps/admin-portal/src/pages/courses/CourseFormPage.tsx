import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, CheckboxInput, Grid, Selector, Stack, Text, TextArea, TextInput } from '@qhxh/ui';
import {
  COURSE_CONTENT_FORM_OPTIONS,
  COURSE_EXAM_TYPE_OPTIONS,
  type CourseCollectionDto,
  type CourseDto,
} from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { FormPageShell } from '../../features/content/components/FormPageShell';
import { FileUploadField } from '../../features/content/components/FileUploadField';
import { ImageUploadField } from '../../features/content/components/ImageUploadField';

const STATUS_OPTIONS = [
  { value: 'published', label: '已发布（用户端可见）' },
  { value: 'draft', label: '草稿（用户端不可见）' },
] as const;
const VIDEO_ACCEPT = 'video/mp4,video/webm,video/quicktime,video/x-m4v,.mp4,.webm,.mov,.m4v';
const VIDEO_MAX_BYTES = 500 * 1024 * 1024;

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
  const isEdit = Boolean(id);
  const { list, create, update } = useContentCrud<CourseDto>('courses');
  const collections = useContentCrud<CourseCollectionDto>('course-collections');
  const [values, setValues] = useState<Partial<CourseDto>>(DEFAULT_VALUES);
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

  const toggleCollection = (collectionId: number, checked: boolean) => {
    setValues((prev) => {
      const current = prev.collectionIds ?? [];
      const next = checked
        ? Array.from(new Set([...current, collectionId]))
        : current.filter((cid) => cid !== collectionId);
      return { ...prev, collectionIds: next };
    });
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
      navigate('/content/courses');
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败');
    }
  };

  const isSubmitting = create.isPending || update.isPending;
  const selected = new Set(values.collectionIds ?? []);

  return (
    <FormPageShell
      title={isEdit ? '编辑视频' : '上传视频'}
      onBack={() => navigate('/content/courses')}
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
            hint="选择 MP4 / WebM 上传到 OSS（最大 500MB）。推荐 H.264 + AAC 的 MP4。"
          />
          <TextInput
            label="或粘贴已有 OSS 地址"
            value={values.videoUrl || ''}
            onChange={(value) => handleChange('videoUrl', value)}
            placeholder="上传后自动填入；也可粘贴 objectKey 或无签名的 OSS URL"
          />

          <Stack gap={2}>
            <Text type="label" weight="medium">
              加入合集
            </Text>
            <Text type="supporting" color="secondary">
              可选多个。新加入的视频排在该合集末尾；调整顺序请到合集页。
            </Text>
            {collections.list.isLoading ? (
              <Text type="supporting">加载合集…</Text>
            ) : (collections.list.data || []).length === 0 ? (
              <Text type="supporting">
                还没有合集。
                <Link to="/content/collections/new" style={{ marginLeft: 8 }}>
                  去创建合集
                </Link>
              </Text>
            ) : (
              <Stack gap={2}>
                {(collections.list.data || []).map((coll) => (
                  <CheckboxInput
                    key={coll.id}
                    label={`${coll.title}${
                      typeof coll.episodeCount === 'number' ? `（${coll.episodeCount} 集）` : ''
                    }`}
                    value={selected.has(coll.id)}
                    onChange={(checked) => toggleCollection(coll.id, checked)}
                  />
                ))}
              </Stack>
            )}
          </Stack>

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
              onClick={() => navigate('/content/courses')}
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

function probeVideoDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const el = document.createElement('video');
    el.preload = 'metadata';
    const objectUrl = URL.createObjectURL(file);
    const finish = (seconds: number | null) => {
      URL.revokeObjectURL(objectUrl);
      resolve(seconds);
    };
    el.onloadedmetadata = () => {
      const duration = el.duration;
      finish(Number.isFinite(duration) && duration > 0 ? Math.round(duration) : null);
    };
    el.onerror = () => finish(null);
    el.src = objectUrl;
  });
}
