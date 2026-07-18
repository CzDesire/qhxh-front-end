import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Button,
  EmptyState,
  Grid,
  Heading,
  Stack,
  Text,
  Thinking,
} from '@qhxh/ui';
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
import type { IeltsSetListItem } from '@qhxh/types';
import { IELTS_SUBJECT_LABELS } from '@qhxh/types';
import '../../features/ielts/ielts.css';

const SUBJECT_TABS = [
  { label: '全部', value: 'all' },
  { label: '听力', value: 'listening' },
  { label: '阅读', value: 'reading' },
  { label: '写作', value: 'writing' },
  { label: '口语', value: 'speaking' },
];

const VIEW_KEY = 'ielts_practice_list_view';
type ViewMode = 'list' | 'card' | 'table';

function groupByYear(rows: IeltsSetListItem[]) {
  const map = new Map<string, IeltsSetListItem[]>();
  for (const row of rows) {
    const year = row.date?.slice(0, 4) || '其他';
    const list = map.get(year) ?? [];
    list.push(row);
    map.set(year, list);
  }
  return Array.from(map.entries()).sort((a, b) => Number(b[0]) - Number(a[0]));
}

export default function PracticeListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { canPractice } = useMembership();
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [keyword, setKeyword] = useState(searchParams.get('keyword') || '');
  const [view, setView] = useState<ViewMode>(() => {
    const saved = localStorage.getItem(VIEW_KEY);
    if (saved === 'table' || saved === 'card' || saved === 'list') return saved;
    return 'list';
  });

  const year = searchParams.get('year') || '';
  const month = searchParams.get('month') || '';
  const subject = searchParams.get('subject') || 'all';
  const page = Number(searchParams.get('page') || 1);

  const query = useMemo(
    () => ({
      year: year || undefined,
      month: month || undefined,
      subject: subject === 'all' ? undefined : subject,
      keyword: searchParams.get('keyword') || undefined,
      page,
      pageSize: 20,
    }),
    [year, month, subject, searchParams, page],
  );

  const { data, isLoading } = useIeltsSets(query);
  const { data: filters } = useIeltsFilters();
  const { data: stats } = usePracticeStats();

  const continueSet = useMemo(
    () => data?.rows?.find((s) => s.overallStatus === 'in_progress'),
    [data],
  );

  const freeCount = useMemo(
    () => data?.rows?.filter((s) => s.isFree).length ?? 0,
    [data],
  );

  const yearGroups = useMemo(() => groupByYear(data?.rows ?? []), [data]);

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
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    next.set('page', '1');
    setSearchParams(next);
  };

  const guardAndGo = (set: IeltsSetListItem) => {
    if (!set.isFree && !canPractice) {
      setUnlockOpen(true);
      return;
    }
    navigate(`/ielts/practice/${set.setId}`);
  };

  const handleReport = (set: IeltsSetListItem) => {
    if (!canPractice) {
      setUnlockOpen(true);
      return;
    }
    if (set.recordId) navigate(`/ielts/practice/report/${set.recordId}`);
    else navigate(`/ielts/practice/${set.setId}`);
  };

  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / 20));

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
          <Heading level={1}>雅思真题练习</Heading>
          <Text type="supporting">按年份浏览套题，查看分科进度，开始模考或分科练习</Text>
        </Stack>
        <div className="ielts-mini-stats">
          <div className="ielts-mini-stat">
            <div className="l">总套数</div>
            <div className="v">{stats?.totalSets ?? '—'}</div>
          </div>
          <div className="ielts-mini-stat">
            <div className="l">本周练习</div>
            <div className="v">{stats?.weekPracticeCount ?? '—'}</div>
          </div>
          <div className="ielts-mini-stat">
            <div className="l">平均得分</div>
            <div className="v accent">
              {canPractice && stats?.averageScore != null
                ? stats.averageScore.toFixed(1)
                : '—'}
            </div>
          </div>
          <div className="ielts-mini-stat">
            <div className="l">连续天数</div>
            <div className="v">{stats?.streakDays ?? '—'}</div>
          </div>
        </div>
      </Stack>

      {(continueSet || freeCount > 0) && (
        <Stack direction="horizontal" gap={3} wrap="wrap">
          {continueSet && (
            <div className="ielts-continue" style={{ flex: 1, minWidth: 260 }}>
              <div>
                <div className="ielts-continue-label">继续上次</div>
                <div style={{ marginTop: 4, fontSize: 14, fontWeight: 600 }}>
                  {continueSet.date}（{continueSet.weekday}）
                </div>
                <div style={{ marginTop: 2, fontSize: 12, color: 'var(--color-text-secondary)' }}>
                  {continueSet.examType} · {continueSet.region}
                </div>
              </div>
              <Button
                size="sm"
                label="继续 →"
                variant="primary"
                onClick={() => guardAndGo(continueSet)}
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
                background:
                  'linear-gradient(90deg, var(--geist-green-100, #ecfdec) 0%, #fff 60%)',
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
                  无需会员即可进入套题页体验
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
          {(filters?.years ?? [2024, 2023]).map((y) => (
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
            placeholder="搜索考试日期或关键词"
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
          {SUBJECT_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              className={`ielts-chip ${subject === tab.value ? 'active' : ''}`}
              onClick={() => updateParam('subject', tab.value)}
            >
              {tab.label}
            </button>
          ))}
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
        <Thinking label="加载套题…" />
      ) : !data?.rows?.length ? (
        <EmptyState title="暂无内容" description="换个筛选条件试试，或稍后再来" />
      ) : view === 'list' ? (
        <Stack gap={6}>
          {yearGroups.map(([y, rows]) => (
            <div key={y} className="ielts-year-block">
              <div className="ielts-year-head">
                <h3>
                  {y} 年
                  <span className="count">{rows.length} 套</span>
                </h3>
              </div>
              <div className="ielts-set-list">
                {rows.map((set) => (
                  <SetCard
                    key={set.setId}
                    set={set}
                    variant="row"
                    onStart={guardAndGo}
                    onContinue={guardAndGo}
                    onReport={handleReport}
                  />
                ))}
              </div>
            </div>
          ))}
        </Stack>
      ) : view === 'card' ? (
        <Grid columns={{ minWidth: 280, max: 3 }} gap={4}>
          {data.rows.map((set) => (
            <SetCard
              key={set.setId}
              set={set}
              variant="card"
              onStart={guardAndGo}
              onContinue={guardAndGo}
              onReport={handleReport}
            />
          ))}
        </Grid>
      ) : (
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
                {['考试日期', '场次', '分科', '难度', '状态', '得分', '操作'].map((h) => (
                  <th key={h} style={{ padding: 12, fontSize: 13, fontWeight: 550 }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.rows.map((set) => (
                <tr key={set.setId} style={{ borderTop: '1px solid var(--color-border)' }}>
                  <td style={{ padding: 12, fontWeight: 550 }}>{set.date}</td>
                  <td style={{ padding: 12, fontSize: 13, color: 'var(--color-text-secondary)' }}>
                    {set.examType} · {set.region}
                    {!set.isFree ? ' · 会员' : ' · 免费'}
                  </td>
                  <td style={{ padding: 12, fontSize: 12 }}>
                    {set.subjects
                      .map((s) => {
                        const score =
                          s.score != null
                            ? s.score.toFixed(1)
                            : s.status === 'in_progress'
                              ? '…'
                              : '—';
                        return `${IELTS_SUBJECT_LABELS[s.subject]} ${score}`;
                      })
                      .join(' · ')}
                  </td>
                  <td style={{ padding: 12 }}>
                    <DifficultyStars value={set.difficulty} />
                  </td>
                  <td style={{ padding: 12 }}>
                    <PracticeStatusBadge status={set.overallStatus} />
                  </td>
                  <td style={{ padding: 12, fontVariantNumeric: 'tabular-nums' }}>
                    {set.userScore != null ? set.userScore.toFixed(1) : '—'}
                  </td>
                  <td style={{ padding: 12 }}>
                    <Button
                      size="sm"
                      label={
                        set.overallStatus === 'completed'
                          ? '查看报告'
                          : set.overallStatus === 'in_progress'
                            ? '继续练习'
                            : '马上模考'
                      }
                      onClick={() =>
                        set.overallStatus === 'completed'
                          ? handleReport(set)
                          : guardAndGo(set)
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
