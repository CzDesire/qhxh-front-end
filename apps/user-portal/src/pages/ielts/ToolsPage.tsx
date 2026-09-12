import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import { useMembership } from '../../features/ielts/hooks/useMembership';
import '../../features/ielts/tools.css';

type GroupKey = 'core' | 'smart' | 'review';

type ToolItem = {
  key: string;
  group: GroupKey;
  label: string;
  /** 卡片主文案，对齐 Linear story title 风格 */
  story: string;
  path: string;
  paid: boolean;
  featured?: boolean;
  /** 缩略图底色 */
  coverBg: string;
  /** 缩略图装饰渐变 */
  coverGlow: string;
  cta: string;
};

const GROUP_TABS: { key: 'all' | GroupKey; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'core', label: '核心练习' },
  { key: 'smart', label: '智能提升' },
  { key: 'review', label: '复盘报告' },
];

const TOOLS: ToolItem[] = [
  {
    key: 'ai-practice',
    group: 'smart',
    label: 'AI 智能练习',
    story: '用对话式 AI 完成听说读写专项突破',
    path: '/ielts/ai-practice',
    paid: true,
    featured: true,
    coverBg: '#1a0b2e',
    coverGlow:
      'radial-gradient(ellipse 80% 70% at 30% 20%, rgba(168,85,247,0.55), transparent 55%), radial-gradient(ellipse 60% 50% at 80% 80%, rgba(99,102,241,0.4), transparent 50%)',
    cta: '开始练习',
  },
  {
    key: 'jijing',
    group: 'core',
    label: '机经浏览',
    story: '按目录浏览机经资料，在线预览 PDF / PPT / Word',
    path: '/ielts/jijing',
    paid: false,
    coverBg: '#0a1628',
    coverGlow:
      'radial-gradient(ellipse 80% 70% at 70% 30%, rgba(47,143,255,0.5), transparent 55%), radial-gradient(ellipse 50% 40% at 20% 80%, rgba(14,165,233,0.35), transparent 50%)',
    cta: '打开资料库',
  },
  {
    key: 'vocabulary',
    group: 'core',
    label: '背单词',
    story: '艾宾浩斯复习计划，把生词变成长期记忆',
    path: '/ielts/vocabulary',
    paid: false,
    coverBg: '#0c1f17',
    coverGlow:
      'radial-gradient(ellipse 75% 65% at 25% 35%, rgba(45,212,191,0.45), transparent 55%), radial-gradient(ellipse 50% 45% at 85% 70%, rgba(34,197,94,0.3), transparent 50%)',
    cta: '开始背词',
  },
  {
    key: 'ai-review',
    group: 'smart',
    label: 'AI 定向复习',
    story: '基于弱项智能推荐，把时间花在刀刃上',
    path: '/ielts/ai-review',
    paid: true,
    coverBg: '#1c0a24',
    coverGlow:
      'radial-gradient(ellipse 70% 60% at 60% 25%, rgba(236,72,153,0.4), transparent 55%), radial-gradient(ellipse 55% 50% at 20% 75%, rgba(168,85,247,0.35), transparent 50%)',
    cta: '定向复习',
  },
  {
    key: 'wrong',
    group: 'review',
    label: '错题集',
    story: '重做错题、标记掌握，闭环巩固每一个知识点',
    path: '/ielts/wrong-questions',
    paid: true,
    coverBg: '#1a1008',
    coverGlow:
      'radial-gradient(ellipse 75% 65% at 40% 30%, rgba(251,146,60,0.45), transparent 55%), radial-gradient(ellipse 50% 40% at 80% 80%, rgba(245,158,11,0.3), transparent 50%)',
    cta: '查看错题',
  },
  {
    key: 'report',
    group: 'review',
    label: '学习报告',
    story: '趋势与知识点分析，看清提分路径',
    path: '/ielts/report',
    paid: true,
    coverBg: '#08141f',
    coverGlow:
      'radial-gradient(ellipse 70% 60% at 50% 20%, rgba(56,189,248,0.4), transparent 55%), radial-gradient(ellipse 55% 45% at 15% 85%, rgba(99,102,241,0.3), transparent 50%)',
    cta: '查看报告',
  },
];

const STATS = [
  { value: '6', label: '精选备考工具' },
  { value: '4', label: '技能全覆盖' },
  { value: '2', label: '工具免费开放' },
];

export default function ToolsPage() {
  const navigate = useNavigate();
  const { canPractice } = useMembership();
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [groupTab, setGroupTab] = useState<'all' | GroupKey>('all');

  const filtered = useMemo(() => {
    if (groupTab === 'all') return TOOLS;
    return TOOLS.filter((t) => t.group === groupTab);
  }, [groupTab]);

  const handleTool = (item: ToolItem) => {
    // light analytics: console + CustomEvent for optional collectors
    try {
      console.info('[analytics] tools_click_tool', { tool: item.key, path: item.path });
      window.dispatchEvent(
        new CustomEvent('tools_click_tool', { detail: { tool: item.key, path: item.path } }),
      );
    } catch {
      // ignore analytics failures
    }
    if (item.paid && !canPractice) {
      setUnlockOpen(true);
      return;
    }
    navigate(item.path);
  };

  return (
    <div className="tools-page">
      <div className="tools-page-inner">
        <header className="tools-hero">
          <h1 className="tools-title">备考工具箱</h1>
          <div className="tools-tab-row">
            <div className="tools-tabs" role="tablist" aria-label="工具分类">
              {GROUP_TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={groupTab === t.key}
                  data-active={groupTab === t.key}
                  className="tools-tab"
                  onClick={() => setGroupTab(t.key)}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="tools-hero-link"
              onClick={() => navigate('/ielts/practice')}
            >
              打开真题库 <span className="tools-arrow">→</span>
            </button>
          </div>
        </header>

        {filtered.length === 0 ? (
          <div className="tools-empty">该分类下暂无工具</div>
        ) : (
          <section className="tools-story-grid" aria-label="推荐工具">
            {filtered.map((item, index) => {
              // 与点击拦截一致：付费工具且当前不可用（未登录 / 无权限）
              const locked = item.paid && !canPractice;
              const isFeatured = groupTab === 'all' && item.featured && index === 0;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`tools-story-card${isFeatured ? ' is-featured' : ''}${
                    locked ? ' is-locked' : ''
                  }`}
                  onClick={() => handleTool(item)}
                >
                  <div
                    className="tools-story-thumb"
                    style={{ backgroundColor: item.coverBg }}
                    aria-hidden
                  >
                    <div
                      className="tools-story-thumb-glow"
                      style={{ background: item.coverGlow }}
                    />
                    <span className="tools-story-thumb-label">{item.label}</span>
                    {locked ? (
                      <span className="tools-story-lock">
                        <Lock size={18} strokeWidth={1.75} aria-hidden />
                      </span>
                    ) : null}
                  </div>
                  <div className="tools-story-info">
                    <span className="tools-story-title">{item.story}</span>
                    <span className="tools-story-cta">
                      {locked ? '开通会员' : item.cta} <span className="tools-arrow">→</span>
                    </span>
                  </div>
                </button>
              );
            })}
          </section>
        )}

        <section className="tools-stats" aria-label="工具亮点">
          <div className="tools-stats-lead">
            <p className="tools-stats-kicker">为什么用备考工具箱</p>
            <button
              type="button"
              className="tools-stats-link"
              onClick={() => navigate('/ielts/practice')}
            >
              了解真题库 <span className="tools-arrow">→</span>
            </button>
          </div>
          {STATS.map((s) => (
            <div key={s.label} className="tools-stat-cell">
              <p className="tools-stat-value">{s.value}</p>
              <span className="tools-stat-label">{s.label}</span>
            </div>
          ))}
        </section>
      </div>

      <UnlockDialog open={unlockOpen} onOpenChange={setUnlockOpen} />
    </div>
  );
}
