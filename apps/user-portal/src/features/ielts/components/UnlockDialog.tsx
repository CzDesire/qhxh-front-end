import { Dialog } from '@qhxh/ui';
import { useNavigate } from 'react-router-dom';

interface UnlockDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
}

export function UnlockDialog({
  open,
  onOpenChange,
  title = '开通完整练习',
  description = '开通学籍后可练习全部真题，并使用 AI 评分与错题复盘。登录后即可继续。',
}: UnlockDialogProps) {
  const navigate = useNavigate();

  return (
    <Dialog isOpen={open} onOpenChange={onOpenChange}>
      <div className="shell-invite">
        <div className="shell-kicker">
          <i /> Membership
        </div>
        <h2 className="shell-invite-title">{title}</h2>
        <p className="shell-invite-copy">{description}</p>
        <ul className="shell-invite-list">
          <li>全部雅思套题与单科题库</li>
          <li>写作 / 口语智能评分</li>
          <li>错题集与学习报告</li>
        </ul>
        <div className="shell-invite-actions">
          <button
            type="button"
            className="shell-cta shell-cta-sm shell-cta-ghost"
            onClick={() => onOpenChange(false)}
          >
            稍后再说
          </button>
          <button
            type="button"
            className="shell-cta shell-cta-sm"
            onClick={() => {
              onOpenChange(false);
              navigate('/profile');
            }}
          >
            立即开通
          </button>
        </div>
      </div>
    </Dialog>
  );
}
