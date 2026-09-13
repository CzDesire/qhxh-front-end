import { Heading, Text } from '@qhxh/ui';
import { ArrowLeft, Check, Clock, Send } from 'lucide-react';
import { Timer } from './Timer';
import '../exam.css';

interface PracticeTopBarProps {
  title: string;
  remainingSeconds: number;
  onBack: () => void;
  onExit?: () => void;
  onExpire?: () => void;
  paused?: boolean;
  mockExamLabel?: string;
  rightExtra?: React.ReactNode;
  /** 自动保存状态：true → "Saved ✓"，false → "Saving…"，不传则不显示 */
  saved?: boolean;
  /** 顶栏右侧圆角 Submit 主按钮（与 onSubmit 一起提供） */
  submitLabel?: string;
  onSubmit?: () => void;
  submitDisabled?: boolean;
  submitLoading?: boolean;
}

/**
 * 机考顶栏：左侧返回 + 标题，中央大号倒计时（N minutes remaining），
 * 右侧 Saved ✓ 自动保存状态 + rightExtra + Submit 主按钮。
 * props 保持向后兼容（alevel/PracticePage 也在使用）。
 */
export function PracticeTopBar({
  title,
  remainingSeconds,
  onBack,
  onExit,
  onExpire,
  paused,
  mockExamLabel,
  rightExtra,
  saved,
  submitLabel = 'Submit',
  onSubmit,
  submitDisabled,
  submitLoading,
}: PracticeTopBarProps) {
  return (
    <div className="exam-topbar">
      <div className="exam-topbar__left">
        <button
          type="button"
          className="shell-cta shell-cta-sm shell-cta-ghost"
          aria-label="返回"
          onClick={onBack}
        >
          <ArrowLeft size={16} />
        </button>
        <Heading level={4}>{title}</Heading>
        {mockExamLabel && (
          <Text type="supporting" style={{ marginLeft: 8, whiteSpace: 'nowrap' }}>
            {mockExamLabel}
          </Text>
        )}
      </div>
      <div className="exam-topbar__center">
        <Clock size={18} />
        <Timer
          seconds={remainingSeconds}
          onExpire={onExpire}
          paused={paused}
          format="minutes"
          className="exam-topbar__timer"
        />
      </div>
      <div className="exam-topbar__right">
        {saved !== undefined && (
          <span className={`exam-topbar__saved${saved ? '' : ' exam-topbar__saved--pending'}`}>
            {saved ? (
              <>
                Saved <Check size={14} />
              </>
            ) : (
              'Saving…'
            )}
          </span>
        )}
        {rightExtra}
        {onSubmit && (
          <button
            type="button"
            className="shell-cta shell-cta-sm"
            onClick={onSubmit}
            disabled={submitDisabled || submitLoading}
          >
            <Send size={14} />
            {submitLoading ? '提交中...' : submitLabel}
          </button>
        )}
        {onExit && (
          <button type="button" className="shell-cta shell-cta-sm shell-cta-ghost" onClick={onExit}>
            退出
          </button>
        )}
      </div>
    </div>
  );
}
