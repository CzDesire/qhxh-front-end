import { useState } from 'react';
import { Stack, Text } from '@qhxh/ui';
import { PPTViewer } from '../../features/teacher/components/PPTViewer';

export default function ClassroomPage() {
  const [url] = useState('/sample-ppt.pdf');

  return (
    <Stack gap={4} padding={0}>
      <Text type="display-2" as="h1">
        课堂 PPT 展示
      </Text>
      <div style={{ height: 'calc(100vh - 12rem)' }}>
        <PPTViewer url={url} />
      </div>
    </Stack>
  );
}
