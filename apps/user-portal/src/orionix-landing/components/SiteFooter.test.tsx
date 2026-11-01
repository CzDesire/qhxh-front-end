import type { ReactNode } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SiteFooter } from './SiteFooter';

/** 原生 <dialog> 在 jsdom 下不弹层，这里只关心「点击 CTA 后内容出现」。 */
vi.mock('@qhxh/ui', () => ({
  BrandLogo: ({ size = 28 }: { size?: number }) => <img alt="" width={size} height={size} />,
  Dialog: ({ isOpen, children }: { isOpen: boolean; children: ReactNode }) =>
    isOpen ? <div role="dialog">{children}</div> : null,
}));

const CONSULT = {
  title: '扫码添加顾问微信',
  description: '备注「年级 + 目标方向」，顾问会在 1 个工作日内与你联系。',
  qrImageUrl: '/consult-qr.png',
  wechatId: 'qhxh-edu',
};

afterEach(() => cleanup());

describe('SiteFooter consult popup', () => {
  it('opens the WeChat QR popup from 预约咨询', () => {
    render(<SiteFooter consult={CONSULT} />);

    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '预约咨询' }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('扫码添加顾问微信')).toBeInTheDocument();
    expect(within(dialog).getByText(CONSULT.description)).toBeInTheDocument();
    expect(within(dialog).getByAltText('顾问微信二维码')).toHaveAttribute('src', '/consult-qr.png');
    expect(within(dialog).getByText('qhxh-edu')).toBeInTheDocument();
  });

  it('closes the popup from the close button', () => {
    render(<SiteFooter consult={CONSULT} />);

    fireEvent.click(screen.getByRole('button', { name: '预约咨询' }));
    fireEvent.click(screen.getByRole('button', { name: '关闭预约咨询弹窗' }));

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows an upload placeholder when no QR image is configured', () => {
    render(<SiteFooter consult={{ ...CONSULT, qrImageUrl: '' }} />);

    fireEvent.click(screen.getByRole('button', { name: '预约咨询' }));

    expect(screen.getByText('二维码待上传')).toBeInTheDocument();
  });
});
