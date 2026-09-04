import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import '../exam.css';

export interface ExamFooterNavDot {
  key: string | number;
  label: React.ReactNode;
  answered?: boolean;
  current?: boolean;
  onClick?: () => void;
}

export interface ExamFooterNavItem {
  key: string | number;
  label: string;
  active?: boolean;
  /** 有内容 / 已完成 → 标签后显示 ✓ */
  done?: boolean;
  /** 非当前项的摘要，如 "Part 2: 0 of 13 questions" */
  summary?: string;
  /** 当前项的题号圆点列表 */
  dots?: ExamFooterNavDot[];
  onClick: () => void;
}

interface ExamFooterNavProps {
  items: ExamFooterNavItem[];
  onPrev?: () => void;
  onNext?: () => void;
  canPrev?: boolean;
  canNext?: boolean;
}

/**
 * 机考底部 sticky 导航条：等宽大按钮（写作 Task 1 / Task 2 模式），
 * 或 Part + 当前 Part 题号圆点（阅读 / 听力 / 口语模式），右侧圆形切换箭头。
 */
export function ExamFooterNav({
  items,
  onPrev,
  onNext,
  canPrev = true,
  canNext = true,
}: ExamFooterNavProps) {
  return (
    <div className="exam-footer">
      <div className="exam-footer__items">
        {items.map((item) => (
          <div
            key={item.key}
            role="button"
            tabIndex={0}
            className={`exam-footer__item${item.active ? ' is-active' : ''}`}
            onClick={item.onClick}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                item.onClick();
              }
            }}
          >
            <span className="exam-footer__item-label">
              {item.label}
              {item.done && (
                <span className="exam-footer__done" aria-label="已完成">
                  <Check size={14} />
                </span>
              )}
            </span>
            {item.active && item.dots?.length ? (
              <span className="exam-footer__dots">
                {item.dots.map((dot) =>
                  dot.onClick ? (
                    <button
                      key={dot.key}
                      type="button"
                      className={`exam-footer__dot${dot.answered ? ' is-answered' : ''}${
                        dot.current ? ' is-current' : ''
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        dot.onClick?.();
                      }}
                    >
                      {dot.label}
                    </button>
                  ) : (
                    <span
                      key={dot.key}
                      className={`exam-footer__dot${dot.answered ? ' is-answered' : ''}${
                        dot.current ? ' is-current' : ''
                      }`}
                    >
                      {dot.label}
                    </span>
                  ),
                )}
              </span>
            ) : !item.active && item.summary ? (
              <span className="exam-footer__summary">{item.summary}</span>
            ) : null}
          </div>
        ))}
      </div>
      {(onPrev || onNext) && (
        <div className="exam-footer__arrows">
          <button
            type="button"
            className="exam-footer__arrow"
            aria-label="上一个"
            disabled={!canPrev}
            onClick={onPrev}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            className="exam-footer__arrow"
            aria-label="下一个"
            disabled={!canNext}
            onClick={onNext}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
