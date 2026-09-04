import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, EmptyState, Grid, Heading, Stack, Text, Thinking } from '@qhxh/ui';
import { LayoutGrid, List as ListIcon, Table as TableIcon } from 'lucide-react';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import { SetCard } from '../../features/ielts/components/SetCard';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import { PracticeStatusBadge } from '../../features/ielts/components/PracticeStatusBadge';
import { DifficultyStars } from '../../features/ielts/components/DifficultyStars';
import {
  useIeltsFilters,
  useIeltsSets,
  usePracticeStats,
} from '../../features/ielts/hooks/useIeltsSets';
import { useMembership } from '../../features/ielts/hooks/useMembership';
import type { IeltsSetListItem, IeltsSubject } from '@qhxh/types';
import { IELTS_SUBJECT_LABELS } from '@qhxh/types';
import { formatScore, setDisplayTitle, skillMetaOf } from '../../features/ielts/utils/score';
import '../../features/ielts/ielts.css';

const SKILLS: IeltsSubject[] = ['listening', 'reading', 'writing', 'speaking'];

const BANK_TABS: { label: string; value: 'set' | IeltsSubject; hint: string }[] = [
  { label: '套题', value: 'set', hint: '完整模考，四科一套' },
  { label: '听力', value: 'listening', hint: '独立听力题库' },
  { label: '阅读', value: 'reading', hint: '独立阅读题库' },
  { label: '写作', value: 'writing', hint: '独立写作题库' },
  { label: '口语', value: 'speaking', hint: '独立口语题库' },
];

const SKILL_COPY: Record<IeltsSubject, { title: string; desc: string }> = {
  listening: { title: '听力练习', desc: '按套选取听力题，填空与选择题独立作答，不进入完整模考。' },
  reading: {
    title: '阅读练习',
    desc: '按文章练习判断、选择与匹配，与听力/写作/口语题库互不混用。',
  },
  writing: { title: '写作练习', desc: 'Task 1 / Task 2 分开练习，提交后进入报告。' },
  speaking: { title: '口语练习', desc: 'Part 1–3 独立作答，支持文本或录音。' },
};

const VIEW_KEY = 'ielts_practice_list_view';
type ViewMode = 'list' | 'card' | 'table';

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

export default function PracticeListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { canPractice, isAuthenticated } = useMembership();
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [keyword, setKeyword] = useState(searchParams.get('keyword') || '');
  const [view, setView] = useState<ViewMode>(() => {
    const saved = localStorage.getItem(VIEW_KEY);
    if (saved === 'table' || saved === 'card' || saved === 'list') return saved;
    return 'list';
  });

  const year = searchParams.get('year') || '';
  const month = searchParams.get('month') || '';
  const tab = searchParams.get('subject') || 'set';
  const skill = isSkill(tab) ? tab : undefined;
  const page = Number(searchParams.get('page') || 1);

  const query = useMemo(
    () => ({
      year: year || undefined,
      month: month || undefined,
      subject: skill,
      keyword: searchParams.get('keyword') || undefined,
      page,
      pageSize: 20,
    }),
    [year, month, skill, searchParams, page],
  );

  const { data, isLoading } = useIeltsSets(query);
  const { data: filters } = useIeltsFilters();
  const { data: stats } = usePracticeStats({ enabled: isAuthenticated });

  const rows = useMemo(() => {
    const all = data?.rows ?? [];
    if (!skill) return all;
    return all.filter((set) => (skillMetaOf(set, skill)?.questionCount ?? 0) > 0);
  }, [data, skill]);

  const skillCounts = useMemo(() => {
    const counts: Record<IeltsSubject, number> = {
      listening: 0,
      reading: 0,
      writing: 0,
      speaking: 0,
    };
    for (const set of data?.rows ?? []) {
      for (const s of SKILLS) {
        if ((skillMetaOf(set, s)?.questionCount ?? 0) > 0) counts[s] += 1;
      }
    }
    return counts;
  }, [data]);

  const continueSet = useMemo(() => rows.find((s) => s.overallStatus === 'in_progress'), [rows]);

  const freeCount = useMemo(() => rows.filter((s) => s.isFree).length, [rows]);
  const yearGroups = useMemo(() => groupSets(rows), [rows]);

  useEffect(() => {
    localStorage.setItem(VIEW_KEY, view);
  }, [view]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (keyword) next.set('keyword', keyword);
      else next.delete('keyword');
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
    next.set('page', '1');
    setSearchParams(next);
  };

  const guardSet = (set: IeltsSetListItem) => {
    if (!set.isFree && !canPractice) {
      setUnlockOpen(true);
      return;
    }
    navigate(`/ielts/practice/${set.setId}`);
  };

  const guardSkill = (set: IeltsSetListItem, nextSkill: IeltsSubject) => {
    if (!set.isFree && !canPractice) {
      setUnlockOpen(true);
      return;
    }
    if (!canPractice) {
      setUnlockOpen(true);
      return;
    }
    navigate(`/ielts/practice/${set.setId}/${nextSkill}`);
  };

  const handleStart = (set: IeltsSetListItem) => {
    if (skill) guardSkill(set, skill);
    else guardSet(set);
  };

  const handleReport = (set: IeltsSetListItem) => {
    if (!canPractice) {
      setUnlockOpen(true);
      return;
    }
    if (set.recordId) navigate(`/ielts/practice/report/${set.recordId}`);
    else if (skill) guardSkill(set, skill);
    else navigate(`/ielts/practice/${set.setId}`);
  };

  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / 20));
  const heading = skill ? SKILL_COPY[skill].title : '雅思真题练习';
  const supporting = skill
    ? SKILL_COPY[skill].desc
    : '套题模考与听力、阅读、写作、口语独立题库分开；点套题进入四科，点单科直接练习该科。';

  const renderSet = (set: IeltsSetListItem) => (
    <SetCard
      key={set.setId}
      set={set}
      variant={view === 'card' ? 'card' : 'row'}
      focusSkill={skill}
      onStart={handleStart}
      onContinue={handleStart}
      onReport={handleReport}
    />
  );

  return (
    <IeltsPageShell>
      <Stack direction="horizontal" hAlign="between" vAlign="end" wrap="wrap" gap={4}>
        <Stack gap={1}>
          <Text
            type="label"
            size="sm"
            style={{
              color: 'var(--geist-blue-700, #006bff)',
              letterSpacing: '0.08em',
              fontWeight: 600,
            }}
          >
            真题库
          </Text>
          <Heading level={1}>{heading}</Heading>
          <Text type="supporting">{supporting}</Text>
        </Stack>
        <div className="ielts-mini-stats">
          <div className="ielts-mini-stat">
            <div className="l">{skill ? '可练套数' : '总套数'}</div>
            <div className="v">
              {skill ? rows.length : (stats?.totalSets ?? data?.total ?? '—')}
            </div>
          </div>
          <div className="ielts-mini-stat">
            <div className="l">本周练习</div>
            <div className="v">{stats?.weekPracticeCount ?? '—'}</div>
          </div>
          <div className="ielts-mini-stat">
            <div className="l">平均得分</div>
            <div className="v accent">
              {canPractice && stats?.averageScore != null ? formatScore(stats.averageScore) : '—'}
            </div>
          </div>
          <div className="ielts-mini-stat">
            <div className="l">连续天数</div>
            <div className="v">{stats?.streakDays ?? '—'}</div>
          </div>
        </div>
      </Stack>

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
        <div className="ielts-subject-grid" aria-label="单科独立题库">
          {SKILLS.map((s) => (
            <button
              key={s}
              type="button"
              className={`ielts-subject-block ${s}`}
              onClick={() => updateParam('subject', s)}
            >
              <span className="eyebrow">独立题库</span>
              <span className="title">{IELTS_SUBJECT_LABELS[s]}</span>
              <span className="desc">{SKILL_COPY[s].desc}</span>
              <span className="cta">
                {skillCounts[s] > 0 ? `${skillCounts[s]} 套可练 →` : '进入题库 →'}
              </span>
            </button>
          ))}
        </div>
      )}

      {(continueSet || freeCount > 0) && (
        <Stack direction="horizontal" gap={3} wrap="wrap">
          {continueSet && (
            <div className="ielts-continue" style={{ flex: 1, minWidth: 260 }}>
              <div>
                <div className="ielts-continue-label">继续上次</div>
                <div style={{ marginTop: 4, fontSize: 14, fontWeight: 600 }}>
                  {setDisplayTitle(continueSet)}
                </div>
                <div style={{ marginTop: 2, fontSize: 12, color: 'var(--color-text-secondary)' }}>
                  {continueSet.examType} · {continueSet.region}
                </div>
              </div>
              <Button
                size="sm"
                label="继续 →"
                variant="primary"
                onClick={() => handleStart(continueSet)}
              />
            </div>
          )}
          {freeCount > 0 && (
            <div
              className="ielts-continue"
              style={{
                flex: 1,
                minWidth: 220,
                borderColor: 'var(--geist-green-400, #b9f5bc)',
                background: 'linear-gradient(90deg, var(--geist-green-100, #ecfdec) 0%, #fff 60%)',
              }}
            >
              <div>
                <div
                  className="ielts-continue-label"
                  style={{ color: 'var(--geist-green-800, #279141)' }}
                >
                  免费可练
                </div>
                <div style={{ marginTop: 4, fontSize: 14, fontWeight: 600 }}>
                  当前列表 {freeCount} 套免费真题
                </div>
                <div style={{ marginTop: 2, fontSize: 12, color: 'var(--color-text-secondary)' }}>
                  {skill ? '登录后即可开始该科练习' : '免费套题可进入分科练习'}
                </div>
              </div>
            </div>
          )}
        </Stack>
      )}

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

          <Stack direction="horizontal" gap={1}>
            {(
              [
                { key: 'list' as const, icon: <ListIcon size={15} />, label: '列表' },
                { key: 'card' as const, icon: <LayoutGrid size={15} />, label: '卡片' },
                { key: 'table' as const, icon: <TableIcon size={15} />, label: '表格' },
              ] as const
            ).map((v) => (
              <Button
                key={v.key}
                size="sm"
                variant={view === v.key ? 'primary' : 'secondary'}
                isIconOnly
                label={v.label}
                icon={v.icon}
                onClick={() => setView(v.key)}
              />
            ))}
          </Stack>
        </div>

        <div className="ielts-toolbar-row">
          <select
            aria-label="月份"
            value={month}
            onChange={(e) => updateParam('month', e.target.value)}
            className="ielts-chip"
            style={{ height: 32 }}
          >
            <option value="">全部月份</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={String(m)}>
                {m} 月
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <Thinking label={skill ? '加载单科题库…' : '加载套题…'} />
      ) : !rows.length ? (
        <EmptyState
          title={skill ? `暂无${IELTS_SUBJECT_LABELS[skill]}练习` : '暂无套题'}
          description="换个筛选条件试试，或稍后再来"
        />
      ) : view === 'table' ? (
        <div
          style={{
            overflowX: 'auto',
            border: '1px solid var(--color-border)',
            borderRadius: 10,
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--color-gray-100)', textAlign: 'left' }}>
                {(skill
                  ? ['练习', '场次', IELTS_SUBJECT_LABELS[skill], '难度', '状态', '操作']
                  : ['套题', '场次', '分科', '难度', '状态', '得分', '操作']
                ).map((h) => (
                  <th key={h} style={{ padding: 12, fontSize: 13, fontWeight: 550 }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((set) => {
                const meta = skill ? skillMetaOf(set, skill) : undefined;
                return (
                  <tr key={set.setId} style={{ borderTop: '1px solid var(--color-border)' }}>
                    <td style={{ padding: 12, fontWeight: 550 }}>{setDisplayTitle(set)}</td>
                    <td style={{ padding: 12, fontSize: 13, color: 'var(--color-text-secondary)' }}>
                      {set.examType} · {set.region}
                      {!set.isFree ? ' · 会员' : ' · 免费'}
                    </td>
                    <td style={{ padding: 12, fontSize: 12 }}>
                      {skill
                        ? `${meta?.questionCount ?? 0} 题 · ${meta?.durationMinutes ?? '—'} 分钟`
                        : set.subjects
                            .map((s) => `${IELTS_SUBJECT_LABELS[s.subject]} ${s.questionCount}题`)
                            .join(' · ')}
                    </td>
                    <td style={{ padding: 12 }}>
                      <DifficultyStars value={set.difficulty} />
                    </td>
                    <td style={{ padding: 12 }}>
                      <PracticeStatusBadge status={meta?.status ?? set.overallStatus} />
                    </td>
                    {!skill && (
                      <td style={{ padding: 12, fontVariantNumeric: 'tabular-nums' }}>
                        {formatScore(set.userScore)}
                      </td>
                    )}
                    <td style={{ padding: 12 }}>
                      <Button
                        size="sm"
                        label={
                          (meta?.status ?? set.overallStatus) === 'completed'
                            ? '查看报告'
                            : skill
                              ? '开始练习'
                              : '开始模考'
                        }
                        onClick={() =>
                          (meta?.status ?? set.overallStatus) === 'completed'
                            ? handleReport(set)
                            : handleStart(set)
                        }
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : view === 'card' ? (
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
        <Stack direction="horizontal" gap={2} hAlign="center">
          <Button
            size="sm"
            variant="secondary"
            label="上一页"
            isDisabled={page <= 1}
            onClick={() => {
              const next = new URLSearchParams(searchParams);
              next.set('page', String(page - 1));
              setSearchParams(next);
            }}
          />
          <Text type="supporting">
            {page} / {totalPages}
          </Text>
          <Button
            size="sm"
            variant="secondary"
            label="下一页"
            isDisabled={page >= totalPages}
            onClick={() => {
              const next = new URLSearchParams(searchParams);
              next.set('page', String(page + 1));
              setSearchParams(next);
            }}
          />
        </Stack>
      )}

      <UnlockDialog open={unlockOpen} onOpenChange={setUnlockOpen} />
    </IeltsPageShell>
  );
}
