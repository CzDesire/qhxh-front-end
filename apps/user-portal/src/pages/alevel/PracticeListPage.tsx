import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, EmptyState, Stack, Text, Thinking } from '@qhxh/ui';
import { Heading } from '@astryxdesign/core/Heading';
import { AlevelPageShell } from '../../features/alevel/components/AlevelPageShell';
import { PracticeSetCard } from '../../features/alevel/components/PracticeSetCard';
import { useAlevelPapers } from '../../features/alevel/hooks/useAlevelPapers';
import { useAlevelSubjects } from '../../features/alevel/hooks/useAlevelSubjects';
import { seasonLabel, subjectLabel } from '../../features/alevel/utils/labels';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import { useMembership } from '../../features/ielts/hooks/useMembership';
import type { AlevelPaperListItem, AlevelSeason } from '@qhxh/types';
import '../../features/alevel/alevel.css';

const FREE_PREVIEW_LIMIT = 5;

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

  const { data, isLoading } = useAlevelPapers({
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
    // 普通用户：仅展示免费套 + 最新若干套作为预览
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
    // 真题主路径：试卷任务（下载 + 整卷回传）
    navigate(`/alevel/practice/${paper.id}/task`);
  };

  return (
    <AlevelPageShell>
      <div className="alevel-hero">
        <div>
          <div className="alevel-kicker">Practice Sets</div>
          <Heading level={1}>A-Level 真题库</Heading>
          <p className="alevel-hero-desc">
            下载真题 · 整卷回传 · 解锁评分细则 · 共 {data?.total ?? 0} 套
            {!canPractice ? '（免费用户可体验有限套数）' : ''}
          </p>
        </div>
        <Button variant="ghost" size="sm" label="返回主页" onClick={() => navigate('/alevel')} />
      </div>

      <div className="alevel-toolbar">
        <div className="alevel-chip-row" role="tablist" aria-label="科目">
          {subjectTabs.map((t) => (
            <button
              key={t.key || 'all'}
              type="button"
              role="tab"
              aria-selected={subject === t.key}
              className={`alevel-chip${subject === t.key ? ' active' : ''}`}
              onClick={() => patchParams({ subject: t.key })}
            >
              {t.label}
            </button>
          ))}
        </div>
        {yearTabs.length > 0 ? (
          <div className="alevel-chip-row" role="tablist" aria-label="年份">
            {['', ...yearTabs].map((y) => (
              <button
                key={y || 'all-year'}
                type="button"
                role="tab"
                aria-selected={year === y}
                className={`alevel-chip${year === y ? ' active' : ''}`}
                onClick={() => patchParams({ year: y })}
              >
                {y || '全部年份'}
              </button>
            ))}
          </div>
        ) : null}
        {seasonTabs.length > 0 ? (
          <div className="alevel-chip-row" role="tablist" aria-label="考季">
            {['', ...seasonTabs].map((s) => (
              <button
                key={s || 'all-season'}
                type="button"
                role="tab"
                aria-selected={season === s}
                className={`alevel-chip${season === s ? ' active' : ''}`}
                onClick={() => patchParams({ season: s })}
              >
                {s ? seasonLabel(s as AlevelSeason) : '全部考季'}
              </button>
            ))}
          </div>
        ) : null}
        <div className="alevel-search">
          <input
            type="search"
            placeholder="搜索套题 / 知识点"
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
        <Thinking variant="inline" label="加载真题…" />
      ) : rows.length === 0 ? (
        <EmptyState title="未找到符合条件的套题" description="试试调整筛选条件" />
      ) : (
        <div className="alevel-paper-list">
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

      {!canPractice && (data?.total ?? 0) > rows.length && (
        <div className="alevel-unlock-card">
          <div>
            <div className="title">还有更多真题未展示</div>
            <div className="desc">
              当前仅展示免费与预览套卷。解锁后可访问全部 {data?.total} 套真题与 AI 批改。
            </div>
          </div>
          <Button label="解锁全部真题" onClick={() => setUnlockOpen(true)} />
        </div>
      )}

      <Stack direction="horizontal" hAlign="end">
        <Text type="supporting">提示：按 Enter 应用关键词搜索</Text>
      </Stack>

      <UnlockDialog
        open={unlockOpen}
        onOpenChange={setUnlockOpen}
        title="解锁完整真题库"
        description="开通会员即可练习全部 A-Level 真题，并获得 AI 批改与知识点报告。"
      />
    </AlevelPageShell>
  );
}
