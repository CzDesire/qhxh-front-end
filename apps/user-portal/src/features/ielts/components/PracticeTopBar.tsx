import { Button, Heading, Text } from '@qhxh/ui';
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
        <Button
          variant="ghost"
          size="sm"
          isIconOnly
          label="返回"
          icon={<ArrowLeft size={16} />}
          onClick={onBack}
        />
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
          <Button
            variant="primary"
            size="sm"
            label={submitLoading ? '提交中...' : submitLabel}
            icon={<Send size={14} />}
            onClick={onSubmit}
            isDisabled={submitDisabled || submitLoading}
          />
        )}
        {onExit && <Button variant="ghost" size="sm" label="退出" onClick={onExit} />}
      </div>
    </div>
  );
}
