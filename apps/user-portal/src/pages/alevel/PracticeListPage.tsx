import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, EmptyState, Stack, Text, Thinking } from '@qhxh/ui';
import { Heading } from '@astryxdesign/core/Heading';
import { AlevelPageShell } from '../../features/alevel/components/AlevelPageShell';
import { PracticeSetCard } from '../../features/alevel/components/PracticeSetCard';
import { useAlevelPapers } from '../../features/alevel/hooks/useAlevelPapers';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import { useMembership } from '../../features/ielts/hooks/useMembership';
import { ALEVEL_SUBJECT_LABELS, type AlevelPaperListItem, type AlevelSubject } from '@qhxh/types';
import '../../features/alevel/alevel.css';

const SUBJECT_TABS: { key: '' | AlevelSubject; label: string }[] = [
  { key: '', label: '全部科目' },
  ...Object.entries(ALEVEL_SUBJECT_LABELS).map(([key, label]) => ({
    key: key as AlevelSubject,
    label,
  })),
];

const YEAR_TABS = ['', '2024', '2023'] as const;
const SEASON_TABS: { key: string; label: string }[] = [
  { key: '', label: '全部考季' },
  { key: 'summer', label: '夏季' },
  { key: 'winter', label: '冬季' },
];

const FREE_PREVIEW_LIMIT = 5;

export default function PracticeListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { canPractice } = useMembership();
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [keyword, setKeyword] = useState(searchParams.get('keyword') || '');

  const subject = (searchParams.get('subject') || '') as '' | AlevelSubject;
  const year = searchParams.get('year') || '';
  const season = searchParams.get('season') || '';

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
          {SUBJECT_TABS.map((t) => (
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
        <div className="alevel-chip-row" role="tablist" aria-label="年份">
          {YEAR_TABS.map((y) => (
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
        <div className="alevel-chip-row" role="tablist" aria-label="考季">
          {SEASON_TABS.map((s) => (
            <button
              key={s.key || 'all-season'}
              type="button"
              role="tab"
              aria-selected={season === s.key}
              className={`alevel-chip${season === s.key ? ' active' : ''}`}
              onClick={() => patchParams({ season: s.key })}
            >
              {s.label}
            </button>
          ))}
        </div>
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
