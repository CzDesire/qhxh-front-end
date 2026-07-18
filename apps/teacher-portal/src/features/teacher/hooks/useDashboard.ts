import { useQuery } from '@tanstack/react-query';
import { fetchDashboard } from '../api/teacherApi';

export function useDashboard() {
  return useQuery({
    queryKey: ['teacher', 'dashboard'],
    queryFn: fetchDashboard,
  });
}
