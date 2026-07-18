import { useQuery } from '@tanstack/react-query';

export interface AdminDashboardStats {
  userCount: number;
  todayActive: number;
  paidUserCount: number;
  membershipRate: number;
  weekIeltsPractice: number;
  weekAlevelPractice: number;
  weekPhotoCorrection: number;
  weekAiSessions: number;
  pendingManualReview: number;
  userGrowth: { name: string; value: number }[];
  ieltsDistribution: { name: string; value: number }[];
  alevelDistribution: { name: string; value: number }[];
  conversionFunnel: { name: string; value: number }[];
  moduleActivity: { name: string; value: number }[];
  recentUsers: { userId: number; userName: string; nickName?: string; createdAt: string }[];
  recentLogs: { id: number; action: string; operatorName: string; createdAt: string }[];
}

async function fetchDashboardStats(): Promise<AdminDashboardStats> {
  // TODO: 对接 GET /api/admin/stats/*
  return {
    userCount: 12580,
    todayActive: 1860,
    paidUserCount: 3420,
    membershipRate: 27.2,
    weekIeltsPractice: 8420,
    weekAlevelPractice: 2150,
    weekPhotoCorrection: 680,
    weekAiSessions: 1560,
    pendingManualReview: 23,
    userGrowth: [
      { name: '周一', value: 820 },
      { name: '周二', value: 1050 },
      { name: '周三', value: 980 },
      { name: '周四', value: 1320 },
      { name: '周五', value: 1580 },
      { name: '周六', value: 1920 },
      { name: '周日', value: 1680 },
    ],
    ieltsDistribution: [
      { name: '听力', value: 4200 },
      { name: '阅读', value: 3800 },
      { name: '写作', value: 2100 },
      { name: '口语', value: 1800 },
    ],
    alevelDistribution: [
      { name: '数学', value: 980 },
      { name: '物理', value: 520 },
      { name: '化学', value: 310 },
      { name: '生物', value: 180 },
      { name: '经济', value: 160 },
    ],
    conversionFunnel: [
      { name: '注册', value: 10000 },
      { name: '试做免费套', value: 6200 },
      { name: '触发解锁', value: 2800 },
      { name: '成为会员', value: 1200 },
    ],
    moduleActivity: [
      { name: '首页', value: 12000 },
      { name: '真题', value: 8400 },
      { name: '机经', value: 3600 },
      { name: '单词', value: 5200 },
      { name: 'AI', value: 2100 },
      { name: 'A-Level', value: 2800 },
    ],
    recentUsers: [
      { userId: 1002, userName: 'free_user', nickName: '访客甲', createdAt: '2026-07-15T08:20:00Z' },
      { userId: 1003, userName: 'new_stu', nickName: '小林', createdAt: '2026-07-15T07:10:00Z' },
    ],
    recentLogs: [
      { id: 1, action: '更新轮播图', operatorName: 'admin', createdAt: '2026-07-15T09:00:00Z' },
      {
        id: 2,
        action: '开通会员权益',
        operatorName: 'admin',
        createdAt: '2026-07-14T14:20:00Z',
      },
    ],
  };
}

export function useDashboardStats() {
  const { data, isLoading } = useQuery<AdminDashboardStats>({
    queryKey: ['admin', 'dashboard', 'stats'],
    queryFn: fetchDashboardStats,
  });

  return { stats: data, isLoading };
}
