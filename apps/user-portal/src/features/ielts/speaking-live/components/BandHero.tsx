/* eslint-disable react-refresh/only-export-components */
// 报告块之间共享纯格式化函数；WP6 文件所有权不允许新增独立 helper 模块。
import { Card, Heading, Stack, Text } from '@qhxh/ui';
import { formatDurationMs } from '../../exam/display';

/** 和旧报告页一致的模拟分声明（§2.1 第 1 块）。 */
export const SPEAKING_SCORE_DISCLAIMER = '这是模拟分，不是雅思官方成绩';
/** §9.10 的 AI 披露语，后端没给时用它兜底。 */
export const SPEAKING_AI_DISCLOSURE = 'AI 考官 · 合成语音';

/**
 * 口语 band 只展示服务端给的值。null、0、非数字都不占位——失败态不能出现 0 分。
 */
export function formatBand(value: number | null | undefined): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return null;
  return value.toFixed(1);
}

/** durationSec → 12分22秒。0 / 缺失返回 null。 */
export function formatSpeakingSeconds(seconds: number | null | undefined): string | null {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return null;
  return formatDurationMs(seconds * 1000);
}

export interface BandHeroProps {
  /** 口语 band。失败态/未出分是 null。 */
  band: number | null;
  durationSec: number | null;
  aiDisclosure: string | null;
  setId: string | null;
  attemptId: string;
  /** 关联笔试后的总分（§8.7 link.overall）。 */
  linkOverall?: number | null;
}

/**
 * 报告第 1 块：band、模拟分声明、AI 标识、时长、试卷/场次。
 * 失败态 band=null，只显示「未出分」，不显示 0。
 */
export function BandHero({
  band,
  durationSec,
  aiDisclosure,
  setId,
  attemptId,
  linkOverall = null,
}: BandHeroProps) {
  const bandLabel = band != null ? formatBand(band) : null;
  const duration = formatSpeakingSeconds(durationSec);
  const overall = formatBand(linkOverall);

  return (
    <Card padding={5}>
      <Stack gap={3}>
        <Text type="label" color="secondary">
          口语 · AI 考官
        </Text>
        <Stack direction="horizontal" gap={4} vAlign="end" wrap="wrap">
          <Heading
            level={1}
            style={{
              fontFamily: 'var(--shell-serif, Georgia, serif)',
              fontSize: 64,
              lineHeight: 1,
              margin: 0,
            }}
          >
            {bandLabel ?? '未出分'}
          </Heading>
          <Stack gap={1} style={{ paddingBottom: 6 }}>
            <Text type="body">{bandLabel ? '雅思口语模拟分（0–9）' : '本场没有生成分数'}</Text>
            <Text type="supporting">{SPEAKING_SCORE_DISCLAIMER}</Text>
          </Stack>
        </Stack>
        <Text type="body">{aiDisclosure || SPEAKING_AI_DISCLOSURE}</Text>
        <Text type="supporting">
          本场用时 {duration ?? '—'} · 试卷 {setId ?? '—'} · 场次 {attemptId}
        </Text>
        {overall ? <Text type="body">已关联笔试，总分 {overall}</Text> : null}
      </Stack>
    </Card>
  );
}
