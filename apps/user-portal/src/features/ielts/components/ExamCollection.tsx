import type { CSSProperties } from 'react';
import type { IeltsSetListItem, PracticeStatus } from '@qhxh/types';

const MONTH_ZH = [
  '一月',
  '二月',
  '三月',
  '四月',
  '五月',
  '六月',
  '七月',
  '八月',
  '九月',
  '十月',
  '十一月',
  '十二月',
] as const;

const COVER_THEMES = [
  // 深蓝学术
  'linear-gradient(155deg, #0a1f44 0%, #134e9b 48%, #2f8fff 100%)',
  // 青绿
  'linear-gradient(155deg, #06332e 0%, #0d6e66 48%, #2dd4bf 100%)',
  // 紫
  'linear-gradient(155deg, #2a0a4a 0%, #6b21a8 48%, #c084fc 100%)',
  // 暖琥珀
  'linear-gradient(155deg, #3b1d08 0%, #b45309 48%, #fbbf24 100%)',
  // 墨灰
  'linear-gradient(155deg, #111827 0%, #374151 50%, #9ca3af 100%)',
];

export interface MonthVolume {
  month: number;
  label: string;
  sets: IeltsSetListItem[];
  /** 展示用练习人次（mock/派生） */
  takenCount: number;
  status: PracticeStatus;
  isFree: boolean;
  primarySet: IeltsSetListItem;
}

export interface YearCollection {
  year: number;
  title: string;
  volumes: MonthVolume[];
  totalSets: number;
}

function isExamYear(year: number) {
  return Number.isInteger(year) && year >= 1990 && year <= 2100;
}

export function buildYearCollections(rows: IeltsSetListItem[]): YearCollection[] {
  const byYear = new Map<number, IeltsSetListItem[]>();
  const undated: IeltsSetListItem[] = [];
  for (const row of rows) {
    const year = Number(row.date?.slice(0, 4));
    if (!isExamYear(year)) {
      undated.push(row);
      continue;
    }
    const list = byYear.get(year) ?? [];
    list.push(row);
    byYear.set(year, list);
  }

  const collections = Array.from(byYear.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([year, sets]) => {
      const byMonth = new Map<number, IeltsSetListItem[]>();
      for (const s of sets) {
        const m = Number(s.date?.slice(5, 7));
        if (!Number.isInteger(m) || m < 1 || m > 12) continue;
        const list = byMonth.get(m) ?? [];
        list.push(s);
        byMonth.set(m, list);
      }

      const volumes: MonthVolume[] = Array.from(byMonth.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([month, monthSets]) => {
          const sorted = [...monthSets].sort((a, b) => a.date.localeCompare(b.date));
          const primary = sorted[0];
          // 派生展示人次：让 UI 更接近参考站信息密度（非真实统计）
          const seed = year * 100 + month;
          const takenCount = 40_000 + ((seed * 7919) % 2_800_000);

          let status: PracticeStatus = 'not_started';
          if (sorted.some((s) => s.overallStatus === 'in_progress')) status = 'in_progress';
          else if (sorted.every((s) => s.overallStatus === 'completed')) status = 'completed';
          else if (sorted.some((s) => s.overallStatus === 'completed')) status = 'in_progress';

          return {
            month,
            label: MONTH_ZH[month - 1] ?? `${month}月`,
            sets: sorted,
            takenCount,
            status,
            isFree: sorted.some((s) => s.isFree),
            primarySet: primary,
          };
        });

      return {
        year,
        title: `雅思真题 ${year}`,
        volumes,
        totalSets: sets.length,
      };
    })
    .filter((c) => c.volumes.length > 0);

  if (undated.length > 0) {
    const sorted = [...undated];
    collections.push({
      year: 0,
      title: '其他套题',
      volumes: [
        {
          month: 0,
          label: '未标注日期',
          sets: sorted,
          takenCount: sorted.length,
          status: sorted.some((s) => s.overallStatus === 'in_progress')
            ? 'in_progress'
            : sorted.every((s) => s.overallStatus === 'completed')
              ? 'completed'
              : 'not_started',
          isFree: sorted.some((s) => s.isFree),
          primarySet: sorted[0],
        },
      ],
      totalSets: undated.length,
    });
  }

  return collections;
}

function formatTaken(n: number) {
  return n.toLocaleString('zh-CN');
}

function coverStyle(year: number): CSSProperties {
  return { background: COVER_THEMES[year % COVER_THEMES.length] };
}

interface ExamCollectionProps {
  collection: YearCollection;
  onSelectVolume: (volume: MonthVolume, collection: YearCollection) => void;
}

/**
 * 真题库合集布局：
 * 左封面 + 右月份卷网格，按年合集纵向排列（非四科平行入口）。
 */
export function ExamCollection({ collection, onSelectVolume }: ExamCollectionProps) {
  const { year, title, volumes, totalSets } = collection;

  return (
    <article className="ielts-collection" aria-labelledby={`collection-${year}`}>
      <div className="ielts-collection-cover" style={coverStyle(year)} aria-hidden>
        <div className="ielts-collection-cover-inner">
          <span className="ielts-collection-cover-kicker">雅思真题</span>
          <span className="ielts-collection-cover-year">{year > 0 ? year : '其他'}</span>
          <span className="ielts-collection-cover-foot">共 {totalSets} 套</span>
        </div>
        <div className="ielts-collection-cover-deco" />
      </div>

      <div className="ielts-collection-body">
        <header className="ielts-collection-head">
          <h2 id={`collection-${year}`}>{title}</h2>
          <p>请选择月份卷开始练习 · 支持完整模考与分科练习</p>
        </header>

        <div className="ielts-volume-grid">
          {volumes.map((vol) => (
            <button
              key={`${year}-${vol.month}`}
              type="button"
              className={`ielts-volume-card status-${vol.status}${vol.isFree ? ' is-free' : ''}`}
              onClick={() => onSelectVolume(vol, collection)}
            >
              <span className="ielts-volume-month">{vol.label}</span>
              <span className="ielts-volume-meta">{formatTaken(vol.takenCount)} 人次练习</span>
              {vol.status === 'completed' && (
                <span className="ielts-volume-badge done">已完成</span>
              )}
              {vol.status === 'in_progress' && (
                <span className="ielts-volume-badge doing">进行中</span>
              )}
              {vol.isFree && vol.status === 'not_started' && (
                <span className="ielts-volume-badge free">免费</span>
              )}
            </button>
          ))}
        </div>
      </div>
    </article>
  );
}
