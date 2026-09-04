import { Button } from '@qhxh/ui';
import type { IeltsSetListItem, IeltsSubject } from '@qhxh/types';
import { IELTS_SUBJECT_LABELS } from '@qhxh/types';
import { DifficultyStars } from './DifficultyStars';
import { PracticeStatusBadge } from './PracticeStatusBadge';
import { formatScore, setDisplayTitle, skillMetaOf } from '../utils/score';

interface SetCardProps {
  set: IeltsSetListItem;
  onStart: (set: IeltsSetListItem) => void;
  onContinue: (set: IeltsSetListItem) => void;
  onReport: (set: IeltsSetListItem) => void;
  /** row = 考满分式列表行；card = 封面卡片 */
  variant?: 'row' | 'card';
  /** 单科题库：只展示该技能并走单科开始 */
  focusSkill?: IeltsSubject;
}

const SUBJECT_ORDER: IeltsSubject[] = ['listening', 'reading', 'writing', 'speaking'];

/** 册面色：按月份轮换，模拟真题册封面而非 emoji/渐变条 */
const COVER_PALETTE = [
  'linear-gradient(145deg, #0b3d91 0%, #1d6fd8 55%, #5ba3ff 100%)',
  'linear-gradient(145deg, #0d3b36 0%, #0f766e 55%, #2dd4bf 100%)',
  'linear-gradient(145deg, #3b0764 0%, #7e22ce 55%, #c084fc 100%)',
  'linear-gradient(145deg, #1c1917 0%, #44403c 55%, #a8a29e 100%)',
  'linear-gradient(145deg, #1e3a5f 0%, #0369a1 55%, #7dd3fc 100%)',
  'linear-gradient(145deg, #3f1d0a 0%, #b45309 55%, #fbbf24 100%)',
];

function coverStyle(set: IeltsSetListItem): React.CSSProperties {
  const month = Number((set.date || '').slice(5, 7)) || Number(set.setId) || 1;
  return { background: COVER_PALETTE[(month - 1) % COVER_PALETTE.length] };
}

function monthLabel(set: IeltsSetListItem) {
  const m = Number((set.date || '').slice(5, 7));
  if (m >= 1 && m <= 12) return `${m} 月`;
  return set.setNo || '套题';
}

function yearLabel(set: IeltsSetListItem) {
  const y = (set.date || '').slice(0, 4);
  return /^\d{4}$/.test(y) ? y : set.setNo || '真题';
}

function actionLabel(set: IeltsSetListItem, focusSkill?: IeltsSubject) {
  const status = focusSkill ? skillMetaOf(set, focusSkill)?.status : set.overallStatus;
  if (status === 'completed') return '查看报告';
  if (status === 'in_progress') return '继续练习';
  return focusSkill ? '开始练习' : '开始模考';
}

export function SetCard({
  set,
  onStart,
  onContinue,
  onReport,
  variant = 'row',
  focusSkill,
}: SetCardProps) {
  const skillStatus = focusSkill ? skillMetaOf(set, focusSkill)?.status : set.overallStatus;
  const handleAction = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (skillStatus === 'completed') onReport(set);
    else if (skillStatus === 'in_progress') onContinue(set);
    else onStart(set);
  };
  const heading = setDisplayTitle(set);

  const subjectMap = Object.fromEntries(set.subjects.map((s) => [s.subject, s])) as Record<
    IeltsSubject,
    (typeof set.subjects)[0] | undefined
  >;

  if (variant === 'card') {
    return (
      <div
        className="ielts-set-card"
        role="button"
        tabIndex={0}
        onClick={() => handleAction()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleAction();
          }
        }}
      >
        <div className="cover" style={coverStyle(set)}>
          <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', opacity: 0.9 }}>
            {yearLabel(set)} · {monthLabel(set)}
          </span>
          <span style={{ fontSize: 18, fontWeight: 650, letterSpacing: '-0.02em', marginTop: 2 }}>
            {/^\d{2}$/.test((set.date || '').slice(8, 10))
              ? `${set.date.slice(8, 10)} 日`
              : set.setNo || '套题'}
          </span>
          {set.userScore != null && (
            <span
              style={{
                position: 'absolute',
                top: 10,
                right: 10,
                zIndex: 1,
                minWidth: 40,
                height: 28,
                borderRadius: 6,
                display: 'grid',
                placeItems: 'center',
                background: 'rgba(255,255,255,0.18)',
                border: '1px solid rgba(255,255,255,0.25)',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              {formatScore(set.userScore)}
            </span>
          )}
        </div>
        <div className="body">
          <div className="ielts-set-main">
            <div className="date">{heading}</div>
            <div className="meta">
              <span className={`ielts-tag ${set.isFree ? 'free' : 'vip'}`}>
                {set.isFree ? '免费' : '会员'}
              </span>
              <span>
                {set.examType} · {set.region}
              </span>
            </div>
          </div>
          <div className="ielts-set-scores">
            {(focusSkill ? [focusSkill] : SUBJECT_ORDER).map((key) => {
              const s = subjectMap[key];
              if (!s) return null;
              const cls =
                s.status === 'completed' ? 'done' : s.status === 'in_progress' ? 'doing' : 'muted';
              const val =
                s.score != null
                  ? formatScore(s.score)
                  : s.status === 'in_progress'
                    ? '…'
                    : s.status === 'completed'
                      ? '✓'
                      : '—';
              return (
                <span key={key} className={`pair ${cls}`}>
                  {IELTS_SUBJECT_LABELS[key]} <b>{val}</b>
                  {focusSkill && s.questionCount != null ? ` · ${s.questionCount} 题` : ''}
                </span>
              );
            })}
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: 'auto',
            }}
          >
            <DifficultyStars value={set.difficulty} />
            <PracticeStatusBadge status={skillStatus ?? 'not_started'} />
          </div>
          {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- isolate button from card click */}
          <div onClick={(e) => e.stopPropagation()}>
            <Button
              label={actionLabel(set, focusSkill)}
              size="sm"
              variant={
                skillStatus === 'completed'
                  ? 'ghost'
                  : skillStatus === 'in_progress'
                    ? 'secondary'
                    : 'primary'
              }
              onClick={handleAction}
              style={{ width: '100%' }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="ielts-set-row"
      role="button"
      tabIndex={0}
      onClick={() => handleAction()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleAction();
        }
      }}
    >
      <div className="ielts-set-cover" style={coverStyle(set)} aria-hidden>
        <span className="vol">{yearLabel(set)}</span>
        <span className="mon">{monthLabel(set)}</span>
      </div>

      <div className="ielts-set-main">
        <div className="date">{heading}</div>
        <div className="meta">
          <span className={`ielts-tag ${set.isFree ? 'free' : 'vip'}`}>
            {set.isFree ? '免费' : '会员'}
          </span>
          <span>
            {set.examType} · {set.region}
          </span>
          <DifficultyStars value={set.difficulty} />
        </div>
      </div>

      <div className="ielts-set-scores">
        {(focusSkill ? [focusSkill] : SUBJECT_ORDER).map((key) => {
          const s = subjectMap[key];
          if (!s) return null;
          const cls =
            s.status === 'completed' ? 'done' : s.status === 'in_progress' ? 'doing' : 'muted';
          const val =
            s.score != null
              ? formatScore(s.score)
              : s.status === 'in_progress'
                ? '进行中'
                : s.status === 'completed'
                  ? '已完成'
                  : '—';
          return (
            <span key={key} className={`pair ${cls}`}>
              {IELTS_SUBJECT_LABELS[key]} <b>{val}</b>
              {focusSkill && s.questionCount != null ? ` · ${s.questionCount} 题` : ''}
            </span>
          );
        })}
      </div>

      <div className="ielts-set-status">
        <PracticeStatusBadge status={skillStatus ?? 'not_started'} />
        {set.userScore != null && (
          <span
            style={{
              marginLeft: 8,
              fontSize: 15,
              fontWeight: 650,
              color: 'var(--geist-blue-700, #006bff)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {formatScore(set.userScore)}
          </span>
        )}
      </div>

      <div className="ielts-set-actions">
        <Button
          size="sm"
          label={actionLabel(set, focusSkill)}
          variant={
            skillStatus === 'completed'
              ? 'ghost'
              : skillStatus === 'in_progress'
                ? 'secondary'
                : 'primary'
          }
          onClick={handleAction}
        />
      </div>
    </div>
  );
}
