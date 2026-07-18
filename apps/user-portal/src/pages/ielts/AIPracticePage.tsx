import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Button,
  Card,
  EmptyState,
  Grid,
  Heading,
  Stack,
  Text,
  TextArea,
  Thinking,
} from '@qhxh/ui';
import { IELTS_SUBJECT_LABELS, type AIChatMessage } from '@qhxh/types';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import {
  useAIChat,
  useAISessionDetail,
  useAITopics,
} from '../../features/ielts/hooks/useAIPractice';
import { useMembership } from '../../features/ielts/hooks/useMembership';

export default function AIPracticePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { canPractice } = useMembership();
  const [unlockOpen, setUnlockOpen] = useState(false);
  const topicId = searchParams.get('topic') || '';
  const sessionId = searchParams.get('sessionId') || '';

  const { data: topics, isLoading: topicsLoading } = useAITopics();
  const { data: session, isLoading: sessionLoading } = useAISessionDetail(sessionId || undefined);
  const chat = useAIChat();

  const [input, setInput] = useState('');
  const [localMessages, setLocalMessages] = useState<AIChatMessage[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (session?.messages) setLocalMessages(session.messages);
  }, [session]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [localMessages]);

  if (!canPractice) {
    return (
      <IeltsPageShell>
        <EmptyState
          title="该功能需要付费解锁"
          description="开通会员后可使用 AI 智能练习"
          actions={<Button label="了解会员" onClick={() => setUnlockOpen(true)} />}
        />
        <UnlockDialog open={unlockOpen} onOpenChange={setUnlockOpen} />
      </IeltsPageShell>
    );
  }

  const activeTopic = topics?.find((t) => t.id === topicId) ?? topics?.[0];

  const handleSend = async () => {
    if (!input.trim() || !activeTopic) return;
    const userMessage: AIChatMessage = {
      id: `local-${Date.now()}`,
      role: 'user',
      content: input.trim(),
      createdAt: new Date().toISOString(),
    };
    setLocalMessages((prev) => [...prev, userMessage]);
    setInput('');
    const res = await chat.mutateAsync({
      sessionId: sessionId || undefined,
      topicId: activeTopic.id,
      message: userMessage.content,
    });
    if (res?.sessionId && res.sessionId !== sessionId) {
      const next = new URLSearchParams(searchParams);
      next.set('sessionId', res.sessionId);
      next.set('topic', activeTopic.id);
      setSearchParams(next, { replace: true });
    }
    if (res?.message) {
      setLocalMessages((prev) => [...prev, res.message]);
    }
  };

  return (
    <IeltsPageShell maxWidth={960}>
      <Stack direction="horizontal" hAlign="between" vAlign="center">
        <Stack gap={1}>
          <Heading level={1}>AI 智能练习</Heading>
          <Text type="supporting">对话式专项突破，即时反馈</Text>
        </Stack>
        <Button
          variant="secondary"
          label="历史记录"
          onClick={() => navigate('/ielts/ai-practice/history')}
        />
      </Stack>

      {topicsLoading ? (
        <Thinking />
      ) : (
        <Grid columns={{ minWidth: 200, max: 4 }} gap={3}>
          {topics?.map((topic) => (
            <Card
              key={topic.id}
              padding={3}
              style={{
                cursor: 'pointer',
                border:
                  activeTopic?.id === topic.id
                    ? '1px solid var(--color-text-primary)'
                    : '1px solid var(--color-border)',
              }}
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                next.set('topic', topic.id);
                next.delete('sessionId');
                setSearchParams(next);
                setLocalMessages([]);
              }}
            >
              <Stack gap={1}>
                <Text type="label" weight="medium">
                  {topic.title}
                </Text>
                <Text type="supporting">
                  {IELTS_SUBJECT_LABELS[topic.subject]} · 难度 {topic.difficulty}
                </Text>
              </Stack>
            </Card>
          ))}
        </Grid>
      )}

      <Card padding={0} style={{ minHeight: 420, display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            flex: 1,
            overflow: 'auto',
            padding: 'var(--spacing-4)',
            maxHeight: 480,
          }}
        >
          {sessionLoading && sessionId ? (
            <Thinking />
          ) : localMessages.length === 0 ? (
            <Stack gap={2} vAlign="center" style={{ paddingBlock: 48 }}>
              <Text type="supporting">
                选择主题后开始对话。当前：{activeTopic?.title ?? '—'}
              </Text>
              <Text type="supporting">{activeTopic?.description}</Text>
            </Stack>
          ) : (
            <Stack gap={3}>
              {localMessages.map((m) => (
                <div
                  key={m.id}
                  style={{
                    alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: '80%',
                    padding: '10px 14px',
                    borderRadius: 12,
                    background:
                      m.role === 'user'
                        ? 'var(--color-text-primary)'
                        : 'var(--color-gray-100)',
                    color: m.role === 'user' ? '#fff' : 'var(--color-text-primary)',
                  }}
                >
                  <Text type="body" style={{ color: 'inherit' }}>
                    {m.content}
                  </Text>
                </div>
              ))}
              <div ref={bottomRef} />
            </Stack>
          )}
        </div>
        <div
          style={{
            borderTop: '1px solid var(--color-border)',
            padding: 'var(--spacing-3)',
          }}
        >
          <Stack gap={2}>
            <TextArea
              label="消息"
              isLabelHidden
              value={input}
              onChange={setInput}
              rows={3}
              placeholder="输入你的回答或问题..."
            />
            <Stack direction="horizontal" hAlign="end" gap={2}>
              {chat.isPending && <Text type="supporting">Thinking · 深度思考中</Text>}
              <Button
                label="发送"
                onClick={handleSend}
                isDisabled={!input.trim() || chat.isPending}
                isLoading={chat.isPending}
              />
            </Stack>
          </Stack>
        </div>
      </Card>

      <Text type="supporting">
        <Link to="/tools" style={{ color: 'var(--geist-blue-700, #006bff)' }}>
          返回备考工具箱
        </Link>
      </Text>
    </IeltsPageShell>
  );
}
