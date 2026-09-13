import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Thinking } from '@qhxh/ui';
import { AlevelEmpty, AlevelPageShell } from '../../features/alevel/components/AlevelPageShell';
import { PracticeSetCard } from '../../features/alevel/components/PracticeSetCard';
import { useAlevelPapers } from '../../features/alevel/hooks/useAlevelPapers';
import { useAlevelSubjects } from '../../features/alevel/hooks/useAlevelSubjects';
import { seasonLabel, subjectLabel } from '../../features/alevel/utils/labels';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import { useMembership } from '../../features/ielts/hooks/useMembership';
import type { AlevelPaperListItem, AlevelSeason } from '@qhxh/types';
import '../../features/alevel/alevel.css';

const FREE_PREVIEW_LIMIT = 5;

function padIndex(i: number) {
  return String(i + 1).padStart(2, '0');
}

export default function PracticeListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { canPractice } = useMembership();
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [keyword, setKeyword] = useState(searchParams.get('keyword') || '');

  const subject = searchParams.get('subject') || '';
  const year = searchParams.get('year') || '';
  const season = searchParams.get('season') || '';
  const { data: subjects = [] } = useAlevelSubjects();

  const subjectTabs = useMemo(
    () => [
      { key: '', label: '全部科目' },
      ...subjects.map((s) => ({ key: s.id, label: s.name || subjectLabel(s.id) })),
    ],
    [subjects],
  );

  const yearTabs = useMemo(() => {
    const years = new Set<number>();
    for (const s of subjects) {
      if (subject && s.id !== subject) continue;
      (s.years ?? []).forEach((y) => years.add(y));
    }
    return [...years].sort((a, b) => b - a).map(String);
  }, [subjects, subject]);

  const seasonTabs = useMemo(() => {
    const seasons = new Set<string>();
    for (const s of subjects) {
      if (subject && s.id !== subject) continue;
      (s.seasons ?? []).forEach((item) => seasons.add(item));
    }
    return [...seasons];
  }, [subjects, subject]);

  const { data, isLoading, isError } = useAlevelPapers({
    subject: subject || undefined,
    year: year || undefined,
    season: season || undefined,
    keyword: keyword.trim() || undefined,
    page: 1,
    pageSize: 50,
  });

  const rows = useMemo(() => {
    const list = data?.rows ?? [];
    if (canPractice) return list;
    const free = list.filter((p) => p.isFree);
    const rest = list
      .filter((p) => !p.isFree)
      .slice(0, Math.max(0, FREE_PREVIEW_LIMIT - free.length));
    return [...free, ...rest];
  }, [data, canPractice]);

  const patchParams = (patch: Record<string, string>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (!v) next.delete(k);
      else next.set(k, v);
    });
    setSearchParams(next, { replace: true });
  };

  const handleStart = (paper: AlevelPaperListItem) => {
    if (!paper.isFree && !canPractice) {
      setUnlockOpen(true);
      return;
    }
    navigate(`/alevel/practice/${paper.id}/task`);
  };

  const heading = subject ? `${subjectLabel(subject)}真题` : 'A-Level 真题库';
  const supporting = subject
    ? `按年份打开 ${subjectLabel(subject)} 套卷，下载后回传对照评分细则。`
    : '从一套真题开始：下载试卷、线下作答、回传后对照评分细则。';

  const statusBits: string[] = [];
  if (data?.total) statusBits.push(`题库 ${data.total} 套`);

  return (
    <AlevelPageShell>
      <div className="alevel-page-head">
        <div>
          <div className="shell-kicker">
            <i /> 真题库
          </div>
          <h1 className="shell-display">{heading}</h1>
          <p className="alevel-lede">{supporting}</p>
        </div>
        {statusBits.length > 0 ? (
          <p className="alevel-status-line">{statusBits.join(' · ')}</p>
        ) : null}
      </div>

      <div className="alevel-library-tabs" role="tablist" aria-label="科目">
        {subjectTabs.map((t) => (
          <button
            key={t.key || 'all'}
            type="button"
            role="tab"
            aria-selected={subject === t.key}
            className={`alevel-library-tab${subject === t.key ? ' active' : ''}`}
            onClick={() => patchParams({ subject: t.key, year: '', season: '' })}
          >
            {t.label}
          </button>
        ))}
      </div>

      {!subject && subjects.length > 0 ? (
        <div className="alevel-skill-index" aria-label="科目目录">
          {subjects.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className="alevel-skill-cell"
              onClick={() => patchParams({ subject: s.id, year: '', season: '' })}
            >
              <span className="skill-no">{padIndex(i)}</span>
              <span className="title">{s.name || subjectLabel(s.id)}</span>
              <span className="skill-meta">{s.setCount ? `${s.setCount} 套` : '进入题库'}</span>
            </button>
          ))}
        </div>
      ) : null}

      <div className="alevel-toolbar">
        {yearTabs.length > 0 ? (
          <div className="alevel-chip-row" role="tablist" aria-label="年份">
            <button
              type="button"
              className={`alevel-chip${year === '' ? ' active' : ''}`}
              onClick={() => patchParams({ year: '' })}
            >
              全部年份
            </button>
            {yearTabs.map((y) => (
              <button
                key={y}
                type="button"
                className={`alevel-chip${year === y ? ' active' : ''}`}
                onClick={() => patchParams({ year: y })}
              >
                {y}
              </button>
            ))}
          </div>
        ) : null}
        {seasonTabs.length > 0 ? (
          <div className="alevel-chip-row" role="tablist" aria-label="考季">
            <button
              type="button"
              className={`alevel-chip${season === '' ? ' active' : ''}`}
              onClick={() => patchParams({ season: '' })}
            >
              全部考季
            </button>
            {seasonTabs.map((s) => (
              <button
                key={s}
                type="button"
                className={`alevel-chip${season === s ? ' active' : ''}`}
                onClick={() => patchParams({ season: s })}
              >
                {seasonLabel(s as AlevelSeason)}
              </button>
            ))}
          </div>
        ) : null}
        <div className="alevel-search">
          <input
            type="search"
            placeholder="搜索套题"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') patchParams({ keyword: keyword.trim() });
            }}
            aria-label="搜索套题"
          />
        </div>
      </div>

      {isLoading ? (
        <Thinking variant="inline" label="加载中…" />
      ) : isError ? (
        <AlevelEmpty
          kicker="题库"
          title="题库暂时打不开"
          description="请稍后重试，或换个筛选条件。"
        />
      ) : rows.length === 0 ? (
        <AlevelEmpty kicker="题库" title="暂无套题" description="换个科目、年份或关键词再试。" />
      ) : (
        <div className="alevel-set-list">
          {rows.map((paper) => {
            const locked = !paper.isFree && !canPractice;
            return (
              <PracticeSetCard
                key={paper.id}
                paper={paper}
                locked={locked}
                onStart={handleStart}
                onUnlock={() => setUnlockOpen(true)}
              />
            );
          })}
        </div>
      )}

      {!canPractice && (data?.total ?? 0) > rows.length ? (
        <div className="alevel-invite">
          <div>
            <div className="shell-kicker">
              <i /> 会员
            </div>
            <div className="title">开通完整练习</div>
            <div className="desc">
              当前仅展示免费与预览套卷。开通后可访问全部 {data?.total} 套真题。
            </div>
          </div>
          <button type="button" className="shell-cta" onClick={() => setUnlockOpen(true)}>
            开通完整练习
          </button>
        </div>
      ) : null}

      <UnlockDialog
        open={unlockOpen}
        onOpenChange={setUnlockOpen}
        title="开通完整练习"
        description="开通会员即可练习全部 A-Level 真题，并获得 AI 批改与知识点报告。"
      />
    </AlevelPageShell>
  );
}
