import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Card, Dialog, DialogHeader, Stack, Text, TextArea, Thinking } from '@qhxh/ui';
import { Mic, Square } from 'lucide-react';
import { ExamSplitPane } from '../../features/ielts/components/ExamSplitPane';
import { ExamFooterNav } from '../../features/ielts/components/ExamFooterNav';
import { PracticeTopBar } from '../../features/ielts/components/PracticeTopBar';
import { useSaveDraft, useSubmitPractice } from '../../features/ielts/hooks/usePracticeActions';
import { useSpeakingPart } from '../../features/ielts/hooks/useSubjectContent';
import { usePracticeStore } from '../../features/ielts/stores/practiceStore';
import { PracticeLoadError } from '../../features/ielts/components/PracticeLoadError';
import { availablePartsOf, flattenPracticeAnswers } from '../../features/ielts/utils/score';

type AnswerMode = 'text' | 'audio';

export default function SpeakingPracticePage() {
  const { setId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const part = Number(searchParams.get('part') || 1);
  const isMock = searchParams.get('mock') === '1';

  const { data, isLoading, isError, refetch } = useSpeakingPart(setId, part);
  const submit = useSubmitPractice();
  const saveDraft = useSaveDraft();
  const { answers, setAnswer, setSession, clearSession, startAt } = usePracticeStore();

  const [mode, setMode] = useState<AnswerMode>('text');
  const [qIndex, setQIndex] = useState(0);
  const [showSubmit, setShowSubmit] = useState(false);
  const [preparing, setPreparing] = useState(part === 2);
  const [prepareLeft, setPrepareLeft] = useState(60);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    setSession({ setId, subject: 'speaking', part, mockExam: isMock });
    setQIndex(0);
    setPreparing(part === 2);
    setPrepareLeft(data?.prepareSeconds ?? 60);
  }, [setId, part, isMock, setSession, data?.prepareSeconds]);

  useEffect(() => {
    if (!preparing || part !== 2) return;
    const id = window.setInterval(() => {
      setPrepareLeft((s) => {
        if (s <= 1) {
          window.clearInterval(id);
          setPreparing(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [preparing, part]);

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  const remainingSeconds = useMemo(() => (data?.durationMinutes ?? 5) * 60, [data]);
  const question = data?.questions?.[qIndex];

  const changePart = (next: number) => {
    if (next > 1 && !Object.keys(answers).length) {
      // Part 2 解锁需完成 Part 1：演示环境放宽，仅提示
    }
    const params = new URLSearchParams(searchParams);
    params.set('part', String(next));
    setSearchParams(params);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        if (question) {
          setAnswer(question.id, { type: 'audio', url });
        }
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
    } catch {
      setMode('text');
      window.alert('无法访问麦克风，已切换为文本输入模式');
    }
  };

  const stopRecording = () => {
    mediaRef.current?.stop();
    setRecording(false);
  };

  const handleSubmit = async () => {
    await submit.mutateAsync({
      setId,
      subject: 'speaking',
      part,
      answers: flattenPracticeAnswers(answers),
      content: Object.values(flattenPracticeAnswers(answers)).join('\n'),
      durationSeconds: startAt ? Math.floor((Date.now() - startAt) / 1000) : 0,
    });
    clearSession();
  };

  const parts = availablePartsOf(data);
  const questions = data?.questions ?? [];
  const answeredCount = questions.filter((q) => {
    const v = answers[q.id] ?? answers[String(q.id)];
    return v !== undefined && v !== '';
  }).length;

  if (isLoading) return <Thinking variant="page" />;
  if (isError || !data) {
    return (
      <PracticeLoadError
        onRetry={() => refetch()}
        onBack={() => navigate('/ielts/practice?subject=speaking')}
      />
    );
  }

  return (
    <div className="exam-page exam-session">
      <PracticeTopBar
        title={`口语 · 第 ${part} 部分`}
        remainingSeconds={remainingSeconds}
        mockExamLabel={isMock ? '模考中 · 第 4/4 科' : undefined}
        onBack={() => navigate(`/ielts/practice/${setId}`)}
        onExit={() => navigate(`/ielts/practice/${setId}`)}
        onExpire={() => setShowSubmit(true)}
        onSubmit={() => setShowSubmit(true)}
        rightExtra={
          <button
            type="button"
            className="shell-cta shell-cta-sm shell-cta-ghost"
            onClick={() => saveDraft.mutate({ setId, subject: 'speaking', part, answers })}
          >
            保存进度
          </button>
        }
      />

      <ExamSplitPane
        mobileLabels={{ left: '题目', right: '作答' }}
        left={
          <Stack gap={3}>
            {part === 2 && data.cueCard && (
              <Card padding={4} style={{ background: 'var(--shell-paper, #f4f2ee)' }}>
                <Stack gap={2}>
                  <Text type="large" weight="medium">
                    {data.cueCard.topic}
                  </Text>
                  <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--shell-muted, #656565)' }}>
                    {data.cueCard.prompts.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                  {preparing && (
                    <Stack direction="horizontal" hAlign="between" vAlign="center">
                      <Text type="label">准备时间：{prepareLeft}s</Text>
                      <button
                        type="button"
                        className="shell-cta shell-cta-sm"
                        onClick={() => setPreparing(false)}
                      >
                        开始回答
                      </button>
                    </Stack>
                  )}
                </Stack>
              </Card>
            )}

            {questions.length === 0 && (
              <Text type="supporting">该部分暂无题目，请切换其他 Part 或返回口语题库。</Text>
            )}

            {question && (
              <Card padding={4}>
                <Stack gap={2}>
                  <Text type="label" color="secondary">
                    问题 {questions.length ? qIndex + 1 : 0} / {questions.length}
                  </Text>
                  <Text type="large">{question.content.text}</Text>
                </Stack>
              </Card>
            )}
          </Stack>
        }
        right={
          <Stack gap={3}>
            <Stack direction="horizontal" gap={2}>
              <button
                type="button"
                className={
                  mode === 'text'
                    ? 'shell-cta shell-cta-sm'
                    : 'shell-cta shell-cta-sm shell-cta-ghost'
                }
                onClick={() => setMode('text')}
              >
                文本输入
              </button>
              <button
                type="button"
                className={
                  mode === 'audio'
                    ? 'shell-cta shell-cta-sm'
                    : 'shell-cta shell-cta-sm shell-cta-ghost'
                }
                onClick={() => setMode('audio')}
              >
                录音输入
              </button>
            </Stack>

            {mode === 'text' ? (
              <TextArea
                label="口语回答"
                isLabelHidden
                value={String(answers[question?.id ?? ''] ?? answers[String(question?.id)] ?? '')}
                onChange={(v) => question && setAnswer(question.id, v)}
                rows={12}
                placeholder="请输入您的回答内容..."
              />
            ) : (
              <Stack gap={3} vAlign="center" style={{ paddingBlock: 24 }}>
                <button
                  type="button"
                  className={`exam-record-btn${recording ? ' is-recording' : ''}`}
                  aria-label={recording ? '停止录音' : '开始录音'}
                  onClick={recording ? stopRecording : startRecording}
                >
                  {recording ? <Square size={20} /> : <Mic size={20} />}
                </button>
                <Text type="supporting" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {String(Math.floor(recordSeconds / 60)).padStart(2, '0')}:
                  {String(recordSeconds % 60).padStart(2, '0')} / 建议 1–2 分钟
                </Text>
                {typeof answers[question?.id ?? ''] === 'object' &&
                  answers[question?.id ?? ''] != null && (
                    // eslint-disable-next-line jsx-a11y/media-has-caption -- 口语录音回放，无字幕轨
                    <audio
                      controls
                      src={(answers[question!.id] as { url: string }).url}
                      style={{ width: '100%' }}
                    />
                  )}
              </Stack>
            )}

            <Stack direction="horizontal" gap={2} hAlign="end">
              <button
                type="button"
                className="shell-cta shell-cta-sm shell-cta-ghost"
                disabled={qIndex <= 0}
                onClick={() => setQIndex((i) => Math.max(0, i - 1))}
              >
                上一题
              </button>
              <button
                type="button"
                className="shell-cta shell-cta-sm"
                disabled={qIndex >= questions.length - 1}
                onClick={() => setQIndex((i) => i + 1)}
              >
                下一题
              </button>
            </Stack>
          </Stack>
        }
      />

      <ExamFooterNav
        items={parts.map((p) => ({
          key: p,
          label: `Part ${p}`,
          active: p === part,
          summary: p === part ? undefined : `Part ${p}`,
          dots:
            p === part
              ? questions.map((q, idx) => ({
                  key: q.id,
                  label: idx + 1,
                  answered:
                    (answers[q.id] ?? answers[String(q.id)]) !== undefined &&
                    (answers[q.id] ?? answers[String(q.id)]) !== '',
                  current: idx === qIndex,
                  onClick: () => setQIndex(idx),
                }))
              : undefined,
          onClick: () => changePart(p),
        }))}
        onPrev={() => setQIndex((i) => Math.max(0, i - 1))}
        onNext={() => setQIndex((i) => Math.min(questions.length - 1, i + 1))}
        canPrev={qIndex > 0}
        canNext={qIndex < questions.length - 1}
      />

      <Dialog isOpen={showSubmit} onOpenChange={setShowSubmit}>
        <DialogHeader
          title="提交口语"
          subtitle={`提交后将触发 AI 评分。本部分已答 ${answeredCount}/${questions.length} 题，确认提交？`}
          onOpenChange={setShowSubmit}
        />
        <div className="exam-dialog-actions">
          <button
            type="button"
            className="shell-cta shell-cta-sm shell-cta-ghost"
            onClick={() => setShowSubmit(false)}
          >
            继续回答
          </button>
          <button
            type="button"
            className="shell-cta shell-cta-sm"
            onClick={handleSubmit}
            disabled={submit.isPending}
          >
            {submit.isPending ? '提交中...' : '确认提交'}
          </button>
        </div>
      </Dialog>
    </div>
  );
}
