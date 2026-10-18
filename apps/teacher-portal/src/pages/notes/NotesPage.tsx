import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  Dialog,
  EmptyState,
  Selector,
  Stack,
  Text,
  TextArea,
  TextInput,
  Thinking,
} from '@qhxh/ui';
import { Plus, Trash2 } from 'lucide-react';
import type { ClassNoteDto } from '@qhxh/types';
import { PageHeader } from '../../features/teacher/components/PageHeader';
import { useCourses } from '../../features/teacher/hooks/useCourses';
import { useNoteMutations, useNotes } from '../../features/teacher/hooks/useNotes';
import { formatDateTime } from '../../features/teacher/utils/format';

type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

export default function NotesPage() {
  const notesQuery = useNotes();
  const courses = useCourses();
  const { save, remove } = useNoteMutations();

  const [selectedId, setSelectedId] = useState<number | 'new' | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [courseId, setCourseId] = useState<number | undefined>();
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [deleteTarget, setDeleteTarget] = useState<ClassNoteDto | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notes = notesQuery.data || [];
  const selected = useMemo(
    () => (typeof selectedId === 'number' ? notes.find((n) => n.id === selectedId) : null),
    [notes, selectedId],
  );

  useEffect(() => {
    if (selected) {
      setTitle(selected.title);
      setContent(selected.content);
      setCourseId(selected.courseId);
      setSaveState('idle');
    } else if (selectedId === 'new') {
      setTitle('');
      setContent('');
      setCourseId(courses.data?.[0]?.id);
      setSaveState('idle');
    }
  }, [selected, selectedId, courses.data]);

  useEffect(() => {
    if (selectedId == null) return;
    if (selectedId !== 'new' && selected) {
      if (
        title === selected.title &&
        content === selected.content &&
        courseId === selected.courseId
      ) {
        return;
      }
    }
    if (selectedId === 'new' && !title && !content) return;

    setSaveState('dirty');
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      void autoSave();
    }, 3000);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, content, courseId]);

  const autoSave = async () => {
    if (!courseId || !title.trim()) return;
    setSaveState('saving');
    const draftKey = `note_draft_${selectedId === 'new' ? 'new' : selectedId}`;
    try {
      const result = await save.mutateAsync({
        id: selectedId === 'new' ? undefined : (selectedId as number),
        courseId,
        title: title.trim(),
        content,
      });
      localStorage.removeItem(draftKey);
      setSaveState('saved');
      if (selectedId === 'new') {
        setSelectedId(result.id);
      }
    } catch {
      localStorage.setItem(
        draftKey,
        JSON.stringify({ title, content, courseId, updatedAt: Date.now() }),
      );
      setSaveState('error');
    }
  };

  const saveStateLabel = {
    idle: '',
    dirty: '未保存',
    saving: '保存中…',
    saved: '已保存',
    error: '保存失败（已本地备份）',
  }[saveState];

  if (notesQuery.isLoading) return <Thinking variant="page" />;

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="课堂笔记"
        description="按课程记录笔记，停止输入 3 秒自动保存"
        createLabel="新建笔记"
        onCreate={() => setSelectedId('new')}
      />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '280px 1fr',
          gap: 'var(--spacing-4)',
          minHeight: 'calc(100vh - 14rem)',
        }}
      >
        <Stack
          gap={2}
          padding={3}
          style={{
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            background: 'var(--color-background-surface)',
            overflow: 'auto',
          }}
        >
          <Button
            label="新建笔记"
            icon={<Plus size={16} />}
            size="sm"
            variant="secondary"
            onClick={() => setSelectedId('new')}
          />
          {notes.length === 0 ? (
            <EmptyState title="暂无笔记" isCompact />
          ) : (
            notes.map((note) => (
              <button
                key={note.id}
                type="button"
                onClick={() => setSelectedId(note.id)}
                style={{
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border:
                    selectedId === note.id
                      ? '1px solid var(--color-gray-900)'
                      : '1px solid var(--color-border)',
                  background: selectedId === note.id ? 'var(--color-gray-100)' : 'transparent',
                  cursor: 'pointer',
                }}
              >
                <Text type="body" weight="semibold">
                  {note.title}
                </Text>
                <Text type="supporting" color="secondary">
                  {note.courseName || `课程 #${note.courseId}`}
                </Text>
                <Text type="supporting" color="secondary">
                  {formatDateTime(note.updatedAt)}
                </Text>
              </button>
            ))
          )}
        </Stack>

        <div
          style={{
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            background: 'var(--color-background-surface)',
            padding: 'var(--spacing-4)',
          }}
        >
          {selectedId == null ? (
            <EmptyState title="选择左侧笔记或新建" isCompact />
          ) : (
            <Stack gap={4}>
              <Stack direction="horizontal" gap={3} vAlign="center" justify="between">
                <Text type="supporting" color="secondary">
                  {saveStateLabel}
                </Text>
                <Stack direction="horizontal" gap={2}>
                  <Button
                    label="立即保存"
                    size="sm"
                    variant="secondary"
                    isLoading={save.isPending}
                    onClick={() => autoSave()}
                  />
                  {typeof selectedId === 'number' ? (
                    <Button
                      label="删除"
                      icon={<Trash2 size={16} />}
                      size="sm"
                      variant="ghost"
                      onClick={() => selected && setDeleteTarget(selected)}
                    />
                  ) : null}
                </Stack>
              </Stack>

              <TextInput
                label="标题"
                value={title}
                onChange={setTitle}
                placeholder="笔记标题"
                isRequired
              />

              <Selector
                label="所属课程"
                options={(courses.data || []).map((c) => c.title)}
                value={
                  courses.data?.find((c) => c.id === courseId)?.title ||
                  courses.data?.[0]?.title ||
                  ''
                }
                onChange={(title) => {
                  const found = courses.data?.find((c) => c.title === title);
                  if (found) setCourseId(found.id);
                }}
              />

              <TextArea
                label="内容"
                value={content}
                onChange={setContent}
                rows={16}
                placeholder="记录课堂要点…"
              />
            </Stack>
          )}
        </div>
      </div>

      <Dialog
        isOpen={deleteTarget !== null}
        onOpenChange={() => setDeleteTarget(null)}
        purpose="info"
      >
        <Stack gap={4} padding={4}>
          <Text type="large">确认删除笔记？</Text>
          <Stack direction="horizontal" gap={2} justify="end">
            <Button label="取消" variant="secondary" onClick={() => setDeleteTarget(null)} />
            <Button
              label="删除"
              variant="destructive"
              isLoading={remove.isPending}
              onClick={async () => {
                if (!deleteTarget) return;
                await remove.mutateAsync(deleteTarget.id);
                setDeleteTarget(null);
                setSelectedId(null);
              }}
            />
          </Stack>
        </Stack>
      </Dialog>
    </Stack>
  );
}
