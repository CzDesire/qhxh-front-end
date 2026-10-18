import { Stack, Text } from '@qhxh/ui';

/** 只映射契约值。null、A类、Academic 都不显示成类型名。 */
export function examTypeLabel(examType: string | null | undefined): string | null {
  if (examType === 'academic') return '学术类';
  if (examType === 'general_training') return '培训类';
  return null;
}

export function examPublishStatusLabel(status: string | null | undefined): string {
  if (status === 'draft') return '草稿';
  if (status === 'ready') return '可考';
  if (status === 'reviewable') return '可复盘';
  if (status === 'archived') return '下架';
  return status?.trim() || '草稿';
}

export function ExamDurationNote({ detail }: { detail: string }) {
  return (
    <Stack gap={1}>
      <Text type="body">考场不使用此值</Text>
      <Text type="supporting">{detail}</Text>
    </Stack>
  );
}

export function listeningExamDurationText(durationMs: number | null | undefined): string {
  if (typeof durationMs !== 'number' || !Number.isFinite(durationMs) || durationMs <= 0) {
    return '听力考场时长 = 正式音频 + 2 分钟。阅读 60 分钟，写作 60 分钟。';
  }
  const minutes = durationMs / 60_000;
  return `听力考场时长 = 正式音频 + 2 分钟（音频 ${minutes} 分钟，考场 ${minutes + 2} 分钟）。阅读 60 分钟，写作 60 分钟。`;
}
