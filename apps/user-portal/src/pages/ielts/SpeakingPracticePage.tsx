import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Button,
  Card,
  Dialog,
  DialogHeader,
  Stack,
  Text,
  TextArea,
  Thinking,
} from '@qhxh/ui';
import { Mic, Square } from 'lucide-react';
import { PartTabs } from '../../features/ielts/components/PartTabs';
import { PracticeTopBar } from '../../features/ielts/components/PracticeTopBar';
import {
  useSaveDraft,
  useSubmitPractice,
} from '../../features/ielts/hooks/usePracticeActions';
import { useSpeakingPart } from '../../features/ielts/hooks/useSubjectContent';
import { usePracticeStore } from '../../features/ielts/stores/practiceStore';

type AnswerMode = 'text' | 'audio';

export default function SpeakingPracticePage() {
  const { setId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const part = Number(searchParams.get('part') || 1);
  const isMock = searchParams.get('mock') === '1';

  const { data, isLoading } = useSpeakingPart(setId, part);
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
  const question = data?.questions[qIndex];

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
      answers,
      durationSeconds: startAt ? Math.floor((Date.now() - startAt) / 1000) : 0,
    });
    clearSession();
  };

  if (isLoading || !data) return <Thinking variant="page" />;

  return (
    <div style={{ minHeight: 'calc(100vh - 64px)', display: 'flex', flexDirection: 'column' }}>
      <PracticeTopBar
        title={`口语 · 第 ${part} 部分`}
        remainingSeconds={remainingSeconds}
        mockExamLabel={isMock ? '模考中 · 第 4/4 科' : undefined}
        onBack={() => navigate(`/ielts/practice/${setId}`)}
        onExit={() => navigate(`/ielts/practice/${setId}`)}
        onExpire={() => setShowSubmit(true)}
      />

      <div style={{ padding: 'var(--spacing-4)', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <PartTabs labels={['第 1 部分', '第 2 部分', '第 3 部分']} value={part} onChange={changePart} />

        {part === 2 && data.cueCard && (
          <Card padding={4} style={{ background: 'var(--geist-background-200, #fafafa)' }}>
            <Stack gap={2}>
              <Text type="large" weight="medium">
                {data.cueCard.topic}
              </Text>
              <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--color-text-secondary)' }}>
                {data.cueCard.prompts.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              {preparing && (
                <Stack direction="horizontal" hAlign="between" vAlign="center">
                  <Text type="label">准备时间：{prepareLeft}s</Text>
                  <Button size="sm" label="开始回答" onClick={() => setPreparing(false)} />
                </Stack>
              )}
            </Stack>
          </Card>
        )}

        <Card padding={4}>
          <Stack gap={3}>
            <Text type="label" color="secondary">
              问题 {qIndex + 1} / {data.questions.length}
            </Text>
            <Text type="large">{question?.content.text}</Text>

            <Stack direction="horizontal" gap={2}>
              <Button
                size="sm"
                variant={mode === 'text' ? 'primary' : 'secondary'}
                label="文本输入"
                onClick={() => setMode('text')}
              />
              <Button
                size="sm"
                variant={mode === 'audio' ? 'primary' : 'secondary'}
                label="录音输入"
                onClick={() => setMode('audio')}
              />
            </Stack>

            {mode === 'text' ? (
              <TextArea
                label="口语回答"
                isLabelHidden
                value={String(answers[question?.id ?? ''] ?? answers[String(question?.id)] ?? '')}
                onChange={(v) => question && setAnswer(question.id, v)}
                rows={8}
                placeholder="请输入您的回答内容..."
              />
            ) : (
              <Stack gap={3} vAlign="center" style={{ paddingBlock: 24 }}>
                <Button
                  variant="primary"
                  size="lg"
                  isIconOnly
                  label={recording ? '停止录音' : '开始录音'}
                  icon={recording ? <Square size={20} /> : <Mic size={20} />}
                  onClick={recording ? stopRecording : startRecording}
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 9999,
                    backgroundColor: recording
                      ? 'var(--geist-red-800, #c4002b)'
                      : 'var(--geist-red-700, #fc0035)',
                  }}
                />
                <Text type="supporting" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {String(Math.floor(recordSeconds / 60)).padStart(2, '0')}:
                  {String(recordSeconds % 60).padStart(2, '0')} / 建议 1–2 分钟
                </Text>
                {typeof answers[question?.id ?? ''] === 'object' &&
                  answers[question?.id ?? ''] != null && (
                    <audio
                      controls
                      src={(answers[question!.id] as { url: string }).url}
                      style={{ width: '100%' }}
                    />
                  )}
              </Stack>
            )}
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
        <Stack direction="horizontal" gap={2} hAlign="between">
          <Button
            variant="ghost"
            label="保存进度"
            onClick={() =>
              saveDraft.mutate({ setId, subject: 'speaking', part, answers })
            }
          />
          <Stack direction="horizontal" gap={2}>
            <Button
              variant="secondary"
              label="下一题"
              isDisabled={qIndex >= data.questions.length - 1}
              onClick={() => setQIndex((i) => i + 1)}
            />
            <Button variant="primary" label="提交当前部分" onClick={() => setShowSubmit(true)} />
          </Stack>
        </Stack>
      </div>

      <Dialog isOpen={showSubmit} onOpenChange={setShowSubmit}>
        <DialogHeader
          title="提交口语"
          subtitle="提交后将触发 AI 评分。确认提交？"
          onOpenChange={setShowSubmit}
        />
        <div style={{ padding: 'var(--spacing-4)' }}>
          <Stack direction="horizontal" gap={2} hAlign="end">
            <Button variant="ghost" label="继续回答" onClick={() => setShowSubmit(false)} />
            <Button
              variant="primary"
              label={submit.isPending ? '提交中...' : '确认提交'}
              onClick={handleSubmit}
              isLoading={submit.isPending}
            />
          </Stack>
        </div>
      </Dialog>
    </div>
  );
}
