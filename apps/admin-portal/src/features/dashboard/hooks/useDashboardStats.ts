import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';

export type DashboardPoint = { name: string; value: number };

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
  userGrowth: DashboardPoint[];
  ieltsDistribution: DashboardPoint[];
  alevelDistribution: DashboardPoint[];
  conversionFunnel: DashboardPoint[];
  moduleActivity: DashboardPoint[];
  recentUsers: { userId: number; userName: string; nickName?: string; createdAt: string }[];
  recentLogs: { id: number; action: string; operatorName: string; createdAt: string }[];
}

export const DASHBOARD_STATS_PATH = '/api/v1/admin/dashboard/stats';

/** 实时聚合后端业务表；看板不再使用任何前端 mock 数据。 */
export async function fetchDashboardStats(): Promise<AdminDashboardStats> {
  return (await apiClient.get(DASHBOARD_STATS_PATH)) as AdminDashboardStats;
}

export function useDashboardStats() {
  const { data, isLoading, isError, error, refetch } = useQuery<AdminDashboardStats>({
    queryKey: ['admin', 'dashboard', 'stats'],
    queryFn: fetchDashboardStats,
  });

  return { stats: data, isLoading, isError, error, refetch };
}
