import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import { useMembership } from '../../features/ielts/hooks/useMembership';
import '../../features/ielts/tools.css';

type GroupKey = 'core' | 'smart' | 'review';
type CoverTone = 'c18' | 'olive' | 'stone' | 'navy';

type ToolItem = {
  key: string;
  group: GroupKey;
  label: string;
  story: string;
  path: string;
  paid: boolean;
  tone: CoverTone;
  spineNo: string;
  cta: string;
};

const GROUP_TABS: { key: 'all' | GroupKey; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'core', label: '核心练习' },
  { key: 'smart', label: '智能提升' },
  { key: 'review', label: '复盘' },
];

const GROUP_HEAD: Record<GroupKey, { no: string; label: string }> = {
  core: { no: '01', label: '核心练习' },
  smart: { no: '02', label: '智能提升' },
  review: { no: '03', label: '复盘' },
};

const TOOLS: ToolItem[] = [
  {
    key: 'jijing',
    group: 'core',
    label: '机经浏览',
    story: '按目录打开机经，预览 PDF / PPT / Word，考前对题不慌。',
    path: '/ielts/jijing',
    paid: false,
    tone: 'navy',
    spineNo: '01',
    cta: '打开资料库',
  },
  {
    key: 'vocabulary',
    group: 'core',
    label: '背单词',
    story: '按遗忘曲线复习，把生词变成能用上的词。',
    path: '/ielts/vocabulary',
    paid: false,
    tone: 'olive',
    spineNo: '02',
    cta: '开始背词',
  },
  {
    key: 'ai-practice',
    group: 'smart',
    label: 'AI 智能练习',
    story: '用对话把听说读写的弱项练到能交卷。',
    path: '/ielts/ai-practice',
    paid: true,
    tone: 'c18',
    spineNo: '03',
    cta: '开始练习',
  },
  {
    key: 'ai-review',
    group: 'smart',
    label: 'AI 定向复习',
    story: '按弱项出题，把时间花在真正扣分的地方。',
    path: '/ielts/ai-review',
    paid: true,
    tone: 'stone',
    spineNo: '04',
    cta: '定向复习',
  },
  {
    key: 'speaking',
    group: 'smart',
    label: '口语模考',
    story: 'AI 考官实时对话，Part 1–3 一次考完，出分给四项小分与证据。',
    path: '/ielts/speaking',
    paid: true,
    tone: 'olive',
    spineNo: '07',
    cta: '进入口语',
  },
  {
    key: 'wrong',
    group: 'review',
    label: '错题集',
    story: '查看解析、标掌握，把每一个知识点收口。',
    path: '/ielts/wrong-questions',
    paid: true,
    tone: 'c18',
    spineNo: '05',
    cta: '查看错题',
  },
  {
    key: 'report',
    group: 'review',
    label: '学习报告',
    story: '看趋势和知识点，知道下一步往哪提。',
    path: '/ielts/report',
    paid: true,
    tone: 'navy',
    spineNo: '06',
    cta: '查看报告',
  },
];

const GROUP_ORDER: GroupKey[] = ['core', 'smart', 'review'];

export default function ToolsPage() {
  const navigate = useNavigate();
  const { canPractice } = useMembership();
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [groupTab, setGroupTab] = useState<'all' | GroupKey>('all');

  const filtered = useMemo(() => {
    if (groupTab === 'all') return TOOLS;
    return TOOLS.filter((t) => t.group === groupTab);
  }, [groupTab]);

  const freeCount = TOOLS.filter((t) => !t.paid).length;

  const handleTool = (item: ToolItem) => {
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

  const renderCard = (item: ToolItem) => {
    const locked = item.paid && !canPractice;
    return (
      <button key={item.key} type="button" className="cover-card" onClick={() => handleTool(item)}>
        <span className={`cover-spine tone-${item.tone}`} aria-hidden>
          <span className="cover-spine-no">{item.spineNo}</span>
          <span className="cover-spine-lab">IELTS</span>
          {locked ? (
            <span className="cover-lock">
              <Lock size={12} strokeWidth={1.75} aria-hidden />
            </span>
          ) : null}
        </span>
        <span className="cover-body">
          <span className="cover-title">{item.label}</span>
          <span className="cover-story">{item.story}</span>
          <span className="cover-cta">
            {locked ? '开通完整练习' : item.cta} <span aria-hidden>→</span>
          </span>
        </span>
      </button>
    );
  };

  return (
    <div className="cover-page">
      <header className="cover-head">
        <div className="shell-kicker">
          <i /> 备考工具
        </div>
        <h1 className="shell-display">备考工具箱</h1>
        <p className="cover-lede">机经、单词、AI 练习和错题复盘，按你现在需要的那一项打开。</p>
        <p className="cover-status">
          {TOOLS.length} 项工具
          {freeCount > 0 ? ` · ${freeCount} 项可免费打开` : ''}
        </p>
        <button
          type="button"
          className="cover-text-link"
          onClick={() => navigate('/ielts/practice')}
        >
          打开真题库 →
        </button>
      </header>

      <div className="cover-tabs" role="tablist" aria-label="工具分类">
        {GROUP_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={groupTab === t.key}
            className={`cover-tab${groupTab === t.key ? ' is-on' : ''}`}
            onClick={() => setGroupTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="cover-empty">
          <h2 className="cover-empty-title">这一类还没有工具</h2>
          <p>换一个分组看看，或先打开真题库开始练。</p>
          <button
            type="button"
            className="shell-cta shell-cta-sm"
            onClick={() => setGroupTab('all')}
          >
            查看全部
          </button>
        </div>
      ) : groupTab === 'all' ? (
        GROUP_ORDER.map((key) => {
          const items = TOOLS.filter((t) => t.group === key);
          if (items.length === 0) return null;
          return (
            <section key={key} className="cover-group" aria-labelledby={`tools-group-${key}`}>
              <header className="cover-group-head">
                <span className="cover-group-no">{GROUP_HEAD[key].no}</span>
                <h2 id={`tools-group-${key}`}>{GROUP_HEAD[key].label}</h2>
              </header>
              <div className="cover-grid">{items.map(renderCard)}</div>
            </section>
          );
        })
      ) : (
        <div className="cover-grid">{filtered.map(renderCard)}</div>
      )}

      <UnlockDialog open={unlockOpen} onOpenChange={setUnlockOpen} />
    </div>
  );
}
