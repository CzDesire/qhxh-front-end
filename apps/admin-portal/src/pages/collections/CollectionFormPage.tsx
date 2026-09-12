import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button, Grid, Selector, Stack, Text, TextArea, TextInput } from '@qhxh/ui';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import type { CourseCollectionDto, CourseCollectionItemDto, CourseDto } from '@qhxh/types';
import { adminPath, useContentCrud } from '../../features/content/hooks/useContentCrud';
import { FormPageShell } from '../../features/content/components/FormPageShell';
import { ImageUploadField } from '../../features/content/components/ImageUploadField';
import { apiClient } from '../../lib/api';
import { contentPaths } from '../../routes/contentPaths';

const STATUS_OPTIONS = [
  { value: 'published', label: '已上架（用户端可见）' },
  { value: 'draft', label: '草稿' },
] as const;

export default function CollectionFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { create, update } = useContentCrud<CourseCollectionDto>('course-collections');
  const courses = useContentCrud<CourseDto>('courses');
  const [title, setTitle] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [items, setItems] = useState<CourseCollectionItemDto[]>([]);
  const [pickId, setPickId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const detail = useQuery({
    queryKey: ['admin', 'course-collections', id],
    enabled: isEdit,
    queryFn: async () => {
      const res = await apiClient.get(adminPath('course-collections', Number(id)));
      const payload = res as unknown as CourseCollectionDto & { data?: CourseCollectionDto };
      return payload.data ?? (payload as CourseCollectionDto);
    },
  });

  useEffect(() => {
    if (!detail.data) return;
    setTitle(detail.data.title || '');
    setCoverUrl(detail.data.coverUrl || '');
    setDescription(detail.data.description || '');
    setStatus(
      detail.data.status === 'draft' || detail.data.isPublic === false ? 'draft' : 'published',
    );
    setItems(detail.data.items ?? []);
  }, [detail.data]);

  const courseMap = useMemo(() => {
    const map = new Map<number, CourseDto>();
    for (const row of courses.list.data || []) {
      map.set(row.id, row);
    }
    return map;
  }, [courses.list.data]);

  const availableToAdd = useMemo(() => {
    const used = new Set(items.map((it) => it.courseId));
    return (courses.list.data || []).filter((c) => !used.has(c.id));
  }, [courses.list.data, items]);

  const addPicked = () => {
    const courseId = Number(pickId);
    if (!courseId) return;
    const course = courseMap.get(courseId);
    setItems((prev) => [
      ...prev,
      {
        courseId,
        title: course?.title,
        coverUrl: course?.coverUrl,
        hasVideo: Boolean(course?.videoUrl || course?.hasVideo),
        examType: course?.examType,
        contentForm: course?.contentForm,
      },
    ]);
    setPickId('');
  };

  const move = (index: number, delta: number) => {
    setItems((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      const tmp = next[index];
      next[index] = next[target];
      next[target] = tmp;
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('请填写合集标题');
      return;
    }
    const payload = {
      title: title.trim(),
      coverUrl,
      description,
      status,
      items: items.map((it, index) => ({ courseId: it.courseId, sortOrder: index })),
    };
    try {
      if (isEdit) {
        await update.mutateAsync({ id: Number(id), payload });
        navigate(contentPaths.coursesAt(id));
      } else {
        const created = (await create.mutateAsync(payload)) as CourseCollectionDto & {
          data?: CourseCollectionDto;
        };
        const row = created.data ?? created;
        navigate(contentPaths.coursesAt(row?.id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败');
    }
  };

  const isSubmitting = create.isPending || update.isPending;

  return (
    <FormPageShell
      title={isEdit ? '编辑合集' : '新建合集'}
      onBack={() => navigate(contentPaths.coursesAt(isEdit ? id : undefined))}
      maxWidth="56rem"
    >
      <form onSubmit={handleSubmit}>
        <Stack gap={4}>
          <TextInput label="合集标题" value={title} onChange={setTitle} isRequired />
          <TextArea label="简介" value={description} onChange={setDescription} rows={3} />
          <ImageUploadField
            label="合集封面"
            value={coverUrl}
            onChange={setCoverUrl}
            variant="cover"
            hint="建议 16:9"
          />
          <Selector
            label="状态"
            options={[...STATUS_OPTIONS]}
            value={status}
            onChange={(value) => setStatus(value as 'published' | 'draft')}
          />

          <Stack gap={2}>
            <Text type="label" weight="medium">
              分集（{items.length}）
            </Text>
            <Text type="supporting" color="secondary">
              顺序即用户端选集顺序。同一视频可属于多个合集。
            </Text>
            <Grid columns={2} gap={3}>
              <Selector
                label="从已有视频加入"
                options={[
                  { value: '', label: availableToAdd.length ? '选择视频' : '没有可加入的视频' },
                  ...availableToAdd.map((c) => ({ value: String(c.id), label: c.title })),
                ]}
                value={pickId}
                onChange={setPickId}
              />
              <Button
                type="button"
                label="加入"
                icon={<Plus size={16} />}
                variant="secondary"
                isDisabled={!pickId}
                onClick={addPicked}
              />
            </Grid>

            {items.length === 0 ? (
              <Text type="supporting">还没有分集。先上传视频，再加入合集。</Text>
            ) : (
              <Stack gap={2}>
                {items.map((item, index) => (
                  <div
                    key={`${item.courseId}-${index}`}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'auto 64px 1fr auto',
                      gap: 12,
                      alignItems: 'center',
                      padding: 8,
                      border: '1px solid var(--color-border)',
                      borderRadius: 8,
                    }}
                  >
                    <Text type="supporting" style={{ width: 28, textAlign: 'center' }}>
                      {index + 1}
                    </Text>
                    {item.coverUrl ? (
                      <img
                        src={item.coverUrl}
                        alt=""
                        style={{ width: 64, height: 36, objectFit: 'cover', borderRadius: 4 }}
                      />
                    ) : (
                      <div
                        style={{
                          width: 64,
                          height: 36,
                          borderRadius: 4,
                          background: 'var(--color-background-muted)',
                        }}
                      />
                    )}
                    <Text type="label" maxLines={1}>
                      {item.title ||
                        courseMap.get(item.courseId)?.title ||
                        `视频 #${item.courseId}`}
                    </Text>
                    <Stack direction="horizontal" gap={1}>
                      <Button
                        type="button"
                        label="上移"
                        icon={<ArrowUp size={14} />}
                        variant="ghost"
                        size="sm"
                        isIconOnly
                        isDisabled={index === 0}
                        onClick={() => move(index, -1)}
                      />
                      <Button
                        type="button"
                        label="下移"
                        icon={<ArrowDown size={14} />}
                        variant="ghost"
                        size="sm"
                        isIconOnly
                        isDisabled={index === items.length - 1}
                        onClick={() => move(index, 1)}
                      />
                      <Button
                        type="button"
                        label="移除"
                        icon={<Trash2 size={14} />}
                        variant="ghost"
                        size="sm"
                        isIconOnly
                        onClick={() => setItems((prev) => prev.filter((_, i) => i !== index))}
                      />
                    </Stack>
                  </div>
                ))}
              </Stack>
            )}
          </Stack>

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
              onClick={() => navigate(contentPaths.coursesAt(isEdit ? id : undefined))}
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
