import { Search, X } from 'lucide-react';

interface CoursesHeroProps {
  search: string;
  onSearchChange: (value: string) => void;
  collectionCount: number;
  videoCount: number;
  inCollection?: boolean;
}

export function CoursesHero({
  search,
  onSearchChange,
  collectionCount,
  videoCount,
  inCollection = false,
}: CoursesHeroProps) {
  const status = inCollection
    ? videoCount > 0
      ? `合集内 ${videoCount} 条视频`
      : null
    : collectionCount + videoCount > 0
      ? `${collectionCount} 个合集 · ${videoCount} 条视频`
      : null;

  return (
    <header className="courses-head">
      <div className="shell-kicker">
        <i /> 课程
      </div>
      <h1 className="shell-display">课程中心</h1>
      <p className="courses-lede">名师录播按科目与课型收进书房，打开就能接着看。</p>
      {status ? <p className="courses-status">{status}</p> : null}
      <div className="courses-search">
        <Search size={16} color="var(--shell-muted, #656565)" aria-hidden />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="搜索视频标题、教师或简介"
          aria-label="搜索视频"
        />
        {search ? (
          <button type="button" onClick={() => onSearchChange('')} aria-label="清除搜索">
            <X size={14} />
          </button>
        ) : null}
      </div>
    </header>
  );
}
