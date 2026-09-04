import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button, Dialog, DialogHeader, TextArea, Thinking } from '@qhxh/ui';
import { ExamSplitPane } from '../../features/ielts/components/ExamSplitPane';
import { ExamFooterNav } from '../../features/ielts/components/ExamFooterNav';
import { PracticeTopBar } from '../../features/ielts/components/PracticeTopBar';
import { useSaveDraft, useSubmitPractice } from '../../features/ielts/hooks/usePracticeActions';
import { useWritingTask } from '../../features/ielts/hooks/useSubjectContent';
import { usePracticeStore } from '../../features/ielts/stores/practiceStore';
import { PracticeLoadError } from '../../features/ielts/components/PracticeLoadError';
import { availablePartsOf } from '../../features/ielts/utils/score';

function countWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** 题干中的指令句（Summarise / Give reasons…）高亮黄色 */
function renderDescription(text: string) {
  return text
    .split(/(?<=[.?!])\s+/)
    .filter(Boolean)
    .map((sentence, i) =>
      /^(Summarise|Summarize|Give reasons|Write about)/i.test(sentence) ? (
        <mark key={i} className="exam-highlight">
          {sentence}{' '}
        </mark>
      ) : (
        <span key={i}>{sentence} </span>
      ),
    );
}

export default function WritingPracticePage() {
  const { setId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const task = (Number(searchParams.get('task') || 1) === 2 ? 2 : 1) as 1 | 2;
  const isMock = searchParams.get('mock') === '1';

  const { data, isLoading, isError, refetch } = useWritingTask(setId, task);
  const submit = useSubmitPractice();
  const saveDraft = useSaveDraft();
  const { setSession, clearSession, startAt } = usePracticeStore();

  const [task1, setTask1] = useState('');
  const [task2, setTask2] = useState('');
  const [showSubmit, setShowSubmit] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saved, setSaved] = useState(true);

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
    setSaved(false);
    localStorage.setItem(draftKey, JSON.stringify({ task1, task2 }));
    const id = window.setTimeout(() => setSaved(true), 600);
    return () => window.clearTimeout(id);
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
    const essayAnswers: Record<string, string> = {};
    for (const q of data?.questions ?? []) {
      essayAnswers[String(q.id)] = content;
    }
    await submit.mutateAsync({
      setId,
      subject: 'writing',
      part: task,
      answers: essayAnswers,
      content,
      durationSeconds: startAt ? Math.floor((Date.now() - startAt) / 1000) : 0,
    });
    clearSession();
    localStorage.removeItem(draftKey);
  };

  const parts = availablePartsOf({ availableParts: data?.availableParts, task: data?.task });
  const taskIndex = parts.indexOf(task);

  if (isLoading) return <Thinking variant="page" />;
  if (isError || !data) {
    return (
      <PracticeLoadError
        onRetry={() => refetch()}
        onBack={() => navigate('/ielts/practice?subject=writing')}
      />
    );
  }

  return (
    <div className="exam-page">
      <PracticeTopBar
        title={`写作 · 任务 ${task}`}
        remainingSeconds={remainingSeconds}
        mockExamLabel={isMock ? '模考中 · 第 3/4 科' : undefined}
        saved={saved}
        onBack={() => navigate(`/ielts/practice/${setId}`)}
        onExit={() => navigate(`/ielts/practice/${setId}`)}
        onExpire={() => setShowSubmit(true)}
        onSubmit={() => setShowSubmit(true)}
        submitDisabled={words < minWords}
        rightExtra={
          <Button
            size="sm"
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
        }
      />

      <ExamSplitPane
        mobileLabels={{ left: '题目', right: '作文' }}
        left={
          <div>
            <h2 className="exam-writing-task__title">WRITING TASK {task}</h2>
            <p className="exam-writing-task__meta">
              You should spend about {data.durationMinutes ?? (task === 1 ? 20 : 40)} minutes on
              this task.
            </p>
            <p className="exam-writing-task__desc">{renderDescription(data.description)}</p>
            <p className="exam-writing-task__min">
              You should write at least <strong>{minWords}</strong> words.
            </p>
            {data.chartImageUrl && (
              <button
                type="button"
                className="exam-writing-task__chart"
                onClick={() => setPreviewOpen(true)}
              >
                <img src={data.chartImageUrl} alt="写作任务图表" loading="lazy" />
              </button>
            )}
          </div>
        }
        right={
          <div className="exam-writing-editor">
            <TextArea
              label="作文"
              isLabelHidden
              className="exam-writing-editor__area"
              value={content}
              onChange={setContent}
              rows={16}
              placeholder="请输入作文内容..."
            />
            <div className="exam-writing-editor__status">
              <span
                style={{
                  color:
                    words < minWords
                      ? 'var(--geist-amber-700, #ffae00)'
                      : 'var(--geist-green-700, #28a948)',
                }}
              >
                Words Count: {words}
                {words < minWords ? `（至少 ${minWords} 词）` : ''}
              </span>
              <Button
                size="sm"
                variant="ghost"
                label="清空"
                onClick={() => {
                  if (window.confirm('确认清空当前任务内容？')) setContent('');
                }}
              />
            </div>
          </div>
        }
      />

      <ExamFooterNav
        items={parts.map((p) => ({
          key: p,
          label: `Task ${p}`,
          active: p === task,
          done: (p === 1 ? task1 : task2).trim().length > 0,
          onClick: () => changeTask(p),
        }))}
        onPrev={() => changeTask(parts[Math.max(0, taskIndex - 1)] ?? task)}
        onNext={() => changeTask(parts[Math.min(parts.length - 1, taskIndex + 1)] ?? task)}
        canPrev={taskIndex > 0}
        canNext={taskIndex >= 0 && taskIndex < parts.length - 1}
      />

      <Dialog isOpen={showSubmit} onOpenChange={setShowSubmit}>
        <DialogHeader
          title="提交写作"
          subtitle="提交后将触发 AI 评分（约 60 秒）。确认提交？"
          onOpenChange={setShowSubmit}
        />
        <div style={{ padding: 'var(--spacing-4)' }}>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button variant="ghost" label="继续写作" onClick={() => setShowSubmit(false)} />
            <Button
              variant="primary"
              label={submit.isPending ? '提交中...' : '确认提交'}
              onClick={handleSubmit}
              isLoading={submit.isPending}
            />
          </div>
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
