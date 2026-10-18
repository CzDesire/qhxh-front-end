import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, EmptyState, Heading, Stack, Text, Thinking } from '@qhxh/ui';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import {
  ExamCollection,
  buildYearCollections,
  type MonthVolume,
  type YearCollection,
} from '../../features/ielts/components/ExamCollection';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import { useIeltsSets } from '../../features/ielts/hooks/useIeltsSets';
import { useMembership } from '../../features/ielts/hooks/useMembership';
import type { IeltsSubject } from '@qhxh/types';
import '../../features/ielts/ielts.css';

type ExamTab = 'all' | 'academic' | 'general';
type SkillTab = 'all' | IeltsSubject;
type SortTab = 'newest' | 'popular' | 'ranking';

const EXAM_TABS: { key: ExamTab; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'academic', label: '学术类' },
  { key: 'general', label: '培训类' },
];

const SKILL_TABS: { key: SkillTab; label: string }[] = [
  { key: 'all', label: '全部科目' },
  { key: 'listening', label: '听力' },
  { key: 'reading', label: '阅读' },
  { key: 'writing', label: '写作' },
  { key: 'speaking', label: '口语' },
];

const SORT_TABS: { key: SortTab; label: string }[] = [
  { key: 'newest', label: '最新' },
  { key: 'popular', label: '最热' },
  { key: 'ranking', label: '高分优先' },
];

export default function IeltsPage() {
  const navigate = useNavigate();
  const { canPractice } = useMembership();
  const [unlockOpen, setUnlockOpen] = useState(false);

  const [examTab, setExamTab] = useState<ExamTab>('academic');
  const [skill, setSkill] = useState<SkillTab>('all');
  const [sort, setSort] = useState<SortTab>('newest');
  const [keyword, setKeyword] = useState('');

  // 真题库首页需要完整合集视图，一次拉较大 pageSize
  const { data, isLoading } = useIeltsSets({
    page: 1,
    pageSize: 200,
    subject: skill === 'all' ? undefined : skill,
    keyword: keyword.trim() || undefined,
  });

  const collections = useMemo(() => {
    let rows = data?.rows ?? [];

    // exam type：mock 目前以 A 类为主；G 类暂空，便于展示筛选态
    if (examTab === 'academic') {
      rows = rows.filter(
        (s) => s.examType != null && (s.examType.includes('A') || s.examType.includes('学术')),
      );
    } else if (examTab === 'general') {
      rows = rows.filter(
        (s) => s.examType != null && (s.examType.includes('G') || s.examType.includes('培训')),
      );
    }

    const built = buildYearCollections(rows);

    if (sort === 'popular' || sort === 'ranking') {
      // 人气/排名：按派生 taken 总数倒序（build 内已有 takenCount）
      return [...built].sort((a, b) => {
        const sum = (c: YearCollection) => c.volumes.reduce((acc, v) => acc + v.takenCount, 0);
        return sum(b) - sum(a);
      });
    }
    // newest：年份倒序（buildYearCollections 默认）
    return built;
  }, [data, examTab, sort]);

  const handleSelectVolume = (volume: MonthVolume, collection: YearCollection) => {
    const set = volume.primarySet;
    if (!set.isFree && !canPractice) {
      setUnlockOpen(true);
      return;
    }
    // 无考试日期的套题无法按年月筛选，进入完整列表
    if (!collection.year || !volume.month) {
      navigate('/ielts/practice');
      return;
    }
    // 单月多套 → 列表筛选；单套直接进入
    if (volume.sets.length > 1) {
      navigate(`/ielts/practice?year=${collection.year}&month=${volume.month}`);
      return;
    }
    navigate(`/ielts/practice/${set.setId}`);
  };

  return (
    <IeltsPageShell maxWidth={1180}>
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
          <Heading level={1}>雅思真题库</Heading>
          <Text type="supporting">按年份合集浏览，选择月份卷开始模考</Text>
        </Stack>
        <Button
          label="全部列表"
          variant="ghost"
          size="sm"
          onClick={() => navigate('/ielts/practice')}
        />
      </Stack>

      {/* 顶栏筛选：类型 / 技能 / 排序 — 参考 ieltsonlinetests */}
      <div className="ielts-library-filters">
        <div className="ielts-library-tabs" role="tablist" aria-label="考试类型">
          {EXAM_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={examTab === t.key}
              className={`ielts-library-tab${examTab === t.key ? ' active' : ''}`}
              onClick={() => setExamTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="ielts-library-toolbar">
          <div className="ielts-library-skills" role="tablist" aria-label="技能">
            {SKILL_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={skill === t.key}
                className={`ielts-chip${skill === t.key ? ' active' : ''}`}
                onClick={() => setSkill(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <input
            className="ielts-search"
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索套题…"
            aria-label="搜索套题"
          />

          <div className="ielts-library-sort" role="tablist" aria-label="排序">
            {SORT_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={sort === t.key}
                className={`ielts-sort-tab${sort === t.key ? ' active' : ''}`}
                onClick={() => setSort(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isLoading ? (
        <Thinking label="加载真题合集…" />
      ) : collections.length === 0 ? (
        <EmptyState title="暂无合集" description="换个筛选条件试试，或稍后再来" />
      ) : (
        <div className="ielts-collection-list">
          {collections.map((c) => (
            <ExamCollection key={c.year} collection={c} onSelectVolume={handleSelectVolume} />
          ))}
        </div>
      )}

      <UnlockDialog open={unlockOpen} onOpenChange={setUnlockOpen} />
    </IeltsPageShell>
  );
}
