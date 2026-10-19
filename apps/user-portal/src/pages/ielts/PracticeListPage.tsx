import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Grid, Stack, Thinking } from '@qhxh/ui';
import type { IeltsSetListItem } from '@qhxh/types';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import { SetCard } from '../../features/ielts/components/SetCard';
import { examDateTitle, examTypeLabel } from '../../features/ielts/exam/display';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import {
  useIeltsFilters,
  useIeltsSets,
  usePracticeStats,
} from '../../features/ielts/hooks/useIeltsSets';
import { useMembership } from '../../features/ielts/hooks/useMembership';
import '../../features/ielts/ielts.css';

const PAGE_SIZE = 20;
const FILTER_FETCH_SIZE = 500;
const VIEW_KEY = 'ielts_practice_list_view';
type ListLayout = 'list' | 'card';

function readListLayout(): ListLayout {
  try {
    const saved = localStorage.getItem(VIEW_KEY);
    if (saved === 'card') return 'card';
  } catch {
    /* ignore */
  }
  return 'list';
}

function groupSets(rows: IeltsSetListItem[]) {
  const map = new Map<string, IeltsSetListItem[]>();
  for (const row of rows) {
    const y = row.date?.slice(0, 4);
    const key = /^\d{4}$/.test(y || '') ? y! : '套题';
    const list = map.get(key) ?? [];
    list.push(row);
    map.set(key, list);
  }
  return Array.from(map.entries()).sort((a, b) => {
    if (a[0] === '套题') return 1;
    if (b[0] === '套题') return -1;
    return Number(b[0]) - Number(a[0]);
  });
}

function loginPath(returnTo: string) {
  return `/login?return_url=${encodeURIComponent(returnTo)}`;
}

function monthParam(raw: string): string {
  if (!raw) return '';
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > 12) return '';
  return String(n);
}

function destinationOf(set: IeltsSetListItem) {
  return `/ielts/practice/${set.setId}`;
}

export default function PracticeListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { canPractice, isAuthenticated } = useMembership();
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [keyword, setKeyword] = useState(searchParams.get('keyword') || '');
  const [layout, setLayout] = useState<ListLayout>(readListLayout);

  const year = searchParams.get('year') || '';
  const month = monthParam(searchParams.get('month') || '');
  const taken = searchParams.get('taken') || '';
  const typeFilter = searchParams.get('type') || '';
  const page = Number(searchParams.get('page') || 1);
  const narrow =
    taken === 'taken' ||
    taken === 'untaken' ||
    typeFilter === 'academic' ||
    typeFilter === 'general_training';

  const query = useMemo(
    () => ({
      year: year || undefined,
      month: month || undefined,
      subject: 'set',
      keyword: searchParams.get('keyword') || undefined,
      page: narrow ? 1 : page,
      pageSize: narrow ? FILTER_FETCH_SIZE : PAGE_SIZE,
    }),
    [year, month, searchParams, page, narrow],
  );

  const { data, isLoading, isError } = useIeltsSets(query);
  const { data: filters } = useIeltsFilters();
  const { data: stats } = usePracticeStats({ enabled: isAuthenticated });

  const filtered = useMemo(() => {
    const all = data?.rows ?? [];
    return all.filter((set) => {
      if (typeFilter === 'academic' || typeFilter === 'general_training') {
        if (set.examType !== typeFilter) return false;
      }
      const status = set.cardStatus ?? 'not_started';
      if (taken === 'untaken' && status !== 'not_started') return false;
      if (taken === 'taken' && status === 'not_started') return false;
      return true;
    });
  }, [data, typeFilter, taken]);

  const rows = useMemo(() => {
    if (!narrow) return filtered;
    const start = Math.max(0, (page - 1) * PAGE_SIZE);
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, narrow, page]);

  const continueSet = useMemo(
    () =>
      (data?.rows ?? []).find(
        (set) => set.cardStatus === 'in_progress' && set.activeAttempt?.attemptId,
      ),
    [data],
  );

  const yearGroups = useMemo(() => groupSets(rows), [rows]);

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_KEY, layout);
    } catch {
      /* ignore */
    }
  }, [layout]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchParams(
        (prev) => {
          const current = prev.get('keyword') || '';
          if (keyword === current) return prev;
          const next = new URLSearchParams(prev);
          if (keyword) next.set('keyword', keyword);
          else next.delete('keyword');
          next.set('page', '1');
          return next;
        },
        { replace: true },
      );
    }, 300);
    return () => window.clearTimeout(timer);
  }, [keyword, setSearchParams]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    next.set('page', '1');
    setSearchParams(next);
  };

  const guardNavigate = (set: IeltsSetListItem, dest: string) => {
    if (set.isFree) {
      if (!isAuthenticated) {
        navigate(loginPath(dest));
        return;
      }
      navigate(dest);
      return;
    }
    if (!canPractice) {
      setUnlockOpen(true);
      return;
    }
    navigate(dest);
  };

  const handleStart = (set: IeltsSetListItem) => {
    guardNavigate(set, destinationOf(set));
  };

  const handleRecords = (set: IeltsSetListItem) => {
    guardNavigate(set, `${destinationOf(set)}#records`);
  };

  const handleSpeaking = (set: IeltsSetListItem) => {
    guardNavigate(set, `/ielts/exam/speaking/setup/${set.setId}`);
  };

  const handleContinue = (set: IeltsSetListItem) => {
    const attemptId = set.activeAttempt?.attemptId;
    if (!attemptId) {
      guardNavigate(set, destinationOf(set));
      return;
    }
    const dest = `/ielts/exam/${attemptId}`;
    if (!isAuthenticated) {
      navigate(loginPath(dest));
      return;
    }
    navigate(dest);
  };

  const totalCount = narrow ? filtered.length : (data?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const months = filters?.months?.length ? filters.months : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const setCount = data?.total ?? stats?.totalSets ?? 0;

  const renderSet = (set: IeltsSetListItem) => (
    <SetCard
      key={set.setId}
      set={set}
      variant={layout === 'card' ? 'card' : 'row'}
      onStart={handleStart}
      onContinue={handleContinue}
      onRecords={handleRecords}
      onSpeaking={handleSpeaking}
    />
  );

  return (
    <IeltsPageShell>
      <div className="ielts-page-head">
        <div>
          <div className="shell-kicker">
            <i /> 真题库
          </div>
          <h1 className="shell-display">雅思真题</h1>
          <p className="ielts-lede">听力、阅读、写作连续一场。口语在套题开放时另行入场。</p>
          {isAuthenticated ? (
            <p className="ielts-lede">
              <Link to="/ielts/records" className="shell-link">
                我的考试记录
              </Link>
              {' · '}
              <Link to="/ielts/portrait" className="shell-link">
                阶段画像
              </Link>
            </p>
          ) : null}
        </div>
        {setCount ? <p className="ielts-status-line">题库 {setCount} 套</p> : null}
      </div>

      {continueSet ? (
        <div className="ielts-continue">
          <div>
            <div className="ielts-continue-label">继续考试</div>
            <div style={{ marginTop: 4, fontSize: 14, fontWeight: 600 }}>
              {examDateTitle(continueSet)}
            </div>
            {examTypeLabel(continueSet.examType) ? (
              <div style={{ marginTop: 2, fontSize: 12, color: 'var(--shell-muted)' }}>
                {examTypeLabel(continueSet.examType)}
              </div>
            ) : null}
          </div>
          <button
            type="button"
            className="shell-cta shell-cta-sm"
            onClick={() => handleContinue(continueSet)}
          >
            继续考试
          </button>
        </div>
      ) : null}

      <div className="ielts-toolbar">
        <div className="ielts-toolbar-row">
          <button
            type="button"
            className={`ielts-chip ${!year ? 'active' : ''}`}
            onClick={() => updateParam('year', '')}
          >
            全部年份
          </button>
          {(filters?.years ?? []).map((y) => (
            <button
              key={y}
              type="button"
              className={`ielts-chip ${year === String(y) ? 'active' : ''}`}
              onClick={() => updateParam('year', String(y))}
            >
              {y}
            </button>
          ))}
        </div>
        <div className="ielts-toolbar-row">
          <button
            type="button"
            className={`ielts-chip ${!month ? 'active' : ''}`}
            onClick={() => updateParam('month', '')}
          >
            全部月份
          </button>
          {months.map((m) => (
            <button
              key={m}
              type="button"
              className={`ielts-chip ${month === String(m) ? 'active' : ''}`}
              onClick={() => updateParam('month', String(m))}
            >
              {m}月
            </button>
          ))}
        </div>
        <div className="ielts-toolbar-row">
          <button
            type="button"
            className={`ielts-chip ${!taken ? 'active' : ''}`}
            onClick={() => updateParam('taken', '')}
          >
            全部
          </button>
          <button
            type="button"
            className={`ielts-chip ${taken === 'taken' ? 'active' : ''}`}
            onClick={() => updateParam('taken', 'taken')}
          >
            考过
          </button>
          <button
            type="button"
            className={`ielts-chip ${taken === 'untaken' ? 'active' : ''}`}
            onClick={() => updateParam('taken', 'untaken')}
          >
            未考
          </button>
          <button
            type="button"
            className={`ielts-chip ${!typeFilter ? 'active' : ''}`}
            onClick={() => updateParam('type', '')}
          >
            全部类型
          </button>
          <button
            type="button"
            className={`ielts-chip ${typeFilter === 'academic' ? 'active' : ''}`}
            onClick={() => updateParam('type', 'academic')}
          >
            学术类
          </button>
          <button
            type="button"
            className={`ielts-chip ${typeFilter === 'general_training' ? 'active' : ''}`}
            onClick={() => updateParam('type', 'general_training')}
          >
            培训类
          </button>
          <input
            className="ielts-search"
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索套题名称或编号"
            aria-label="搜索"
          />
          <div className="ielts-view-toggle">
            <button
              type="button"
              className={layout === 'list' ? 'is-on' : undefined}
              onClick={() => setLayout('list')}
            >
              列表
            </button>
            <button
              type="button"
              className={layout === 'card' ? 'is-on' : undefined}
              onClick={() => setLayout('card')}
            >
              封面
            </button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <Thinking label="加载中…" />
      ) : isError ? (
        <div className="shell-empty">
          <div className="shell-kicker">
            <i /> 题库
          </div>
          <h2>题库暂时打不开</h2>
          <p>请稍后重试，或换个筛选条件。</p>
        </div>
      ) : !rows.length ? (
        <div className="shell-empty">
          <div className="shell-kicker">
            <i /> 题库
          </div>
          <h2>暂无套题</h2>
          <p>换个年份、月份或关键词再试。</p>
        </div>
      ) : layout === 'card' ? (
        <Grid columns={{ minWidth: 280, max: 3 }} gap={4}>
          {rows.map(renderSet)}
        </Grid>
      ) : (
        <Stack gap={6}>
          {yearGroups.map(([y, group]) => (
            <div key={y} className="ielts-year-block">
              <div className="ielts-year-head">
                <h3>
                  {y === '套题' ? '套题' : `${y} 年`}
                  <span className="count">{group.length} 套</span>
                </h3>
              </div>
              <div className="ielts-set-list">{group.map(renderSet)}</div>
            </div>
          ))}
        </Stack>
      )}

      {totalPages > 1 && (
        <div className="ielts-pager">
          <button
            type="button"
            className="shell-cta shell-cta-sm shell-cta-ghost"
            disabled={page <= 1}
            onClick={() => {
              const next = new URLSearchParams(searchParams);
              next.set('page', String(page - 1));
              setSearchParams(next);
            }}
          >
            上一页
          </button>
          <span className="ielts-pager-status">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            className="shell-cta shell-cta-sm shell-cta-ghost"
            disabled={page >= totalPages}
            onClick={() => {
              const next = new URLSearchParams(searchParams);
              next.set('page', String(page + 1));
              setSearchParams(next);
            }}
          >
            下一页
          </button>
        </div>
      )}

      <UnlockDialog open={unlockOpen} onOpenChange={setUnlockOpen} />
    </IeltsPageShell>
  );
}
