/* eslint-disable react-refresh/only-export-components */
// 报告块之间共享纯格式化函数；WP6 文件所有权不允许新增独立 helper 模块。
import { Card, Grid, Heading, Stack, Text } from '@qhxh/ui';
import { EvidenceList, type SpeakingEvidence } from './EvidenceList';
import { formatBand } from './BandHero';

export type SpeakingCriterionKey =
  'fluencyCoherence' | 'lexicalResource' | 'grammaticalRange' | 'pronunciation';

export interface SpeakingCriterionMeta {
  key: SpeakingCriterionKey;
  label: string;
  short: string;
  /** §10.5 suggestions[].category */
  category: string;
  /** 从 comment 里挑这一项理由时用的关键词。 */
  keywords: string[];
}

/** 四项固定顺序，和后端/评分提示词一致（§8.7）。 */
export const SPEAKING_CRITERIA: SpeakingCriterionMeta[] = [
  {
    key: 'fluencyCoherence',
    label: '流利与连贯',
    short: 'FC',
    category: 'fluency',
    keywords: ['流利', '连贯', '停顿', '填充', '卡顿'],
  },
  {
    key: 'lexicalResource',
    label: '词汇资源',
    short: 'LR',
    category: 'lexical',
    keywords: ['词汇', '用词', '表达', '搭配'],
  },
  {
    key: 'grammaticalRange',
    label: '语法',
    short: 'GRA',
    category: 'grammar',
    keywords: ['语法', '句式', '时态', '从句', '结构'],
  },
  {
    key: 'pronunciation',
    label: '发音',
    short: 'PR',
    category: 'pronunciation',
    keywords: ['发音', '语音', '语调', '重音', '口音'],
  },
];

export function criterionLabel(key: SpeakingCriterionKey): string {
  return SPEAKING_CRITERIA.find((item) => item.key === key)?.label ?? key;
}

export function criterionForCategory(category: string | null): SpeakingCriterionKey | null {
  if (!category) return null;
  const key = category.trim().toLowerCase();
  const meta = SPEAKING_CRITERIA.find((item) => item.category === key);
  return meta ? meta.key : null;
}

function commentSentences(comment: string | null): string[] {
  if (!comment) return [];
  return comment
    .split(/[。！？!?\n]+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0);
}

/**
 * 一句理由：优先从考官总评里挑提到这一项的句子，其次用同 category 的修改建议。
 * 都没有就直说没有，不为凑文案编评分理由。
 */
function reasonFor(
  meta: SpeakingCriterionMeta,
  comment: string | null,
  suggestions: SpeakingEvidence[],
): string {
  const sentence = commentSentences(comment).find((item) =>
    meta.keywords.some((keyword) => item.includes(keyword)),
  );
  if (sentence) return sentence;
  const own = suggestions.find((item) => criterionForCategory(item.category) === meta.key);
  if (own?.text) return own.text;
  return '本项暂无单项评语，可结合下面证据回听。';
}

export function evidenceForCriterion(
  meta: SpeakingCriterionMeta,
  suggestions: SpeakingEvidence[],
): SpeakingEvidence[] {
  return suggestions.filter((item) => criterionForCategory(item.category) === meta.key).slice(0, 2);
}

export interface CriteriaGridProps {
  criteria: Partial<Record<SpeakingCriterionKey, number | null>> | null;
  comment: string | null;
  suggestions: SpeakingEvidence[];
  onSeek: (turnSeq: number | null, startMs: number | null) => void;
}

/**
 * 报告第 2 块：FC / LR / GRA / PR 四项，每项 band + 一句理由 + 1–2 条可点播证据。
 * 服务端没给的分项不补 0、不在前端平均。
 */
export function CriteriaGrid({ criteria, comment, suggestions, onSeek }: CriteriaGridProps) {
  const rows = SPEAKING_CRITERIA.map((meta) => ({
    meta,
    value: criteria?.[meta.key] ?? null,
  })).filter((row) => typeof row.value === 'number' && Number.isFinite(row.value) && row.value > 0);

  if (rows.length === 0) {
    return (
      <Card padding={4}>
        <Stack gap={1}>
          <Heading level={3}>四项小分</Heading>
          <Text type="supporting">本场没有四项小分。</Text>
        </Stack>
      </Card>
    );
  }

  return (
    <Stack gap={3}>
      <Heading level={3}>四项小分</Heading>
      <Grid columns={{ minWidth: 220, max: 2 }} gap={3}>
        {rows.map(({ meta, value }) => {
          const band = formatBand(value);
          const evidence = evidenceForCriterion(meta, suggestions);
          return (
            <Card key={meta.key} padding={4}>
              <Stack gap={2}>
                <Stack direction="horizontal" hAlign="between" vAlign="center" gap={2}>
                  <Stack gap={0}>
                    <Text type="label">{meta.label}</Text>
                    <Text type="supporting">{meta.short}</Text>
                  </Stack>
                  <Heading level={3}>{band ?? '—'}</Heading>
                </Stack>
                <Text type="body">{reasonFor(meta, comment, suggestions)}</Text>
                <EvidenceList
                  items={evidence}
                  onSeek={onSeek}
                  emptyText="本项暂无原句证据"
                  max={2}
                />
              </Stack>
            </Card>
          );
        })}
      </Grid>
    </Stack>
  );
}
