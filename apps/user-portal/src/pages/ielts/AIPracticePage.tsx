import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Card, Grid, Heading, Stack, Text, TextArea, Thinking } from '@qhxh/ui';
import { IELTS_SUBJECT_LABELS, type AIChatMessage } from '@qhxh/types';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import {
  useAIChat,
  useAISessionDetail,
  useAITopics,
} from '../../features/ielts/hooks/useAIPractice';
import { useMembership } from '../../features/ielts/hooks/useMembership';
import '../../features/ielts/exam.css';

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
        <div className="shell-empty">
          <p className="shell-kicker">
            <i />
            会员
          </p>
          <h1 className="shell-display">该功能需要开通完整练习</h1>
          <p>开通后可使用 AI 智能练习。</p>
          <button type="button" className="shell-cta" onClick={() => setUnlockOpen(true)}>
            了解会员
          </button>
        </div>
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
          <Heading level={1} className="shell-display">
            AI 智能练习
          </Heading>
          <Text type="supporting">对话式专项突破，即时反馈</Text>
        </Stack>
        <button
          type="button"
          className="shell-cta shell-cta-sm shell-cta-ghost"
          onClick={() => navigate('/ielts/ai-practice/history')}
        >
          历史记录
        </button>
      </Stack>

      {topicsLoading ? (
        <Thinking />
      ) : (
        <Grid columns={{ minWidth: 200, max: 4 }} gap={3}>
          {topics?.map((topic) => (
            <Card
              key={topic.id}
              padding={3}
              className={`exam-topic-card${activeTopic?.id === topic.id ? ' is-active' : ''}`}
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
              <Text type="supporting">选择主题后开始对话。当前：{activeTopic?.title ?? '—'}</Text>
              <Text type="supporting">{activeTopic?.description}</Text>
            </Stack>
          ) : (
            <Stack gap={3}>
              {localMessages.map((m) => (
                <div
                  key={m.id}
                  className={m.role === 'user' ? 'exam-chat-user' : 'exam-chat-assistant'}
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
            borderTop: '1px solid var(--shell-hairline-strong, #00000014)',
            padding: 12,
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
              <button
                type="button"
                className="shell-cta shell-cta-sm"
                onClick={handleSend}
                disabled={!input.trim() || chat.isPending}
              >
                {chat.isPending ? '发送中...' : '发送'}
              </button>
            </Stack>
          </Stack>
        </div>
      </Card>

      <Text type="supporting">
        <Link to="/tools" className="shell-link">
          返回备考工具箱
        </Link>
      </Text>
    </IeltsPageShell>
  );
}
