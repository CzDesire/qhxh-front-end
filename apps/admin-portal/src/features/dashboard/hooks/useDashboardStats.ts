import { useQuery } from '@tanstack/react-query';

export interface AdminDashboardStats {
  userCount: number;
  todayPractice: number;
  aiGradingCount: number;
  paidUserCount: number;
  userGrowth: { name: string; value: number }[];
  moduleDistribution: { name: string; value: number }[];
}

async function fetchDashboardStats(): Promise<AdminDashboardStats> {
  // TODO: replace with real API call
  return {
    userCount: 12580,
    todayPractice: 3420,
    aiGradingCount: 1280,
    paidUserCount: 3420,
    userGrowth: [
      { name: '1月', value: 820 },
      { name: '2月', value: 1050 },
      { name: '3月', value: 1300 },
      { name: '4月', value: 1580 },
      { name: '5月', value: 1920 },
      { name: '6月', value: 2380 },
    ],
    moduleDistribution: [
      { name: '听力', value: 420 },
      { name: '阅读', value: 380 },
      { name: '写作', value: 310 },
      { name: '口语', value: 260 },
      { name: 'A-Level', value: 210 },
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
