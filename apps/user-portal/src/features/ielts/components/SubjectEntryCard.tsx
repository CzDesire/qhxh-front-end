import { Button, Heading, Stack, Text } from '@qhxh/ui';
import type { SubjectMeta } from '@qhxh/types';
import { IELTS_SUBJECT_LABELS } from '@qhxh/types';
import { PracticeStatusBadge } from './PracticeStatusBadge';
import { formatScore } from '../utils/score';

const ACCENT: Record<SubjectMeta['subject'], string> = {
  listening: 'var(--geist-blue-700, #006bff)',
  reading: 'var(--geist-teal-700, #00ac96)',
  writing: 'var(--geist-purple-700, #a000f8)',
  speaking: 'var(--geist-amber-700, #ffae00)',
};

interface SubjectEntryCardProps {
  meta: SubjectMeta;
  onAction: (meta: SubjectMeta) => void;
}

export function SubjectEntryCard({ meta, onAction }: SubjectEntryCardProps) {
  const label =
    meta.status === 'completed' ? '重做' : meta.status === 'in_progress' ? '继续练习' : '开始练习';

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
        <span className="eyebrow" style={{ color: ACCENT[meta.subject] }}>
          分科练习
        </span>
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
            color: 'var(--geist-blue-700, #006bff)',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {formatScore(meta.score)}
        </div>
      )}
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- isolate button from card click */}
      <div style={{ marginTop: 'auto', width: '100%' }} onClick={(e) => e.stopPropagation()}>
        <Button
          label={label}
          variant={
            meta.status === 'completed'
              ? 'ghost'
              : meta.status === 'in_progress'
                ? 'secondary'
                : 'primary'
          }
          onClick={() => onAction(meta)}
          style={{ width: '100%' }}
        />
      </div>
    </div>
  );
}
