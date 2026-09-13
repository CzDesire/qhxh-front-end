import { useNavigate } from 'react-router-dom';
import '../../features/ielts/tools.css';

const PLAN = [
  { day: '今天', count: 12 },
  { day: '明天', count: 15 },
  { day: '周三', count: 18 },
  { day: '周四', count: 21 },
  { day: '周五', count: 24 },
  { day: '周六', count: 27 },
  { day: '周日', count: 30 },
];

export default function VocabularyStatsPage() {
  const navigate = useNavigate();

  return (
    <div className="cover-page">
      <header className="cover-head">
        <div className="shell-kicker">
          <i /> 词汇
        </div>
        <h1 className="shell-display">词汇统计</h1>
        <p className="cover-lede">掌握度、打卡和接下来七天要复习的词，一眼看清进度。</p>
        <button
          type="button"
          className="cover-text-link"
          onClick={() => navigate('/ielts/vocabulary')}
        >
          返回单词书 →
        </button>
      </header>

      <section className="stats-grid" aria-label="掌握概览">
        <div className="stats-cell">
          <p className="stats-value">320</p>
          <span className="stats-label">已学单词</span>
        </div>
        <div className="stats-cell">
          <p className="stats-value">28</p>
          <span className="stats-label">待复习</span>
        </div>
        <div className="stats-cell">
          <p className="stats-value">146</p>
          <span className="stats-label">已掌握</span>
        </div>
        <div className="stats-cell">
          <p className="stats-value">5</p>
          <span className="stats-label">连续打卡（天）</span>
        </div>
      </section>

      <section className="stats-panel">
        <h2>掌握度分布</h2>
        <p>新词 18% · 学习中 36% · 熟悉 30% · 掌握 16%</p>
        <div className="mastery-bar" aria-hidden>
          <span className="seg-new" style={{ width: '18%' }} />
          <span className="seg-learn" style={{ width: '36%' }} />
          <span className="seg-familiar" style={{ width: '30%' }} />
          <span className="seg-mastered" style={{ width: '16%' }} />
        </div>
      </section>

      <section className="stats-panel">
        <h2>未来 7 天复习计划</h2>
        {PLAN.map((row) => (
          <div key={row.day} className="stats-row">
            <span>{row.day}</span>
            <span>{row.count} 词</span>
          </div>
        ))}
      </section>
    </div>
  );
}
