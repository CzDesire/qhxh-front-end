import { describe, it, expect, beforeEach } from 'vitest';
import { authService } from './authService';

describe('authService wechat demo', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('returns mock wechat config when demo auth is on', async () => {
    const cfg = await authService.getWechatConfig();
    expect(cfg.mock).toBe(true);
    expect(cfg.enabled).toBe(true);
  });

  it('first mock scan needs phone, bind then logs in', async () => {
    const scan = await authService.wechatDevScan({ openId: 'demo-open-1', nickname: '阿伟' });
    expect(scan.status).toBe('NEED_PHONE');
    expect(scan.bindTicket).toBeTruthy();

    const sms = await authService.sendBindSms({
      bindTicket: scan.bindTicket as string,
      phone: '13800138000',
    });
    expect(sms.devCode).toBe('123456');

    const bound = await authService.bindWechatPhone({
      bindTicket: scan.bindTicket as string,
      phone: '13800138000',
      smsCode: '123456',
    });
    expect(bound.status).toBe('LOGGED_IN');
    expect(bound.accessToken).toBeTruthy();

    const again = await authService.wechatDevScan({ openId: 'demo-open-1' });
    expect(again.status).toBe('LOGGED_IN');
  });
});
