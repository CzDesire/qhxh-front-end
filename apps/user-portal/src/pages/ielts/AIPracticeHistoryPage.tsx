import { useNavigate } from 'react-router-dom';
import {
  Button,
  Card,
  EmptyState,
  Heading,
  Stack,
  Text,
  Thinking,
} from '@qhxh/ui';
import { IELTS_SUBJECT_LABELS } from '@qhxh/types';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import { useAISessions } from '../../features/ielts/hooks/useAIPractice';

export default function AIPracticeHistoryPage() {
  const navigate = useNavigate();
  const { data, isLoading } = useAISessions();

  return (
    <IeltsPageShell maxWidth={800}>
      <Stack direction="horizontal" hAlign="between" vAlign="center">
        <Heading level={1}>AI 练习历史</Heading>
        <Button
          variant="secondary"
          label="新建练习"
          onClick={() => navigate('/ielts/ai-practice')}
        />
      </Stack>

      {isLoading ? (
        <Thinking />
      ) : !data?.rows?.length ? (
        <EmptyState
          title="暂无历史"
          description="开始一次 AI 练习后，会话会出现在这里"
          actions={<Button label="去练习" onClick={() => navigate('/ielts/ai-practice')} />}
        />
      ) : (
        <Stack gap={3}>
          {data.rows.map((s) => (
            <Card
              key={s.sessionId}
              padding={4}
              style={{ cursor: 'pointer' }}
              onClick={() =>
                navigate(
                  `/ielts/ai-practice?sessionId=${s.sessionId}&topic=${s.topicId}`,
                )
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
                <Text type="supporting">
                  更新于 {new Date(s.updatedAt).toLocaleString()}
                </Text>
              </Stack>
            </Card>
          ))}
        </Stack>
      )}
    </IeltsPageShell>
  );
}
