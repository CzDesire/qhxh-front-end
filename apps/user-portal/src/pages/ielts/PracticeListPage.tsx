import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Grid, Stack, Thinking } from '@qhxh/ui';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import { SetCard } from '../../features/ielts/components/SetCard';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import {
  useIeltsFilters,
  useIeltsSets,
  usePracticeStats,
} from '../../features/ielts/hooks/useIeltsSets';
import { useMembership } from '../../features/ielts/hooks/useMembership';
import type { IeltsSetListItem, IeltsSubject } from '@qhxh/types';
import { IELTS_SUBJECT_LABELS } from '@qhxh/types';
import { setDisplayTitle, skillMetaOf } from '../../features/ielts/utils/score';
import '../../features/ielts/ielts.css';

const SKILLS: IeltsSubject[] = ['listening', 'reading', 'writing', 'speaking'];

const SKILL_INDEX: { subject: IeltsSubject; no: string }[] = [
  { subject: 'listening', no: '01' },
  { subject: 'reading', no: '02' },
  { subject: 'writing', no: '03' },
  { subject: 'speaking', no: '04' },
];

const BANK_TABS: { label: string; value: 'set' | IeltsSubject }[] = [
  { label: '套题', value: 'set' },
  { label: '听力', value: 'listening' },
  { label: '阅读', value: 'reading' },
  { label: '写作', value: 'writing' },
  { label: '口语', value: 'speaking' },
];

const SKILL_COPY: Record<IeltsSubject, { title: string; desc: string }> = {
  listening: { title: '听力练习', desc: '把听到的信息稳稳落到答案上，填空和选择分开练。' },
  reading: { title: '阅读练习', desc: '从长文里拎出判断、选择与匹配，一篇一篇练准。' },
  writing: { title: '写作练习', desc: '小作文和大作文分开写，交卷后能看到分数与评语。' },
  speaking: { title: '口语练习', desc: '按 Part 1–3 开口练，把回答练到能说完整。' },
};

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

function isSkill(value: string): value is IeltsSubject {
  return SKILLS.includes(value as IeltsSubject);
}

function loginPath(returnTo: string) {
  return `/login?return_url=${encodeURIComponent(returnTo)}`;
}

export default function PracticeListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { canPractice, isAuthenticated } = useMembership();
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [keyword, setKeyword] = useState(searchParams.get('keyword') || '');
  const [layout, setLayout] = useState<ListLayout>(readListLayout);

  const year = searchParams.get('year') || '';
  const tab = searchParams.get('subject') || 'set';
  const skill = isSkill(tab) ? tab : undefined;
  const page = Number(searchParams.get('page') || 1);

  const query = useMemo(
    () => ({
      year: year || undefined,
      subject: tab,
      keyword: searchParams.get('keyword') || undefined,
      page,
      pageSize: 20,
    }),
    [year, tab, searchParams, page],
  );

  const { data, isLoading, isError } = useIeltsSets(query);
  const { data: filters } = useIeltsFilters();
  const { data: stats } = usePracticeStats({ enabled: isAuthenticated });

  const rows = useMemo(() => {
    const all = data?.rows ?? [];
    if (!skill) return all;
    return all.filter((set) => (skillMetaOf(set, skill)?.questionCount ?? 0) > 0);
  }, [data, skill]);

  const continueSet = useMemo(
    () =>
      rows.find((s) =>
        skill ? skillMetaOf(s, skill)?.status === 'in_progress' : s.overallStatus === 'in_progress',
      ),
    [rows, skill],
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
      const next = new URLSearchParams(searchParams);
      if (keyword) next.set('keyword', keyword);
      else next.delete('keyword');
      next.delete('month');
      next.set('page', '1');
      setSearchParams(next, { replace: true });
    }, 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyword]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || value === 'set') next.delete(key);
    else next.set(key, value);
    next.delete('month');
    next.set('page', '1');
    setSearchParams(next);
  };

  const destinationOf = (set: IeltsSetListItem) =>
    skill ? `/ielts/practice/${set.setId}/${skill}` : `/ielts/practice/${set.setId}`;

  const guardSet = (set: IeltsSetListItem) => {
    const dest = destinationOf(set);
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
    guardSet(set);
  };

  const handleReport = (set: IeltsSetListItem) => {
    const dest = set.recordId ? `/ielts/practice/report/${set.recordId}` : destinationOf(set);
    if (!isAuthenticated) {
      navigate(loginPath(dest));
      return;
    }
    if (!set.isFree && !canPractice) {
      setUnlockOpen(true);
      return;
    }
    if (set.recordId) navigate(dest);
    else guardSet(set);
  };

  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / 20));
  const heading = skill ? SKILL_COPY[skill].title : '雅思真题练习';
  const supporting = skill
    ? SKILL_COPY[skill].desc
    : '从一套完整模考开始，或按听力、阅读、写作、口语单独开练。';

  const renderSet = (set: IeltsSetListItem) => (
    <SetCard
      key={set.setId}
      set={set}
      variant={layout === 'card' ? 'card' : 'row'}
      focusSkill={skill}
      onStart={handleStart}
      onContinue={handleStart}
      onReport={handleReport}
    />
  );

  const setCount = data?.total ?? stats?.totalSets ?? 0;
  const statusBits: string[] = [];
  if (setCount) statusBits.push(`题库 ${setCount} 套`);

  return (
    <IeltsPageShell>
      <div className="ielts-page-head">
        <div>
          <div className="shell-kicker">
            <i /> 真题库
          </div>
          <h1 className="shell-display">{heading}</h1>
          <p className="ielts-lede">{supporting}</p>
        </div>
        {statusBits.length > 0 ? (
          <p className="ielts-status-line">{statusBits.join(' · ')}</p>
        ) : null}
      </div>

      <div className="ielts-library-tabs" role="tablist" aria-label="题库类型">
        {BANK_TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={(skill ?? 'set') === t.value}
            className={`ielts-library-tab${(skill ?? 'set') === t.value ? ' active' : ''}`}
            onClick={() => updateParam('subject', t.value)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {!skill && (
        <div className="ielts-skill-index" aria-label="单科独立题库">
          {SKILL_INDEX.map(({ subject, no }) => (
            <button
              key={subject}
              type="button"
              className="ielts-skill-cell"
              onClick={() => updateParam('subject', subject)}
            >
              <span className="skill-no">{no}</span>
              <span className="title">{IELTS_SUBJECT_LABELS[subject]}</span>
              <span className="skill-meta">进入题库</span>
            </button>
          ))}
        </div>
      )}

      {continueSet ? (
        <div className="ielts-continue">
          <div>
            <div className="ielts-continue-label">继续上次</div>
            <div style={{ marginTop: 4, fontSize: 14, fontWeight: 600 }}>
              {setDisplayTitle(continueSet)}
            </div>
            <div style={{ marginTop: 2, fontSize: 12, color: 'var(--shell-muted)' }}>
              {continueSet.examType} · {continueSet.region}
            </div>
          </div>
          <button
            type="button"
            className="shell-cta shell-cta-sm"
            onClick={() => handleStart(continueSet)}
          >
            继续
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

          <input
            className="ielts-search"
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder={skill ? '搜索该科练习' : '搜索套题名称或编号'}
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
          <h2>{skill ? `暂无${IELTS_SUBJECT_LABELS[skill]}练习` : '暂无套题'}</h2>
          <p>换个年份或关键词再试。</p>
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
                  {y === '套题'
                    ? skill
                      ? `${IELTS_SUBJECT_LABELS[skill]}题库`
                      : '套题'
                    : `${y} 年`}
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
