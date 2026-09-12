import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Button,
  CheckboxInput,
  Dialog,
  ProgressBar,
  Selector,
  Stack,
  Text,
  TextInput,
} from '@qhxh/ui';
import { Trash2 } from 'lucide-react';
import {
  COURSE_CONTENT_FORM_OPTIONS,
  COURSE_EXAM_TYPE_OPTIONS,
  type CourseContentForm,
  type CourseExamType,
  type CourseDto,
} from '@qhxh/types';
import { adminPath } from '../../features/content/hooks/useContentCrud';
import { formatMaxBytes } from '../../features/content/components/FileUploadField';
import { uploadOssFile } from '../../features/content/api/ossUpload';
import { apiClient } from '../../lib/api';
import {
  VIDEO_MAX_BYTES,
  isAcceptedVideoFile,
  loadUploadDefaults,
  probeVideoDuration,
  saveUploadDefaults,
  titleFromVideoFileName,
} from './courseMedia';

type ItemStatus = 'queued' | 'uploading' | 'saving' | 'done' | 'error';

type QueueItem = {
  id: string;
  file: File;
  title: string;
  status: ItemStatus;
  progress: number;
  error?: string;
};

type Props = {
  isOpen: boolean;
  collectionId: number;
  collectionTitle: string;
  files: File[];
  onClose: () => void;
};

const STATUS_OPTIONS = [
  { value: 'published', label: '已发布（用户端可见）' },
  { value: 'draft', label: '草稿（用户端不可见）' },
];

function makeItems(files: File[]): QueueItem[] {
  return files.map((file, index) => ({
    id: `${file.name}-${file.size}-${file.lastModified}-${index}`,
    file,
    title: titleFromVideoFileName(file.name),
    status: 'queued',
    progress: 0,
  }));
}

export function CourseBatchUploadDialog({
  isOpen,
  collectionId,
  collectionTitle,
  files,
  onClose,
}: Props) {
  const qc = useQueryClient();
  const defaults = useMemo(() => loadUploadDefaults(), [isOpen]);
  const [items, setItems] = useState<QueueItem[]>([]);
  const [examType, setExamType] = useState('');
  const [contentForm, setContentForm] = useState('');
  const [teacherName, setTeacherName] = useState('');
  const [isFree, setIsFree] = useState(false);
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [running, setRunning] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setItems(makeItems(files.filter(isAcceptedVideoFile)));
    setExamType(defaults.examType || '');
    setContentForm(defaults.contentForm || '');
    setTeacherName(defaults.teacherName || '');
    setIsFree(Boolean(defaults.isFree));
    setStatus(defaults.status === 'draft' ? 'draft' : 'published');
    setRunning(false);
    setFormError(null);
  }, [isOpen, files, defaults]);

  const skipped = files.length - items.length;
  const doneCount = items.filter((item) => item.status === 'done').length;
  const errorCount = items.filter((item) => item.status === 'error').length;
  const finished =
    items.length > 0 && items.every((item) => item.status === 'done' || item.status === 'error');

  const patchItem = (id: string, patch: Partial<QueueItem>) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const start = async () => {
    setFormError(null);
    if (!examType) {
      setFormError('请选择考试科目');
      return;
    }
    if (!contentForm) {
      setFormError('请选择内容形态');
      return;
    }
    if (items.length === 0) {
      setFormError('没有可上传的视频文件');
      return;
    }
    for (const item of items) {
      if (!item.title.trim()) {
        setFormError('每个视频都需要标题');
        return;
      }
      if (item.file.size > VIDEO_MAX_BYTES) {
        setFormError(`${item.file.name} 超过 ${formatMaxBytes(VIDEO_MAX_BYTES)}`);
        return;
      }
    }

    saveUploadDefaults({ examType, contentForm, teacherName, isFree, status });
    setRunning(true);

    for (const item of items) {
      if (item.status === 'done') continue;
      patchItem(item.id, { status: 'uploading', progress: 0, error: undefined });
      try {
        const durationPromise = probeVideoDuration(item.file);
        const uploaded = await uploadOssFile(item.file, {
          onProgress: (percent) => patchItem(item.id, { progress: percent, status: 'uploading' }),
        });
        const videoDuration = await durationPromise;
        patchItem(item.id, { status: 'saving', progress: 100 });
        const payload: Partial<CourseDto> = {
          title: item.title.trim(),
          examType: examType as CourseExamType,
          contentForm: contentForm as CourseContentForm,
          teacherName: teacherName.trim() || undefined,
          videoUrl: uploaded.url,
          videoDuration: videoDuration ?? undefined,
          isFree,
          status,
          isPublic: status === 'published',
          collectionIds: [collectionId],
          courseType: 'recorded',
        };
        await apiClient.post(adminPath('courses'), payload);
        patchItem(item.id, { status: 'done', progress: 100 });
      } catch (err) {
        patchItem(item.id, {
          status: 'error',
          error: err instanceof Error ? err.message : '上传失败',
        });
      }
    }

    await Promise.all([
      qc.invalidateQueries({ queryKey: ['admin', 'courses'] }),
      qc.invalidateQueries({ queryKey: ['admin', 'course-collections'] }),
    ]);
    setRunning(false);
  };

  const canClose = !running;
  const statusLabel = (item: QueueItem) => {
    if (item.status === 'uploading') return `上传中 ${item.progress}%`;
    if (item.status === 'saving') return '写入合集…';
    if (item.status === 'done') return '已加入';
    if (item.status === 'error') return item.error || '失败';
    return formatMaxBytes(item.file.size);
  };

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={() => (canClose ? onClose() : undefined)}
      purpose="info"
      width={560}
    >
      <Stack gap={4} padding={4}>
        <Stack gap={1}>
          <Text type="large">上传到「{collectionTitle}」</Text>
          <Text type="supporting" color="secondary">
            一次可选多个视频。上传完成后会按选择顺序排在合集末尾。单个文件最大{' '}
            {formatMaxBytes(VIDEO_MAX_BYTES)}。
          </Text>
        </Stack>

        <Selector
          label="考试科目"
          options={[{ value: '', label: '请选择' }, ...COURSE_EXAM_TYPE_OPTIONS]}
          value={examType}
          onChange={setExamType}
          isRequired
          isDisabled={running}
        />
        <Selector
          label="内容形态"
          options={[{ value: '', label: '请选择' }, ...COURSE_CONTENT_FORM_OPTIONS]}
          value={contentForm}
          onChange={setContentForm}
          isRequired
          isDisabled={running}
        />
        <TextInput
          label="教师名"
          value={teacherName}
          onChange={setTeacherName}
          isDisabled={running}
          placeholder="可选，批量套用"
        />
        <Selector
          label="发布状态"
          options={STATUS_OPTIONS}
          value={status}
          onChange={(value) => setStatus(value as 'published' | 'draft')}
          isDisabled={running}
        />
        <CheckboxInput
          label="免费完整观看（不勾选则需会员，支持试看）"
          value={isFree}
          onChange={setIsFree}
          isDisabled={running}
        />

        {skipped > 0 ? <Text type="supporting">已忽略 {skipped} 个非视频文件。</Text> : null}

        {items.length === 0 ? (
          <Text type="supporting">没有可上传的视频。请选择 MP4 / WebM / MOV / M4V。</Text>
        ) : (
          <Stack gap={2} style={{ maxHeight: 280, overflowY: 'auto' }}>
            {items.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto',
                  gap: 8,
                  alignItems: 'center',
                  padding: 8,
                  border: '1px solid var(--color-border)',
                  borderRadius: 8,
                }}
              >
                <Stack gap={1}>
                  <TextInput
                    label="标题"
                    isLabelHidden
                    value={item.title}
                    onChange={(value) => patchItem(item.id, { title: value })}
                    isDisabled={running || item.status === 'done'}
                  />
                  <Text
                    type="supporting"
                    style={{
                      color:
                        item.status === 'error'
                          ? 'var(--geist-red-700, #b42318)'
                          : 'var(--color-text-secondary)',
                    }}
                  >
                    {item.file.name} · {statusLabel(item)}
                  </Text>
                  {item.status === 'uploading' || item.status === 'saving' ? (
                    <ProgressBar value={item.progress} max={100} showLabel={false} />
                  ) : null}
                </Stack>
                <Button
                  type="button"
                  label="移除"
                  icon={<Trash2 size={14} />}
                  variant="ghost"
                  size="sm"
                  isIconOnly
                  isDisabled={running || item.status === 'done'}
                  onClick={() => setItems((prev) => prev.filter((row) => row.id !== item.id))}
                />
              </div>
            ))}
          </Stack>
        )}

        {formError ? (
          <Text type="supporting" style={{ color: 'var(--geist-red-700, #b42318)' }}>
            {formError}
          </Text>
        ) : null}

        {finished ? (
          <Text type="supporting">
            完成 {doneCount} 个{errorCount ? `，失败 ${errorCount} 个` : ''}。
          </Text>
        ) : null}

        <Stack direction="horizontal" gap={2} justify="end">
          <Button
            label={finished ? '关闭' : '取消'}
            variant="secondary"
            isDisabled={!canClose}
            onClick={onClose}
          />
          {!finished ? (
            <Button
              label={
                running ? `上传中 ${doneCount}/${items.length}` : `开始上传（${items.length}）`
              }
              variant="primary"
              isDisabled={running || items.length === 0}
              isLoading={running}
              onClick={() => void start()}
            />
          ) : null}
        </Stack>
      </Stack>
    </Dialog>
  );
}
