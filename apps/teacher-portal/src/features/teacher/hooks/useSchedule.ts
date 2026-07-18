import { useQuery } from '@tanstack/react-query';
import { fetchScheduleById, fetchSchedules } from '../api/teacherApi';

export function useScheduleList(params?: { from?: string; to?: string; status?: string }) {
  return useQuery({
    queryKey: ['teacher', 'schedule', params],
    queryFn: () => fetchSchedules(params),
  });
}

export function useScheduleDetail(id: number | undefined) {
  return useQuery({
    queryKey: ['teacher', 'schedule', id],
    queryFn: () => fetchScheduleById(id!),
    enabled: Boolean(id),
  });
}
