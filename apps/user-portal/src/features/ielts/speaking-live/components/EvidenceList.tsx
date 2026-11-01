/* eslint-disable react-refresh/only-export-components */
// 报告块之间共享纯格式化函数；WP6 文件所有权不允许新增独立 helper 模块。
import { Text } from '@qhxh/ui';

/**
 * 一条可点播的证据（§8.7 `speakingDetail.suggestions`）。
 * `turnSeq` 指向转写轮次，`startMs` 指向录音位置；两者都有时优先 startMs。
 */
export interface SpeakingEvidence {
  quote: string;
  category: string | null;
  text: string | null;
  turnSeq: number | null;
  startMs: number | null;
}

/** 评分提示词只产出这四个 category（§10.5）。未知值原样显示，不猜。 */
const CATEGORY_LABEL: Record<string, string> = {
  fluency: '流利',
  lexical: '词汇',
  grammar: '语法',
  pronunciation: '发音',
};

export function evidenceCategoryLabel(category: string | null | undefined): string | null {
  if (typeof category !== 'string') return null;
  const key = category.trim().toLowerCase();
  if (!key) return null;
  return CATEGORY_LABEL[key] ?? category.trim();
}

export interface EvidenceListProps {
  items: SpeakingEvidence[];
  onSeek: (turnSeq: number | null, startMs: number | null) => void;
  emptyText?: string;
  /** 默认 2 条（§2.1：每项 1–2 条证据）。 */
  max?: number;
}

/**
 * 证据列表：原句 → 修改建议 → 分类。点击整条跳到录音位置。
 * 没有 quote 的条目没有价值（后端也会丢弃），这里再兜一次。
 */
export function EvidenceList({
  items,
  onSeek,
  emptyText = '暂无证据',
  max = 2,
}: EvidenceListProps) {
  const visible = items
    .filter((item) => typeof item.quote === 'string' && item.quote.trim().length > 0)
    .slice(0, Math.max(0, max));

  if (visible.length === 0) {
    return <Text type="supporting">{emptyText}</Text>;
  }

  return (
    <ul
      style={{
        listStyle: 'none',
        margin: 0,
        padding: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      {visible.map((item, index) => {
        const category = evidenceCategoryLabel(item.category);
        const canSeek = item.startMs != null || item.turnSeq != null;
        return (
          <li
            key={`${item.turnSeq ?? 'turn'}-${index}`}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              paddingLeft: 12,
              borderLeft: '2px solid var(--shell-hairline-strong, #00000014)',
            }}
          >
            <button
              type="button"
              className="shell-link"
              onClick={() => onSeek(item.turnSeq, item.startMs)}
              disabled={!canSeek}
              title={canSeek ? '播放这条证据的录音位置' : '本场录音不可用'}
              style={{
                appearance: 'none',
                border: 0,
                background: 'none',
                padding: 0,
                font: 'inherit',
                textAlign: 'left',
                color: 'inherit',
                cursor: canSeek ? 'pointer' : 'default',
                opacity: canSeek ? 1 : 0.6,
              }}
            >
              「{item.quote}」
            </button>
            {category ? (
              <Text type="supporting">
                {category}
                {item.text ? ` · ${item.text}` : ''}
              </Text>
            ) : item.text ? (
              <Text type="supporting">{item.text}</Text>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
