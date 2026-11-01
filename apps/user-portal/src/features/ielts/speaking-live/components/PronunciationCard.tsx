import { Card, Heading, Stack, Text } from '@qhxh/ui';
import { formatBand } from './BandHero';

export interface PronunciationDetail {
  score?: number | null;
  source?: string | null;
  confidence?: number | null;
}

export interface PronunciationCardProps {
  /** §8.7 pronunciation：整体分 + 来源 + 置信度。 */
  pronunciation: PronunciationDetail | null;
  /** 四项里 pronunciation 的分数；pronunciation.score 缺失时用服务端这一项兜底。 */
  criteriaScore: number | null;
}

const SOURCE_LABEL: Record<string, string> = {
  'omni+acoustic': 'Omni 音频模型 + 声学特征',
};

function sourceLabel(source: string | null | undefined): string | null {
  if (typeof source !== 'string') return null;
  const text = source.trim();
  if (!text) return null;
  return SOURCE_LABEL[text.toLowerCase()] ?? text;
}

function confidenceLabel(value: number | null | undefined): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return null;
  const percent = value <= 1 ? value * 100 : value;
  return `${Math.round(percent)}%`;
}

/**
 * 报告第 6 块：发音 v0 —— 只给整体分与置信度，不做音素级断言（§2.1 D3）。
 * 没有 pronunciation 时用四项里的发音分兜底，来源注明。
 */
export function PronunciationCard({ pronunciation, criteriaScore }: PronunciationCardProps) {
  const score = formatBand(pronunciation?.score) ?? formatBand(criteriaScore);
  const source = sourceLabel(pronunciation?.source);
  const confidence = confidenceLabel(pronunciation?.confidence);

  return (
    <Card padding={4}>
      <Stack gap={2}>
        <Heading level={3}>发音</Heading>
        {score ? (
          <Stack direction="horizontal" gap={3} vAlign="end" wrap="wrap">
            <Text type="body" hasTabularNumbers style={{ fontSize: 28, lineHeight: 1 }}>
              {score}
            </Text>
            <Text type="supporting">{source ?? '综合评估'}</Text>
            {confidence ? <Text type="supporting">置信度 {confidence}</Text> : null}
          </Stack>
        ) : (
          <Text type="supporting">本场没有发音评估。</Text>
        )}
        <Text type="supporting">
          发音只做整体评估（重音、语调、语速），不做音素级判断；低置信度时仅供参考。
        </Text>
      </Stack>
    </Card>
  );
}
