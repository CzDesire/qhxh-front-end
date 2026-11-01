import { Card, Grid, Heading, Stack, Text } from '@qhxh/ui';

export interface FluencyStatsProps {
  /** §8.7 metrics。 */
  metrics: Record<string, unknown> | null;
}

interface MetricRow {
  key: string;
  label: string;
  value: string | null;
  hint: string;
}

function numberAt(metrics: Record<string, unknown> | null, key: string): number | null {
  if (!metrics) return null;
  const value = metrics[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function buildRows(metrics: Record<string, unknown> | null): MetricRow[] {
  const wpm = numberAt(metrics, 'wordsPerMinute');
  const maxPauseMs = numberAt(metrics, 'maxPauseMs');
  const fillers = numberAt(metrics, 'fillerCount');
  const ratio = numberAt(metrics, 'pauseRatio');
  return [
    {
      key: 'wordsPerMinute',
      label: '语速',
      value: wpm != null && wpm > 0 ? `${Math.round(wpm)} 词/分钟` : null,
      hint: '按有效人声计算',
    },
    {
      key: 'maxPauseMs',
      label: '最长停顿',
      value: maxPauseMs != null && maxPauseMs > 0 ? `${(maxPauseMs / 1000).toFixed(1)} 秒` : null,
      hint: '超过 2 秒容易丢连贯分',
    },
    {
      key: 'fillerCount',
      label: '填充词',
      value: fillers != null ? `${Math.round(fillers)} 次` : null,
      hint: 'um / uh / you know 等',
    },
    {
      key: 'pauseRatio',
      label: '停顿占比',
      value: ratio != null ? `${Math.round(ratio <= 1 ? ratio * 100 : ratio)}%` : null,
      hint: '停顿时长 / 有效人声',
    },
  ];
}

/**
 * 报告第 5 块：WPM、最长停顿、填充词、停顿占比。
 * 服务端没算的指标显示「—」，不在前端估算。
 */
export function FluencyStats({ metrics }: FluencyStatsProps) {
  const rows = buildRows(metrics);
  const hasAny = rows.some((row) => row.value != null);

  return (
    <Card padding={4}>
      <Stack gap={3}>
        <Stack direction="horizontal" hAlign="between" vAlign="center" gap={2} wrap="wrap">
          <Heading level={3}>流利度</Heading>
          <Text type="supporting">自动统计，供练习参考</Text>
        </Stack>
        {hasAny ? (
          <Grid columns={{ minWidth: 150, max: 4 }} gap={3}>
            {rows.map((row) => (
              <Stack key={row.key} gap={1}>
                <Text type="label" color="secondary">
                  {row.label}
                </Text>
                <Text type="body" hasTabularNumbers>
                  {row.value ?? '—'}
                </Text>
                <Text type="supporting">{row.hint}</Text>
              </Stack>
            ))}
          </Grid>
        ) : (
          <Text type="supporting">本场没有流利度统计。</Text>
        )}
      </Stack>
    </Card>
  );
}
