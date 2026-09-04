import { useRef, useState } from 'react';
import { ChevronsLeftRight } from 'lucide-react';
import '../exam.css';

interface ExamSplitPaneProps {
  left: React.ReactNode;
  right: React.ReactNode;
  /** 左栏初始占比（0-1），默认 0.5 */
  defaultRatio?: number;
  minRatio?: number;
  maxRatio?: number;
  /** <768px 单栏模式下的切换文案 */
  mobileLabels?: { left: string; right: string };
}

/**
 * 机考可拖拽分栏：Pointer Events 实现栏间拖拽手柄，
 * 比例受控（默认 50/50，可拖 25%–75%）；
 * <768px 塌成单栏，由组件内置「材料/题目」切换。
 */
export function ExamSplitPane({
  left,
  right,
  defaultRatio = 0.5,
  minRatio = 0.25,
  maxRatio = 0.75,
  mobileLabels = { left: '材料', right: '题目' },
}: ExamSplitPaneProps) {
  const [ratio, setRatio] = useState(defaultRatio);
  const [dragging, setDragging] = useState(false);
  const [mobileTab, setMobileTab] = useState<'left' | 'right'>('left');
  const containerRef = useRef<HTMLDivElement>(null);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const next = (e.clientX - rect.left) / rect.width;
    setRatio(Math.min(maxRatio, Math.max(minRatio, next)));
  };

  const stopDragging = () => setDragging(false);

  return (
    <div className="exam-split">
      <div className="exam-split__mobile-tabs">
        <button
          type="button"
          className={`exam-split__mobile-tab${mobileTab === 'left' ? ' active' : ''}`}
          onClick={() => setMobileTab('left')}
        >
          {mobileLabels.left}
        </button>
        <button
          type="button"
          className={`exam-split__mobile-tab${mobileTab === 'right' ? ' active' : ''}`}
          onClick={() => setMobileTab('right')}
        >
          {mobileLabels.right}
        </button>
      </div>
      <div ref={containerRef} className={`exam-split__panes${dragging ? ' is-dragging' : ''}`}>
        <div
          className={`exam-split__pane${mobileTab === 'left' ? ' is-mobile-active' : ''}`}
          style={{ width: `${ratio * 100}%` }}
        >
          {left}
        </div>
        <div
          className="exam-split__handle"
          role="separator"
          aria-orientation="vertical"
          aria-label="拖拽调整左右栏宽度"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={stopDragging}
          onPointerCancel={stopDragging}
        >
          <span className="exam-split__handle-grip">
            <ChevronsLeftRight size={12} />
          </span>
        </div>
        <div
          className={`exam-split__pane${mobileTab === 'right' ? ' is-mobile-active' : ''}`}
          style={{ width: `${(1 - ratio) * 100}%` }}
        >
          {right}
        </div>
      </div>
    </div>
  );
}
