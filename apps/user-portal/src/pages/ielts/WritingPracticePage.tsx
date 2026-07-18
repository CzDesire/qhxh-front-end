import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Button,
  Card,
  Dialog,
  DialogHeader,
  ProgressBar,
  Stack,
  Text,
  TextArea,
  Thinking,
} from '@qhxh/ui';
import { PartTabs } from '../../features/ielts/components/PartTabs';
import { PracticeTopBar } from '../../features/ielts/components/PracticeTopBar';
import {
  useSaveDraft,
  useSubmitPractice,
} from '../../features/ielts/hooks/usePracticeActions';
import { useWritingTask } from '../../features/ielts/hooks/useSubjectContent';
import { usePracticeStore } from '../../features/ielts/stores/practiceStore';

function countWords(text: string) {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export default function WritingPracticePage() {
  const { setId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const task = (Number(searchParams.get('task') || 1) === 2 ? 2 : 1) as 1 | 2;
  const isMock = searchParams.get('mock') === '1';

  const { data, isLoading } = useWritingTask(setId, task);
  const submit = useSubmitPractice();
  const saveDraft = useSaveDraft();
  const { setSession, clearSession, startAt } = usePracticeStore();

  const [task1, setTask1] = useState('');
  const [task2, setTask2] = useState('');
  const [showSubmit, setShowSubmit] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const draftKey = `ielts_draft_${setId}_writing`;

  useEffect(() => {
    setSession({ setId, subject: 'writing', part: task, mockExam: isMock });
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { task1?: string; task2?: string };
        setTask1(parsed.task1 || '');
        setTask2(parsed.task2 || '');
      }
    } catch {
      /* ignore */
    }
  }, [setId, task, isMock, setSession, draftKey]);

  useEffect(() => {
    const id = window.setInterval(() => {
      localStorage.setItem(draftKey, JSON.stringify({ task1, task2 }));
    }, 30_000);
    return () => window.clearInterval(id);
  }, [task1, task2, draftKey]);

  useEffect(() => {
    localStorage.setItem(draftKey, JSON.stringify({ task1, task2 }));
  }, [task1, task2, draftKey]);

  const content = task === 1 ? task1 : task2;
  const setContent = task === 1 ? setTask1 : setTask2;
  const words = countWords(content);
  const minWords = data?.wordCountMin ?? (task === 1 ? 150 : 250);
  const remainingSeconds = useMemo(() => (data?.durationMinutes ?? 20) * 60, [data]);

  const changeTask = (next: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('task', String(next));
    setSearchParams(params);
  };

  const handleSubmit = async () => {
    await submit.mutateAsync({
      setId,
      subject: 'writing',
      part: task,
      answers: { task1, task2 },
      content: JSON.stringify({ task1, task2 }),
      durationSeconds: startAt ? Math.floor((Date.now() - startAt) / 1000) : 0,
    });
    clearSession();
    localStorage.removeItem(draftKey);
  };

  if (isLoading || !data) return <Thinking variant="page" />;

  return (
    <div style={{ minHeight: 'calc(100vh - 64px)', display: 'flex', flexDirection: 'column' }}>
      <PracticeTopBar
        title={`写作 · 任务 ${task}`}
        remainingSeconds={remainingSeconds}
        mockExamLabel={isMock ? '模考中 · 第 3/4 科' : undefined}
        onBack={() => navigate(`/ielts/practice/${setId}`)}
        onExit={() => navigate(`/ielts/practice/${setId}`)}
        onExpire={() => setShowSubmit(true)}
      />

      <div style={{ padding: 'var(--spacing-4)', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <PartTabs labels={['任务 1', '任务 2']} value={task} onChange={changeTask} />

        <Card padding={4} style={{ background: 'var(--geist-background-200, #fafafa)' }}>
          <Stack gap={3}>
            <Text type="body">{data.description}</Text>
            {data.chartImageUrl && (
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                style={{ border: 0, padding: 0, background: 'transparent', cursor: 'pointer' }}
              >
                <img
                  src={data.chartImageUrl}
                  alt="写作任务图表"
                  loading="lazy"
                  style={{ maxWidth: '100%', borderRadius: 8 }}
                />
              </button>
            )}
            <Text type="supporting" style={{ color: 'var(--geist-amber-700, #ffae00)' }}>
              请至少写 {minWords} 词
            </Text>
          </Stack>
        </Card>

        <Card padding={4}>
          <Stack gap={3}>
            <Stack direction="horizontal" hAlign="between" vAlign="center">
              <Text
                type="label"
                style={{
                  color:
                    words < minWords
                      ? 'var(--geist-amber-700, #ffae00)'
                      : 'var(--geist-green-700, #28a948)',
                }}
              >
                {words} / {minWords} 词
              </Text>
              <Button
                size="sm"
                variant="ghost"
                label="清空"
                onClick={() => {
                  if (window.confirm('确认清空当前任务内容？')) setContent('');
                }}
              />
            </Stack>
            <ProgressBar value={Math.min(words, minWords)} max={minWords} showLabel={false} />
            <TextArea
              label="作文"
              isLabelHidden
              value={content}
              onChange={setContent}
              rows={14}
              placeholder="请输入作文内容..."
            />
          </Stack>
        </Card>
      </div>

      <div
        style={{
          position: 'sticky',
          bottom: 0,
          borderTop: '1px solid var(--color-border)',
          background: 'var(--color-background-surface)',
          padding: 'var(--spacing-3) var(--spacing-4)',
        }}
      >
        <Stack direction="horizontal" gap={2} hAlign="end">
          <Button
            variant="ghost"
            label="保存草稿"
            onClick={() =>
              saveDraft.mutate({
                setId,
                subject: 'writing',
                part: task,
                answers: { task1, task2 },
                content: JSON.stringify({ task1, task2 }),
              })
            }
          />
          <Button
            variant="primary"
            label={task === 1 ? '提交任务 1' : '提交全部'}
            isDisabled={words < minWords}
            onClick={() => setShowSubmit(true)}
          />
        </Stack>
      </div>

      <Dialog isOpen={showSubmit} onOpenChange={setShowSubmit}>
        <DialogHeader
          title="提交写作"
          subtitle="提交后将触发 AI 评分（约 60 秒）。确认提交？"
          onOpenChange={setShowSubmit}
        />
        <div style={{ padding: 'var(--spacing-4)' }}>
          <Stack direction="horizontal" gap={2} hAlign="end">
            <Button variant="ghost" label="继续写作" onClick={() => setShowSubmit(false)} />
            <Button
              variant="primary"
              label={submit.isPending ? '提交中...' : '确认提交'}
              onClick={handleSubmit}
              isLoading={submit.isPending}
            />
          </Stack>
        </div>
      </Dialog>

      <Dialog isOpen={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogHeader title="图表预览" onOpenChange={setPreviewOpen} />
        <div style={{ padding: 'var(--spacing-4)' }}>
          {data.chartImageUrl && (
            <img src={data.chartImageUrl} alt="chart large" style={{ width: '100%' }} />
          )}
        </div>
      </Dialog>
    </div>
  );
}
