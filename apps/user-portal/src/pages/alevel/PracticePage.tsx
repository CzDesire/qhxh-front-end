import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Dialog, DialogHeader, QuestionCard, Stack, Text, Thinking } from '@qhxh/ui';
import { Flag } from 'lucide-react';
import type { AlevelQuestionKind, QuestionDto } from '@qhxh/types';
import { PracticeTopBar } from '../../features/ielts/components/PracticeTopBar';
import { ImageUploader } from '../../features/alevel/components/ImageUploader';
import { QuestionJudgeResult } from '../../features/alevel/components/QuestionJudgeResult';
import { useAlevelPractice } from '../../features/alevel/hooks/useAlevelPractice';
import { useAIGrading } from '../../features/alevel/hooks/useAIGrading';
import { usePracticeJudge } from '../../features/alevel/hooks/usePracticeJudge';
import { useAlevelStore } from '../../features/alevel/stores/alevelStore';
import { subjectLabel } from '../../features/alevel/utils/labels';
import '../../features/alevel/alevel.css';

type ExtendedQuestion = QuestionDto & {
  alevelKind?: AlevelQuestionKind;
  kind?: AlevelQuestionKind;
  subtype?: 'short_answer' | 'long_answer' | 'calculation';
  allowsImageAnswer?: boolean;
};

function resolveKind(q?: ExtendedQuestion): AlevelQuestionKind {
  if (!q) return 'essay';
  if (q.alevelKind) return q.alevelKind;
  if (q.kind) return q.kind;
  if (q.type === 'single_choice' || q.type === 'multiple_choice') return 'choice';
  if (q.type === 'fill_blank') return 'fill';
  return 'essay';
}

function isObjective(kind: AlevelQuestionKind) {
  return kind === 'choice' || kind === 'fill';
}

export default function PracticePage() {
  const { paperId } = useParams<{ paperId: string }>();
  const id = Number(paperId);
  const navigate = useNavigate();
  const grade = useAIGrading();
  const { results, states, errorMap, judgeQuestion, explainObjective, isJudging } =
    usePracticeJudge();
  const { setCurrentPaperId } = useAlevelStore();
  const {
    paper,
    isLoading,
    answers,
    setAnswer,
    answerImages,
    setAnswerImages,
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
  const [thinkingSeconds, setThinkingSeconds] = useState(0);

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

  const current = currentQuestion as ExtendedQuestion | undefined;
  const kind = resolveKind(current);
  const qid = current?.id;
  const judgeState = qid != null ? states[qid] : undefined;
  const judgeResult = qid != null ? results[qid] : undefined;
  const isThinking =
    judgeState === 'thinking' || judgeState === 'submitting' || judgeState === 'explaining';

  useEffect(() => {
    if (!isThinking) {
      setThinkingSeconds(0);
      return;
    }
    const t = window.setInterval(() => setThinkingSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [isThinking]);

  const thinkingLabel = useMemo(() => {
    if (thinkingSeconds < 10) return 'AI 研判中…';
    if (thinkingSeconds < 30) return '仍在分析答题步骤…';
    if (thinkingSeconds < 60) return '即将完成，请稍候…';
    return '即将超时，超时将转入人工批阅…';
  }, [thinkingSeconds]);

  const remainingSeconds = useMemo(() => {
    if (!paper) return 0;
    return Math.max(0, paper.durationSeconds - elapsed);
  }, [paper, elapsed]);

  if (isLoading || !paper) {
    return <Thinking variant="page" label="加载套题…" />;
  }

  const handleJudgeCurrent = async (withExplanation = false) => {
    if (!current) return;
    try {
      await judgeQuestion({
        questionId: current.id,
        questionType: current.type,
        alevelKind: kind,
        subtype: current.subtype,
        userAnswer: answers[current.id],
        answerImages: answerImages[current.id],
        paperId: paper.id,
        withExplanation,
      });
    } catch {
      // error already in errorMap
    }
  };

  const handleSubmitPaper = async () => {
    await grade.mutateAsync({
      paperId: paper.id,
      answers,
      answerImages,
      durationSeconds: elapsed,
      flaggedQuestionIds: Array.from(flagged),
    });
    clearDraft();
  };

  const goPrev = () => setCurrentIndex(Math.max(0, currentIndex - 1));
  const goNext = () => setCurrentIndex(Math.min(paper.questions.length - 1, currentIndex + 1));

  const submitLabel = isObjective(kind) ? '提交本题' : '提交本题 · AI 研判';
  const showImageUpload =
    paper.allowsImageAnswer || kind === 'essay' || kind === 'proof' || current?.type === 'essay';

  const judgedCount = Object.keys(results).length;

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
                const hasResult = Boolean(results[q.id]);
                return (
                  <button
                    key={q.id}
                    type="button"
                    className={`alevel-q-btn${answered ? ' answered' : ''}${
                      isCurrent ? ' current' : ''
                    }${isFlagged ? ' flagged' : ''}${hasResult ? ' judged' : ''}`}
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`第 ${idx + 1} 题`}
                    title={hasResult ? '已研判' : answered ? '已答' : '未答'}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <Text type="supporting" style={{ display: 'block', marginTop: 12, fontSize: 12 }}>
              标记 {progress.flagged} · 已答 {progress.answered} · 已研判 {judgedCount}
            </Text>
            <button
              type="button"
              className="shell-cta"
              style={{ width: '100%', marginTop: 12 }}
              onClick={() => setShowSubmit(true)}
            >
              交卷
            </button>
          </aside>

          <Stack gap={4} style={{ position: 'relative' }}>
            {isThinking && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  zIndex: 5,
                  background: 'color-mix(in srgb, var(--shell-bg, #f9f8f6) 82%, transparent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 'var(--shell-radius, 4px)',
                }}
              >
                <Thinking variant="inline" label={thinkingLabel} />
              </div>
            )}

            <Stack direction="horizontal" hAlign="between" vAlign="center">
              <Text type="label" color="secondary">
                第 {currentIndex + 1} / {paper.questions.length} 题 · {current?.score ?? 0} 分
                {kind === 'proof'
                  ? ' · 证明'
                  : kind === 'fill'
                    ? ' · 填空'
                    : kind === 'choice'
                      ? ' · 选择'
                      : ' · 解答'}
              </Text>
              <Button
                variant="ghost"
                size="sm"
                label={flagged.has(current?.id ?? -1) ? '取消标记' : '标记本题'}
                icon={<Flag size={14} />}
                onClick={() => current && toggleFlag(current.id)}
              />
            </Stack>

            {current && (
              <>
                <QuestionCard
                  question={current}
                  answer={answers[current.id]}
                  onChange={(value) => setAnswer(current.id, value)}
                />
                {showImageUpload && (
                  <div>
                    <Text
                      type="label"
                      color="secondary"
                      style={{ display: 'block', marginBottom: 8 }}
                    >
                      手写答案拍照（可选）
                    </Text>
                    <ImageUploader
                      value={answerImages[current.id]?.[0]}
                      onChange={(url) => {
                        if (url) setAnswerImages(current.id, [url]);
                        else setAnswerImages(current.id, []);
                      }}
                    />
                  </div>
                )}
              </>
            )}

            {qid != null && errorMap[qid] && (
              <Text type="body" className="alevel-danger">
                {errorMap[qid]}
              </Text>
            )}

            {judgeResult && (
              <QuestionJudgeResult
                result={judgeResult}
                showExplainButton={
                  isObjective(kind) &&
                  !judgeResult.explanation &&
                  (judgeResult.isCorrect === false || true)
                }
                explaining={judgeState === 'explaining'}
                onExplain={() => {
                  if (!current) return;
                  void explainObjective({
                    questionId: current.id,
                    questionType: current.type,
                    alevelKind: kind,
                    userAnswer: answers[current.id],
                    paperId: paper.id,
                  });
                }}
              />
            )}

            <Stack
              direction="horizontal"
              hAlign="between"
              vAlign="center"
              style={{ flexWrap: 'wrap', gap: 8 }}
            >
              <Button
                variant="secondary"
                label="上一题"
                isDisabled={currentIndex <= 0}
                onClick={goPrev}
              />
              <Stack direction="horizontal" gap={2}>
                <Button
                  variant="secondary"
                  label={isJudging && isThinking ? '提交中…' : submitLabel}
                  onClick={() => void handleJudgeCurrent(false)}
                  isDisabled={isJudging || !current}
                />
                {currentIndex < paper.questions.length - 1 ? (
                  <button type="button" className="shell-cta" onClick={goNext}>
                    下一题
                  </button>
                ) : (
                  <button type="button" className="shell-cta" onClick={() => setShowSubmit(true)}>
                    交卷
                  </button>
                )}
              </Stack>
            </Stack>
          </Stack>
        </div>
      </div>

      <Dialog isOpen={showSubmit} onOpenChange={setShowSubmit}>
        <DialogHeader
          title="确认交卷？"
          subtitle={`已答 ${progress.answered} / ${progress.total} 题，标记 ${progress.flagged} 题，已单题研判 ${judgedCount} 题。交卷后客观题即时计分，主观题将队列化 AI 研判。`}
          onOpenChange={setShowSubmit}
        />
        <div style={{ padding: 'var(--spacing-4)' }}>
          <Stack direction="horizontal" gap={2} hAlign="end">
            <Button variant="secondary" label="继续答题" onClick={() => setShowSubmit(false)} />
            <button
              type="button"
              className="shell-cta"
              onClick={() => void handleSubmitPaper()}
              disabled={grade.isPending}
            >
              {grade.isPending ? '交卷中…' : '确认交卷'}
            </button>
          </Stack>
        </div>
      </Dialog>
    </div>
  );
}
