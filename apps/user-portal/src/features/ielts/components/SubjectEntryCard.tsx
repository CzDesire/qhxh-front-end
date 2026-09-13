import { Heading, Stack, Text } from '@qhxh/ui';
import type { SubjectMeta } from '@qhxh/types';
import { IELTS_SUBJECT_LABELS } from '@qhxh/types';
import { PracticeStatusBadge } from './PracticeStatusBadge';
import { formatScore } from '../utils/score';

interface SubjectEntryCardProps {
  meta: SubjectMeta;
  onAction: (meta: SubjectMeta) => void;
}

export function SubjectEntryCard({ meta, onAction }: SubjectEntryCardProps) {
  const label =
    meta.status === 'completed' ? '重做' : meta.status === 'in_progress' ? '继续练习' : '开始练习';
  const isPrimary = meta.status !== 'completed';

  return (
    <div
      role="button"
      tabIndex={0}
      className={`ielts-subject-block ${meta.subject}`}
      style={{ width: '100%', height: '100%' }}
      onClick={() => onAction(meta)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onAction(meta);
        }
      }}
    >
      <Stack direction="horizontal" hAlign="between" vAlign="center" style={{ width: '100%' }}>
        <span className="eyebrow">分科练习</span>
        <PracticeStatusBadge status={meta.status} />
      </Stack>
      <Heading level={4} style={{ margin: 0 }}>
        {IELTS_SUBJECT_LABELS[meta.subject]}
      </Heading>
      <Text type="supporting" style={{ fontSize: 13 }}>
        {meta.questionCount} 题 · 约 {meta.durationMinutes} 分钟
      </Text>
      {meta.score != null && (
        <div
          style={{
            fontSize: 22,
            fontWeight: 650,
            letterSpacing: '-0.03em',
            color: 'var(--shell-ink, #141414)',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {formatScore(meta.score)}
        </div>
      )}
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- isolate button from card click */}
      <div style={{ marginTop: 'auto', width: '100%' }} onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className={
            isPrimary ? 'shell-cta shell-cta-sm' : 'shell-cta shell-cta-sm shell-cta-ghost'
          }
          onClick={() => onAction(meta)}
          style={{ width: '100%' }}
        >
          {label}
        </button>
      </div>
    </div>
  );
}
