import { useParams } from 'react-router-dom';
import { Heading, Stack, Text } from '@qhxh/ui';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';

/**
 * FE-1 只登记场次路由。倒计时、播放器、题目、心跳不在本页。
 */
export default function ExamRoomPage() {
  const { attemptId = '' } = useParams();

  return (
    <IeltsPageShell>
      <Stack gap={2}>
        <Heading level={1} className="shell-display">
          笔试考场
        </Heading>
        <Text type="body">场次 {attemptId}</Text>
        <Text type="supporting">作答界面不在本页。</Text>
      </Stack>
    </IeltsPageShell>
  );
}
