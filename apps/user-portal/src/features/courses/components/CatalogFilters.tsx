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
    <button type="button" onClick={onClick} className={`courses-chip${active ? ' is-on' : ''}`}>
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
    <div className="courses-filters">
      <div className="courses-filter-row">
        <span className="courses-filter-label">科目</span>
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
      <div className="courses-filter-row">
        <span className="courses-filter-label">形态</span>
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
        <div className="courses-filter-row">
          <span className="courses-filter-label">合集</span>
          <select
            aria-label="按合集筛选"
            className="courses-select"
            value={collectionId === '' ? '' : String(collectionId)}
            onChange={(e) => onCollectionId(e.target.value ? Number(e.target.value) : '')}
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
