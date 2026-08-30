import { COURSE_CONTENT_FORM_OPTIONS, COURSE_EXAM_TYPE_OPTIONS } from '@qhxh/types';
import type { CourseContentForm, CourseExamType } from '../types';
import type { CourseCollectionSummary } from '../types';

interface CatalogFiltersProps {
  examType: CourseExamType | '';
  contentForm: CourseContentForm | '';
  collectionId: number | '';
  collections: CourseCollectionSummary[];
  onExamType: (value: CourseExamType | '') => void;
  onContentForm: (value: CourseContentForm | '') => void;
  onCollectionId: (value: number | '') => void;
}

function Chip({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        flex: '0 0 auto',
        height: 36,
        paddingInline: 14,
        borderRadius: 9999,
        border: active ? '1px solid #111' : '1px solid var(--color-border)',
        backgroundColor: active ? '#111' : 'var(--color-background-surface)',
        color: active ? '#fff' : 'var(--color-text-primary)',
        fontSize: 13,
        fontWeight: 500,
        cursor: 'pointer',
      }}
    >
      {children}
    </button>
  );
}

export function CatalogFilters({
  examType,
  contentForm,
  collectionId,
  collections,
  onExamType,
  onContentForm,
  onCollectionId,
}: CatalogFiltersProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        paddingBlock: 8,
      }}
    >
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: 'var(--color-text-secondary)', width: 64 }}>科目</span>
        <Chip active={examType === ''} onClick={() => onExamType('')}>
          全部
        </Chip>
        {COURSE_EXAM_TYPE_OPTIONS.map((opt) => (
          <Chip
            key={opt.value}
            active={examType === opt.value}
            onClick={() => onExamType(opt.value)}
          >
            {opt.label}
          </Chip>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: 'var(--color-text-secondary)', width: 64 }}>形态</span>
        <Chip active={contentForm === ''} onClick={() => onContentForm('')}>
          全部
        </Chip>
        {COURSE_CONTENT_FORM_OPTIONS.map((opt) => (
          <Chip
            key={opt.value}
            active={contentForm === opt.value}
            onClick={() => onContentForm(opt.value)}
          >
            {opt.label}
          </Chip>
        ))}
      </div>
      {collections.length > 0 ? (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: 'var(--color-text-secondary)', width: 64 }}>
            合集
          </span>
          <select
            aria-label="按合集筛选"
            value={collectionId === '' ? '' : String(collectionId)}
            onChange={(e) => onCollectionId(e.target.value ? Number(e.target.value) : '')}
            style={{
              height: 36,
              minWidth: 200,
              paddingInline: 12,
              borderRadius: 10,
              border: '1px solid var(--color-border)',
              background: 'var(--color-background-surface)',
              fontSize: 13,
            }}
          >
            <option value="">全部合集</option>
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
                {typeof c.episodeCount === 'number' ? `（${c.episodeCount} 集）` : ''}
              </option>
            ))}
          </select>
        </div>
      ) : null}
    </div>
  );
}
