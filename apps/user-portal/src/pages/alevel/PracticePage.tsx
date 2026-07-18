import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Dialog, DialogHeader, QuestionCard, Stack, Text, Thinking } from '@qhxh/ui';
import { Flag } from 'lucide-react';
import { PracticeTopBar } from '../../features/ielts/components/PracticeTopBar';
import { ImageUploader } from '../../features/alevel/components/ImageUploader';
import { useAlevelPractice } from '../../features/alevel/hooks/useAlevelPractice';
import { useAIGrading } from '../../features/alevel/hooks/useAIGrading';
import { useAlevelStore } from '../../features/alevel/stores/alevelStore';
import { subjectLabel } from '../../features/alevel/utils/labels';
import '../../features/alevel/alevel.css';

export default function PracticePage() {
  const { paperId } = useParams<{ paperId: string }>();
  const id = Number(paperId);
  const navigate = useNavigate();
  const grade = useAIGrading();
  const { setCurrentPaperId } = useAlevelStore();
  const {
    paper,
    isLoading,
    answers,
    setAnswer,
    flagged,
    toggleFlag,
    currentIndex,
    setCurrentIndex,
    currentQuestion,
    progress,
    clearDraft,
  } = useAlevelPractice(id);

  const [showSubmit, setShowSubmit] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paper) setCurrentPaperId(paper.id);
  }, [paper, setCurrentPaperId]);

  useEffect(() => {
    if (!paper || paused) return;
    const timer = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [paper, paused]);

  useEffect(() => {
    if (!paper) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [paper]);

  const remainingSeconds = useMemo(() => {
    if (!paper) return 0;
    return Math.max(0, paper.durationSeconds - elapsed);
  }, [paper, elapsed]);

  if (isLoading || !paper) {
    return <Thinking variant="page" label="加载套题…" />;
  }

  const buildPrompt = () => {
    const lines = [
      `You are grading the following A-Level ${subjectLabel(paper.subject)} paper: ${paper.title}.`,
      'For each question, provide a score and brief comment. Return strictly JSON.',
      '',
      'Questions:',
      ...paper.questions.map((q, idx) => {
        const answer = answers[q.id];
        return `Q${idx + 1} (id=${q.id}, max=${q.score}): ${q.content.text || ''}\nStudent answer: ${
          answer == null || answer === '' ? '(empty)' : JSON.stringify(answer)
        }`;
      }),
    ];
    return lines.join('\n');
  };

  const attachments = Object.values(answers).filter(
    (v): v is string => typeof v === 'string' && (v.startsWith('http') || v.startsWith('/')),
  );

  const handleSubmit = async () => {
    await grade.mutateAsync({
      paperId: paper.id,
      messages: [{ role: 'user', content: buildPrompt() }],
      task: 'grading',
      attachments: attachments.map((url) => ({ type: 'image', url })),
    });
    clearDraft();
  };

  const goPrev = () => setCurrentIndex(Math.max(0, currentIndex - 1));
  const goNext = () => setCurrentIndex(Math.min(paper.questions.length - 1, currentIndex + 1));

  return (
    <div className="alevel-page" style={{ paddingBottom: 32 }}>
      <PracticeTopBar
        title={paper.title}
        remainingSeconds={remainingSeconds}
        paused={paused}
        mockExamLabel={`${subjectLabel(paper.subject)} · ${progress.answered}/${progress.total} 已答`}
        onBack={() => navigate('/alevel/practice')}
        onExit={() => navigate('/alevel/practice')}
        rightExtra={
          <Button
            variant="ghost"
            size="sm"
            label={paused ? '继续' : '暂停'}
            onClick={() => setPaused((p) => !p)}
          />
        }
      />

      <div className="alevel-page-inner" style={{ marginTop: 16 }}>
        <div className="alevel-practice-layout">
          <aside className="alevel-q-nav">
            <div className="alevel-q-nav-title">题目导航</div>
            <div className="alevel-q-grid">
              {paper.questions.map((q, idx) => {
                const answered = answers[q.id] != null && answers[q.id] !== '';
                const isCurrent = idx === currentIndex;
                const isFlagged = flagged.has(q.id);
                return (
                  <button
                    key={q.id}
                    type="button"
                    className={`alevel-q-btn${answered ? ' answered' : ''}${
                      isCurrent ? ' current' : ''
                    }${isFlagged ? ' flagged' : ''}`}
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`第 ${idx + 1} 题`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <Text type="supporting" style={{ display: 'block', marginTop: 12, fontSize: 12 }}>
              标记 {progress.flagged} · 已答 {progress.answered}
            </Text>
            <Button
              label="交卷"
              style={{ width: '100%', marginTop: 12 }}
              onClick={() => setShowSubmit(true)}
            />
          </aside>

          <Stack gap={4}>
            <Stack direction="horizontal" hAlign="between" vAlign="center">
              <Text type="label" color="secondary">
                第 {currentIndex + 1} / {paper.questions.length} 题 · {currentQuestion?.score ?? 0}{' '}
                分
              </Text>
              <Button
                variant="ghost"
                size="sm"
                label={flagged.has(currentQuestion?.id ?? -1) ? '取消标记' : '标记本题'}
                icon={<Flag size={14} />}
                onClick={() => currentQuestion && toggleFlag(currentQuestion.id)}
              />
            </Stack>

            {currentQuestion && (
              <>
                <QuestionCard
                  question={currentQuestion}
                  answer={answers[currentQuestion.id]}
                  onChange={(value) => setAnswer(currentQuestion.id, value)}
                />
                {(paper.allowsImageAnswer || currentQuestion.type === 'essay') && (
                  <div>
                    <Text type="label" color="secondary" style={{ display: 'block', marginBottom: 8 }}>
                      手写答案拍照（可选）
                    </Text>
                    <ImageUploader
                      value={
                        typeof answers[currentQuestion.id] === 'string' &&
                        String(answers[currentQuestion.id]).startsWith('/')
                          ? (answers[currentQuestion.id] as string)
                          : typeof answers[currentQuestion.id] === 'string' &&
                              String(answers[currentQuestion.id]).startsWith('http')
                            ? (answers[currentQuestion.id] as string)
                            : undefined
                      }
                      onChange={(url) => {
                        if (url) setAnswer(currentQuestion.id, url);
                      }}
                    />
                  </div>
                )}
              </>
            )}

            <Stack direction="horizontal" hAlign="between">
              <Button
                variant="secondary"
                label="上一题"
                isDisabled={currentIndex <= 0}
                onClick={goPrev}
              />
              {currentIndex < paper.questions.length - 1 ? (
                <Button label="下一题" onClick={goNext} />
              ) : (
                <Button label="交卷批改" onClick={() => setShowSubmit(true)} />
              )}
            </Stack>
          </Stack>
        </div>
      </div>

      <Dialog isOpen={showSubmit} onOpenChange={setShowSubmit}>
        <DialogHeader
          title="提交 AI 批改？"
          subtitle={`已答 ${progress.answered} / ${progress.total} 题，标记 ${progress.flagged} 题。AI 将在 60 秒内返回评分；超时将进入人工复核。`}
          onOpenChange={setShowSubmit}
        />
        <div style={{ padding: 'var(--spacing-4)' }}>
          <Stack direction="horizontal" gap={2} hAlign="end">
            <Button variant="secondary" label="继续答题" onClick={() => setShowSubmit(false)} />
            <Button
              label={grade.isPending ? '批改中…' : '确认提交'}
              onClick={() => void handleSubmit()}
              isDisabled={grade.isPending}
            />
          </Stack>
        </div>
      </Dialog>
    </div>
  );
}
