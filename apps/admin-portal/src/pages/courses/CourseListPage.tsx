import { useEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Badge, Button, Dialog, Stack, Text, TextInput } from '@qhxh/ui';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  Inbox,
  Pencil,
  Plus,
  Search,
  Trash2,
  Video,
} from 'lucide-react';
import {
  COURSE_CONTENT_FORM_LABEL,
  COURSE_EXAM_TYPE_LABEL,
  type CourseCollectionDto,
  type CourseContentForm,
  type CourseDto,
  type CourseExamType,
} from '@qhxh/types';
import { adminPath, useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';
import { apiClient } from '../../lib/api';
import { contentPaths } from '../../routes/contentPaths';
import { CourseBatchUploadDialog } from './CourseBatchUploadDialog';
import { formatVideoDuration, isAcceptedVideoFile } from './courseMedia';
import {
  UNASSIGNED_COLLECTION_KEY,
  buildCollectionFolders,
  isUnassignedKey,
  parseCollectionKey,
  unassignedVideos,
  videosInCollection,
} from './courseTree';

export default function CourseListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [deleteCollectionId, setDeleteCollectionId] = useState<number | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [uploadTarget, setUploadTarget] = useState<{ id: number; title: string } | null>(null);
  const [dropKey, setDropKey] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);
  const folderDraftRef = useRef<HTMLInputElement>(null);
  const committingFolderRef = useRef(false);

  const selectedKey = searchParams.get('collection') || '';
  const collections = useContentCrud<CourseCollectionDto>('course-collections', { pageSize: 1000 });
  const courses = useContentCrud<CourseDto>('courses', { pageSize: 1000 });

  const folders = useMemo(
    () => buildCollectionFolders(collections.list.data, courses.list.data || []),
    [collections.list.data, courses.list.data],
  );
  const orphanVideos = useMemo(
    () => unassignedVideos(courses.list.data || []),
    [courses.list.data],
  );
  const selectedCollectionId = parseCollectionKey(selectedKey);
  const selectedFolder = folders.find((folder) => folder.key === selectedKey);
  const unassignedSelected = isUnassignedKey(selectedKey);

  useEffect(() => {
    if (!selectedKey) return;
    setExpanded((prev) => {
      if (prev.has(selectedKey)) return prev;
      const next = new Set(prev);
      next.add(selectedKey);
      return next;
    });
  }, [selectedKey]);

  useEffect(() => {
    if (creatingFolder) folderDraftRef.current?.focus();
  }, [creatingFolder]);

  const listedVideos = useMemo(() => {
    const all = courses.list.data || [];
    let rows: CourseDto[];
    if (selectedCollectionId != null) {
      rows = videosInCollection(all, selectedCollectionId);
    } else if (unassignedSelected) {
      rows = orphanVideos;
    } else {
      rows = all;
    }
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((item) => {
      const hay = `${item.title} ${item.teacherName ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [courses.list.data, selectedCollectionId, unassignedSelected, orphanVideos, search]);

  const selectFolder = (key: string) => {
    const next = new URLSearchParams(searchParams);
    if (!key) next.delete('collection');
    else next.set('collection', key);
    setSearchParams(next, { replace: true });
  };

  const toggleExpand = (key: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const resolveUploadTarget = (folderKey?: string) => {
    const key = folderKey ?? selectedKey;
    const id = parseCollectionKey(key);
    if (id == null) return null;
    const title = folders.find((folder) => folder.key === key)?.title || `合集 #${id}`;
    return { id, title, key };
  };

  const startCreateFolder = () => {
    setHint(null);
    setCreateError(null);
    committingFolderRef.current = false;
    if (creatingFolder) {
      folderDraftRef.current?.focus();
      return;
    }
    setNewTitle('');
    setCreatingFolder(true);
  };

  const cancelCreateFolder = () => {
    if (committingFolderRef.current) return;
    setCreatingFolder(false);
    setNewTitle('');
    setCreateError(null);
  };

  const openNewVideo = (folderKey?: string) => {
    const key = folderKey ?? selectedKey;
    const id = parseCollectionKey(key);
    if (id == null) {
      navigate(contentPaths.courseVideosNew);
      return;
    }
    if (key !== selectedKey) selectFolder(key);
    navigate(contentPaths.courseVideosNewAt(id));
  };

  const openUpload = (files: File[], folderKey?: string) => {
    const target = resolveUploadTarget(folderKey);
    if (!target) {
      setHint(folders.length ? '请把视频拖到左侧某个合集上' : '请先新建合集，再往里面上传视频');
      if (!folders.length) startCreateFolder();
      return;
    }
    setHint(null);
    setUploadTarget({ id: target.id, title: target.title });
    if (folderKey && folderKey !== selectedKey) selectFolder(folderKey);
    setPendingFiles(files);
    setUploadOpen(true);
  };

  const handleCreateCollection = async () => {
    const title = newTitle.trim();
    if (!title) {
      cancelCreateFolder();
      return;
    }
    if (committingFolderRef.current) return;
    committingFolderRef.current = true;
    setCreateError(null);
    try {
      const created = (await collections.create.mutateAsync({
        title,
        status: 'published',
      })) as CourseCollectionDto & { data?: CourseCollectionDto };
      const row = created.data ?? created;
      setCreatingFolder(false);
      setNewTitle('');
      if (row?.id) selectFolder(String(row.id));
      // keep committingFolderRef so the unmount blur does not create twice
    } catch (err) {
      committingFolderRef.current = false;
      setCreateError(err instanceof Error ? err.message : '新建合集失败');
    }
  };

  const handleDeleteCollection = async () => {
    if (deleteCollectionId == null) return;
    await collections.remove.mutateAsync(deleteCollectionId);
    setDeleteCollectionId(null);
    if (selectedCollectionId === deleteCollectionId) selectFolder('');
  };

  const handleMove = async (index: number, delta: number) => {
    if (selectedCollectionId == null || moving) return;
    const next = [...listedVideos];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    setMoving(true);
    try {
      await apiClient.put(adminPath('course-collections', selectedCollectionId, 'items'), {
        items: next.map((row, sortOrder) => ({ courseId: row.id, sortOrder })),
      });
      await Promise.all([courses.list.refetch(), collections.list.refetch()]);
    } finally {
      setMoving(false);
    }
  };

  const takeDroppedFiles = (event: DragEvent, folderKey?: string) => {
    event.preventDefault();
    setDropKey(null);
    const files = Array.from(event.dataTransfer?.files ?? []).filter(isAcceptedVideoFile);
    if (!files.length) return;
    const key = folderKey ?? selectedKey;
    if (parseCollectionKey(key) == null) return;
    openUpload(files, key);
  };

  const folderTitle = !selectedKey
    ? '全部视频'
    : unassignedSelected
      ? '未合集'
      : selectedFolder?.title || `合集 #${selectedKey}`;
  const canUpload = selectedCollectionId != null;
  const emptyTitle = search.trim()
    ? '没有匹配的视频'
    : unassignedSelected
      ? '没有未合集的视频'
      : selectedCollectionId != null
        ? '这个合集还没有视频'
        : '还没有视频';

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="课程中心"
        description="左侧合集是文件夹。点目录旁的 + 新建合集，点某个合集旁的 + 上传视频。也可以把视频文件拖进合集。"
      />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(220px, 280px) minmax(0, 1fr)',
          gap: 16,
          alignItems: 'start',
        }}
      >
        <aside
          style={{
            border: '1px solid var(--color-border)',
            borderRadius: 12,
            background: 'var(--color-background-surface)',
            padding: 8,
            minHeight: 360,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', padding: '4px 4px 8px 8px' }}>
            <Text type="supporting" as="span" style={{ flex: 1 }}>
              合集
            </Text>
            <button
              type="button"
              aria-label="新建合集"
              title="新建合集"
              onClick={startCreateFolder}
              style={TREE_ICON_BTN_STYLE}
            >
              <Plus size={14} />
            </button>
          </div>

          <button type="button" onClick={() => selectFolder('')} style={treeBtnStyle(!selectedKey)}>
            <Folder size={14} />
            <span style={{ flex: 1 }}>全部视频</span>
            <Text type="supporting" as="span">
              {courses.list.data?.length ?? 0}
            </Text>
          </button>

          {folders.map((folder) => {
            const open = expanded.has(folder.key);
            const active = selectedKey === folder.key;
            const videos = videosInCollection(courses.list.data || [], folder.id);
            return (
              <div
                key={folder.key}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDropKey(folder.key);
                }}
                onDragLeave={() => setDropKey((cur) => (cur === folder.key ? null : cur))}
                onDrop={(event) => takeDroppedFiles(event, folder.key)}
                style={{
                  borderRadius: 8,
                  outline:
                    dropKey === folder.key ? '2px solid var(--geist-blue-600, #0a84ff)' : undefined,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <button
                    type="button"
                    aria-label={open ? '收起' : '展开'}
                    onClick={() => toggleExpand(folder.key)}
                    style={CHEVRON_STYLE}
                  >
                    {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      selectFolder(folder.key);
                      setExpanded((prev) => new Set(prev).add(folder.key));
                    }}
                    style={{ ...treeBtnStyle(active), flex: 1, width: 'auto', minWidth: 0 }}
                  >
                    {open ? <FolderOpen size={14} /> : <Folder size={14} />}
                    <span style={{ flex: 1 }}>{folder.title}</span>
                    <Text type="supporting" as="span">
                      {folder.videoCount}
                    </Text>
                  </button>
                  <button
                    type="button"
                    aria-label={`在「${folder.title}」中上传视频`}
                    title="上传视频"
                    onClick={(event) => {
                      event.stopPropagation();
                      openNewVideo(folder.key);
                    }}
                    style={TREE_ICON_BTN_STYLE}
                  >
                    <Plus size={14} />
                  </button>
                </div>
                {open
                  ? videos.map((video) => (
                      <button
                        key={video.id}
                        type="button"
                        onClick={() =>
                          navigate(contentPaths.courseVideosEditAt(video.id, folder.key))
                        }
                        style={{ ...treeBtnStyle(false), paddingLeft: 36 }}
                      >
                        <Video size={14} />
                        <span style={{ flex: 1 }}>{video.title}</span>
                      </button>
                    ))
                  : null}
              </div>
            );
          })}

          {creatingFolder ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void handleCreateCollection();
              }}
              style={{ padding: '4px 8px 4px 28px' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Folder size={14} />
                <input
                  ref={folderDraftRef}
                  aria-label="合集标题"
                  value={newTitle}
                  placeholder="合集名称"
                  disabled={collections.create.isPending}
                  onChange={(event) => setNewTitle(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      event.preventDefault();
                      cancelCreateFolder();
                    }
                  }}
                  onBlur={() => {
                    if (!newTitle.trim()) cancelCreateFolder();
                    else void handleCreateCollection();
                  }}
                  style={FOLDER_DRAFT_INPUT_STYLE}
                />
              </div>
              {createError ? (
                <Text type="supporting" style={{ color: 'var(--geist-red-700)', marginTop: 4 }}>
                  {createError}
                </Text>
              ) : null}
            </form>
          ) : null}

          <div style={{ display: 'flex', alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => selectFolder(UNASSIGNED_COLLECTION_KEY)}
              style={{ ...treeBtnStyle(unassignedSelected), flex: 1, width: 'auto', minWidth: 0 }}
            >
              <Inbox size={14} />
              <span style={{ flex: 1 }}>未合集</span>
              <Text type="supporting" as="span">
                {orphanVideos.length}
              </Text>
            </button>
            <button
              type="button"
              aria-label="上传未合集视频"
              title="上传视频"
              onClick={() => openNewVideo(UNASSIGNED_COLLECTION_KEY)}
              style={TREE_ICON_BTN_STYLE}
            >
              <Plus size={14} />
            </button>
          </div>
        </aside>

        <section
          style={{
            minWidth: 0,
            borderRadius: 12,
            outline:
              canUpload && dropKey === selectedKey
                ? '2px dashed var(--geist-blue-600, #0a84ff)'
                : undefined,
            outlineOffset: 4,
          }}
          onDragOver={(event) => {
            if (!canUpload) return;
            event.preventDefault();
            setDropKey(selectedKey);
          }}
          onDragLeave={() => setDropKey((cur) => (cur === selectedKey ? null : cur))}
          onDrop={(event) => takeDroppedFiles(event)}
        >
          <Stack gap={3}>
            {hint ? (
              <Text type="supporting" style={{ color: 'var(--geist-red-700, #b42318)' }}>
                {hint}
              </Text>
            ) : null}
            <Stack direction="horizontal" gap={3} vAlign="center" justify="between">
              <Stack gap={0}>
                <Text type="large">{folderTitle}</Text>
                <Text type="supporting" color="secondary">
                  {listedVideos.length} 个视频
                  {canUpload ? ' · 可把多个视频文件拖到这里上传' : ''}
                  {!selectedKey ? ' · 点某个合集旁的 + 上传视频' : ''}
                  {unassignedSelected ? ' · 这些视频还没有放进合集' : ''}
                </Text>
              </Stack>
              <Stack direction="horizontal" gap={2} vAlign="center">
                {selectedCollectionId != null ? (
                  <>
                    <Button
                      label="编辑合集"
                      icon={<Pencil size={14} />}
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate(contentPaths.collectionsEdit(selectedCollectionId))}
                    />
                    <Button
                      label="删除合集"
                      icon={<Trash2 size={14} />}
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteCollectionId(selectedCollectionId)}
                    />
                  </>
                ) : null}
                <TextInput
                  label="搜索"
                  isLabelHidden
                  placeholder="搜索标题 / 教师"
                  value={search}
                  onChange={setSearch}
                  startIcon={<Search size={16} />}
                  style={{ maxWidth: 240 }}
                />
              </Stack>
            </Stack>

            {!canUpload && selectedKey === '' ? (
              <Text type="supporting" color="secondary">
                点左侧目录的 + 新建合集，再点合集旁的 + 上传视频。
              </Text>
            ) : null}

            <CrudTable
              loading={courses.list.isLoading || collections.list.isLoading}
              data={listedVideos}
              emptyTitle={emptyTitle}
              onEdit={(row) =>
                navigate(contentPaths.courseVideosEditAt(row.id, selectedKey || undefined))
              }
              onDelete={(id) => courses.remove.mutateAsync(id)}
              extraActions={
                selectedCollectionId != null && !search.trim()
                  ? (row) => {
                      const index = listedVideos.findIndex((item) => item.id === row.id);
                      return (
                        <>
                          <Button
                            label="上移"
                            icon={<ArrowUp size={14} />}
                            variant="ghost"
                            size="sm"
                            isIconOnly
                            isDisabled={moving || index <= 0}
                            onClick={() => void handleMove(index, -1)}
                          />
                          <Button
                            label="下移"
                            icon={<ArrowDown size={14} />}
                            variant="ghost"
                            size="sm"
                            isIconOnly
                            isDisabled={moving || index < 0 || index >= listedVideos.length - 1}
                            onClick={() => void handleMove(index, 1)}
                          />
                        </>
                      );
                    }
                  : undefined
              }
              columns={[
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
                  key: 'duration',
                  header: '时长',
                  render: (row) => formatVideoDuration(row.videoDuration),
                },
                ...(!selectedCollectionId
                  ? [
                      {
                        key: 'collections',
                        header: '合集',
                        render: (row: CourseDto) => {
                          const names = (row.collections ?? [])
                            .map((item) => item.title)
                            .filter(Boolean);
                          if (names.length) return names.join('、');
                          const n = row.collectionIds?.length ?? 0;
                          return n > 0 ? `${n}` : '-';
                        },
                      },
                    ]
                  : []),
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
        </section>
      </div>

      <Dialog
        isOpen={deleteCollectionId !== null}
        onOpenChange={() => setDeleteCollectionId(null)}
        purpose="info"
      >
        <Stack gap={4} padding={4} style={{ minWidth: 360 }}>
          <Text type="large">删除合集？</Text>
          <Text type="supporting">
            只删除这个目录，里面的视频不会被删，会回到「未合集」。此操作不可撤销。
          </Text>
          <Stack direction="horizontal" gap={2} justify="end">
            <Button label="取消" variant="secondary" onClick={() => setDeleteCollectionId(null)} />
            <Button
              label="删除合集"
              variant="destructive"
              isLoading={collections.remove.isPending}
              onClick={() => void handleDeleteCollection()}
            />
          </Stack>
        </Stack>
      </Dialog>

      {uploadTarget ? (
        <CourseBatchUploadDialog
          isOpen={uploadOpen}
          collectionId={uploadTarget.id}
          collectionTitle={uploadTarget.title}
          files={pendingFiles}
          onClose={() => {
            setUploadOpen(false);
            setPendingFiles([]);
          }}
        />
      ) : null}
    </Stack>
  );
}

function treeBtnStyle(active: boolean): CSSProperties {
  return {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    width: '100%',
    border: 0,
    background: active ? 'var(--geist-gray-100, #f2f2f2)' : 'transparent',
    borderRadius: 8,
    padding: '6px 8px',
    cursor: 'pointer',
    textAlign: 'left',
    font: 'inherit',
    fontSize: 13,
    color: 'var(--color-text-primary)',
  };
}

const CHEVRON_STYLE: CSSProperties = {
  border: 0,
  background: 'transparent',
  padding: '6px 2px 6px 6px',
  cursor: 'pointer',
  color: 'var(--color-text-secondary)',
  display: 'flex',
  alignItems: 'center',
};

const TREE_ICON_BTN_STYLE: CSSProperties = {
  border: 0,
  background: 'transparent',
  padding: 4,
  cursor: 'pointer',
  color: 'var(--color-text-secondary)',
  display: 'flex',
  alignItems: 'center',
  flexShrink: 0,
  borderRadius: 6,
};

const FOLDER_DRAFT_INPUT_STYLE: CSSProperties = {
  flex: 1,
  minWidth: 0,
  border: '1px solid var(--color-border)',
  borderRadius: 6,
  padding: '4px 8px',
  font: 'inherit',
  fontSize: 13,
  outline: 'none',
  background: 'var(--color-background-surface)',
  color: 'var(--color-text-primary)',
};
