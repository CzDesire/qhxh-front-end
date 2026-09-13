import { useNavigate } from 'react-router-dom';
import { Card, Heading, Stack, Text, Thinking } from '@qhxh/ui';
import { IELTS_SUBJECT_LABELS } from '@qhxh/types';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import { useAISessions } from '../../features/ielts/hooks/useAIPractice';

export default function AIPracticeHistoryPage() {
  const navigate = useNavigate();
  const { data, isLoading } = useAISessions();

  return (
    <IeltsPageShell maxWidth={800}>
      <Stack direction="horizontal" hAlign="between" vAlign="center">
        <Heading level={1} className="shell-display">
          AI 练习历史
        </Heading>
        <button
          type="button"
          className="shell-cta shell-cta-sm"
          onClick={() => navigate('/ielts/ai-practice')}
        >
          新建练习
        </button>
      </Stack>

      {isLoading ? (
        <Thinking />
      ) : !data?.rows?.length ? (
        <div className="shell-empty">
          <p className="shell-kicker">
            <i />
            历史
          </p>
          <h1 className="shell-display">暂无历史</h1>
          <p>开始一次 AI 练习后，会话会出现在这里。</p>
          <button
            type="button"
            className="shell-cta"
            onClick={() => navigate('/ielts/ai-practice')}
          >
            去练习
          </button>
        </div>
      ) : (
        <Stack gap={3}>
          {data.rows.map((s) => (
            <Card
              key={s.sessionId}
              padding={4}
              style={{ cursor: 'pointer' }}
              onClick={() =>
                navigate(`/ielts/ai-practice?sessionId=${s.sessionId}&topic=${s.topicId}`)
              }
            >
              <Stack gap={1}>
                <Stack direction="horizontal" hAlign="between">
                  <Text type="label" weight="medium">
                    {s.topicTitle}
                  </Text>
                  <Text type="supporting">
                    {IELTS_SUBJECT_LABELS[s.subject]} · {s.messageCount} 条消息
                  </Text>
                </Stack>
                <Text type="supporting">{s.preview}</Text>
                <Text type="supporting">更新于 {new Date(s.updatedAt).toLocaleString()}</Text>
              </Stack>
            </Card>
          ))}
        </Stack>
      )}
    </IeltsPageShell>
  );
}
