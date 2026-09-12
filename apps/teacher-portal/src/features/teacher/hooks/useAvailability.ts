import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { TeacherAvailExceptionDto, TeacherAvailRuleDto } from '@qhxh/types';
import {
  addAvailabilityRule,
  clearAvailabilityDay,
  createAvailabilityException,
  deleteAvailabilityException,
  deleteAvailabilityRule,
  fetchAvailability,
  fetchAvailabilityPreview,
  saveAvailabilityDay,
  saveAvailabilityRules,
} from '../api/teacherApi';

export function useAvailability(params?: { from?: string; to?: string }) {
  return useQuery({
    queryKey: ['teacher', 'availability', params],
    queryFn: () => fetchAvailability(params),
  });
}

export function useAvailabilityPreview(params?: { from?: string; to?: string }) {
  return useQuery({
    queryKey: ['teacher', 'availability', 'preview', params],
    queryFn: () => fetchAvailabilityPreview(params),
  });
}

export function useAvailabilityMutations() {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['teacher', 'availability'] });
    qc.invalidateQueries({ queryKey: ['teacher', 'schedule'] });
  };

  const saveRules = useMutation({
    mutationFn: (rules: TeacherAvailRuleDto[]) => saveAvailabilityRules(rules),
    onSuccess: invalidate,
  });

  const addRule = useMutation({
    mutationFn: (rule: Pick<TeacherAvailRuleDto, 'weekday' | 'startTod' | 'endTod'>) =>
      addAvailabilityRule(rule),
    onSuccess: invalidate,
  });

  const removeRule = useMutation({
    mutationFn: (id: number) => deleteAvailabilityRule(id),
    onSuccess: invalidate,
  });

  const saveDay = useMutation({
    mutationFn: (payload: { date: string; windows: { startTod: string; endTod: string }[] }) =>
      saveAvailabilityDay(payload.date, payload.windows),
    onSuccess: invalidate,
  });

  const saveDays = useMutation({
    mutationFn: async (
      days: { date: string; windows: { startTod: string; endTod: string }[] }[],
    ) => {
      for (const day of days) {
        await saveAvailabilityDay(day.date, day.windows);
      }
    },
    onSuccess: invalidate,
  });

  const clearDay = useMutation({
    mutationFn: (date: string) => clearAvailabilityDay(date),
    onSuccess: invalidate,
  });

  const clearDays = useMutation({
    mutationFn: async (dates: string[]) => {
      for (const date of dates) {
        await clearAvailabilityDay(date);
      }
    },
    onSuccess: invalidate,
  });

  const addException = useMutation({
    mutationFn: (payload: Omit<TeacherAvailExceptionDto, 'id'>) =>
      createAvailabilityException(payload),
    onSuccess: invalidate,
  });

  const removeException = useMutation({
    mutationFn: (id: number) => deleteAvailabilityException(id),
    onSuccess: invalidate,
  });

  return {
    saveRules,
    addRule,
    removeRule,
    saveDay,
    saveDays,
    clearDay,
    clearDays,
    addException,
    removeException,
  };
}
