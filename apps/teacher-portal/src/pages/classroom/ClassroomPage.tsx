import { useMemo, useState } from 'react';
import { EmptyState, Stack, Text, Thinking } from '@qhxh/ui';
import { PageHeader } from '../../features/teacher/components/PageHeader';
import { PPTViewer } from '../../features/teacher/components/PPTViewer';
import { useCoursePpt, useCourses } from '../../features/teacher/hooks/useCourses';

export default function ClassroomPage() {
  const courses = useCourses();
  const [courseId, setCourseId] = useState<number | undefined>();
  const [pptId, setPptId] = useState<number | undefined>();

  const selectedCourseId = courseId ?? courses.data?.[0]?.id;
  const ppts = useCoursePpt(selectedCourseId);

  const activePpt = useMemo(() => {
    const list = ppts.data || [];
    if (!list.length) return undefined;
    return list.find((p) => p.id === pptId) || list[0];
  }, [ppts.data, pptId]);

  if (courses.isLoading) return <Thinking variant="page" />;

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="课堂"
        description="选择课程课件并全屏演示（←/→ 翻页，F 全屏）"
      />

      {(courses.data || []).length === 0 ? (
        <EmptyState title="暂无可见课程，请联系管理员分配" />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '240px 1fr',
            gap: 'var(--spacing-4)',
            minHeight: 'calc(100vh - 12rem)',
          }}
        >
          <Stack
            gap={2}
            padding={3}
            style={{
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              background: 'var(--color-background-100)',
            }}
          >
            <Text type="label" color="secondary">
              课程
            </Text>
            {(courses.data || []).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setCourseId(c.id);
                  setPptId(undefined);
                }}
                style={{
                  textAlign: 'left',
                  padding: '8px 10px',
                  borderRadius: 'var(--radius-sm)',
                  border:
                    selectedCourseId === c.id
                      ? '1px solid var(--color-gray-900)'
                      : '1px solid transparent',
                  background:
                    selectedCourseId === c.id
                      ? 'var(--color-gray-100)'
                      : 'transparent',
                  cursor: 'pointer',
                }}
              >
                <Text type="body" weight="semibold">
                  {c.title}
                </Text>
                <Text type="supporting" color="secondary">
                  {c.subject || ''}
                </Text>
              </button>
            ))}

            <Text type="label" color="secondary" style={{ marginTop: 12 }}>
              课件
            </Text>
            {(ppts.data || []).length === 0 ? (
              <Text type="supporting" color="secondary">
                暂无课件
              </Text>
            ) : (
              (ppts.data || []).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPptId(p.id)}
                  style={{
                    textAlign: 'left',
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-sm)',
                    border:
                      activePpt?.id === p.id
                        ? '1px solid var(--color-gray-900)'
                        : '1px solid transparent',
                    background:
                      activePpt?.id === p.id ? 'var(--color-gray-100)' : 'transparent',
                    cursor: 'pointer',
                  }}
                >
                  <Text type="body">{p.fileName}</Text>
                </button>
              ))
            )}
          </Stack>

          <div style={{ minHeight: 480 }}>
            {ppts.isLoading ? (
              <Thinking variant="page" />
            ) : activePpt ? (
              <PPTViewer url={activePpt.fileUrl} />
            ) : (
              <EmptyState title="暂无课件，请联系管理员上传" />
            )}
          </div>
        </div>
      )}
    </Stack>
  );
}
