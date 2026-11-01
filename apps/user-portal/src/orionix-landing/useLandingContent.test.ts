import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchLanding, heroImageForView } from './useLandingContent';

vi.mock('../lib/api', () => ({
  apiClient: {
    get: vi.fn(),
  },
}));

import { apiClient } from '../lib/api';

const mockedGet = vi.mocked(apiClient.get);

describe('fetchLanding', () => {
  beforeEach(() => {
    mockedGet.mockReset();
  });

  it('skips placeholder carousel images', async () => {
    mockedGet.mockResolvedValue({
      carousels: [
        {
          id: 1,
          title: '占位',
          imageUrl: 'https://cdn.example.com/banner1.jpg',
          sortOrder: 1,
          isEnabled: true,
        },
      ],
      teachers: [],
    });
    const data = await fetchLanding();
    expect(data.heroImage).toContain('hero-ripple.jpg');
  });

  it('uses the first enabled carousel image and maps home teachers', async () => {
    mockedGet.mockResolvedValue({
      carousels: [
        {
          id: 2,
          title: '第二',
          imageUrl: 'https://oss.example/hero-2.jpg',
          sortOrder: 2,
          isEnabled: true,
        },
        {
          id: 1,
          title: '第一',
          imageUrl: 'https://oss.example/hero-1.jpg',
          sortOrder: 1,
          isEnabled: true,
        },
      ],
      teachers: [
        {
          id: 9,
          name: '林安然',
          intro: '剑桥语言学硕士',
          subjects: '雅思口语,剑桥硕士',
          avatarUrl: 'https://oss.example/teacher.jpg',
        },
      ],
    });

    const data = await fetchLanding();
    expect(data.heroImage).toBe('https://oss.example/hero-1.jpg');
    expect(data.teachers).toHaveLength(1);
    expect(data.teachers[0]).toMatchObject({
      name: '林安然',
      blurb: '剑桥语言学硕士',
      tags: ['雅思口语', '剑桥硕士'],
      image: 'https://oss.example/teacher.jpg',
    });
  });

  it('ignores disabled carousel even if it sorts first', async () => {
    mockedGet.mockResolvedValue({
      carousels: [
        {
          id: 1,
          title: '停用',
          imageUrl: 'https://oss.example/off.jpg',
          sortOrder: 0,
          isEnabled: false,
        },
        {
          id: 2,
          title: '生效',
          imageUrl: 'https://oss.example/on.jpg',
          sortOrder: 1,
          isEnabled: true,
        },
      ],
      teachers: [],
    });
    const data = await fetchLanding();
    expect(data.heroImage).toBe('https://oss.example/on.jpg');
  });

  it('falls back to local hero when carousel is empty', async () => {
    mockedGet.mockResolvedValue({ carousels: [], teachers: [] });
    const data = await fetchLanding();
    expect(data.heroImage).toContain('hero-ripple.jpg');
    expect(data.teachers.length).toBeGreaterThan(0);
  });

  it('maps the consult popup content from the home payload', async () => {
    mockedGet.mockResolvedValue({
      carousels: [],
      teachers: [],
      consult: {
        title: '扫码添加课程顾问',
        description: '备注「年级 + 目标方向」，1 个工作日内回复。',
        qrImageUrl: 'https://oss.example/consult-qr.png',
        wechatId: 'qhxh-edu',
      },
    });

    const data = await fetchLanding();
    expect(data.consult).toEqual({
      title: '扫码添加课程顾问',
      description: '备注「年级 + 目标方向」，1 个工作日内回复。',
      qrImageUrl: 'https://oss.example/consult-qr.png',
      wechatId: 'qhxh-edu',
    });
  });

  it('uses default consult copy when the payload has no consult block', async () => {
    mockedGet.mockResolvedValue({ carousels: [], teachers: [] });
    const data = await fetchLanding();
    expect(data.consult.title).toBe('扫码添加顾问微信');
    expect(data.consult.qrImageUrl).toBe('');
  });
});

describe('heroImageForView', () => {
  it('does not expose a hero src before the home query resolves', () => {
    expect(heroImageForView(undefined)).toBeUndefined();
  });

  it('uses the resolved carousel image once home data is available', () => {
    expect(heroImageForView({ heroImage: 'https://oss.example/hero-1.jpg' })).toBe(
      'https://oss.example/hero-1.jpg',
    );
  });
});
