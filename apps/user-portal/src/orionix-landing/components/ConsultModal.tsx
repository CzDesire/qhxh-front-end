import { useEffect, useId, useRef, useState } from 'react';
import { Dialog } from '@qhxh/ui';
import type { LandingConsult } from '../useLandingContent';
import { Pill } from './Pill';

type ConsultModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  consult: LandingConsult;
};

/**
 * /hero 底部「预约咨询」弹窗：微信二维码 + 加微信文案。
 * 内容来自后台「用户端 · 首页 / 预约咨询」，二维码未配置时展示待上传占位。
 */
export function ConsultModal({ open, onOpenChange, consult }: ConsultModalProps) {
  const titleId = useId();
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!open) setCopied(false);
  }, [open]);

  useEffect(
    () => () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  const copyWechatId = async () => {
    try {
      await navigator.clipboard.writeText(consult.wechatId);
      setCopied(true);
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Dialog
      isOpen={open}
      onOpenChange={onOpenChange}
      aria-labelledby={titleId}
      className="consult-dialog"
      width="min(448px, calc(100vw - 32px))"
      maxHeight="92vh"
      padding={0}
      purpose="info"
      style={{
        position: 'fixed',
        inset: 0,
        // 落地页的全局 reset 会把 dialog 的 margin 归零，这里显式恢复居中
        margin: 'auto',
        height: 'fit-content',
        width: 'min(448px, calc(100vw - 32px))',
        maxWidth: 'min(448px, calc(100vw - 32px))',
        padding: 0,
        border: 0,
        borderRadius: 28,
        background: 'var(--bg)',
        color: 'var(--ink)',
        overflow: 'hidden',
      }}
    >
      <div className="consult-modal">
        <button
          type="button"
          className="consult-close"
          aria-label="关闭预约咨询弹窗"
          onClick={() => onOpenChange(false)}
        >
          <span aria-hidden="true">×</span>
        </button>

        <Pill>微信咨询</Pill>
        <h2 id={titleId} className="consult-title">
          {consult.title}
        </h2>
        <p className="consult-desc">{consult.description}</p>

        <figure className="consult-qr">
          {consult.qrImageUrl ? (
            <img src={consult.qrImageUrl} alt="顾问微信二维码" />
          ) : (
            <div className="consult-qr-empty">
              <span>二维码待上传</span>
              <span className="consult-qr-empty-hint">请稍后再试，或通过其他方式联系顾问</span>
            </div>
          )}
          <figcaption>长按识别 · 微信扫一扫</figcaption>
        </figure>

        {consult.wechatId ? (
          <button type="button" className="consult-wechat" onClick={copyWechatId}>
            <span className="consult-wechat-label">微信号</span>
            <span className="consult-wechat-id">{consult.wechatId}</span>
            <span className="consult-wechat-action" aria-live="polite">
              {copied ? '已复制' : '复制'}
            </span>
          </button>
        ) : null}
      </div>
    </Dialog>
  );
}
