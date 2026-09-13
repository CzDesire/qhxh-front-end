import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  downloadTeachResourceFile,
  fetchMyClassMaterials,
  fetchMyHomework,
  fetchMyHomeworks,
  fetchMyLessonPlans,
  fetchMySchedule,
  fetchMyTeachResource,
  submitHomework,
  uploadHomeworkFile,
} from './api';

export function useMySchedule() {
  return useQuery({
    queryKey: ['me', 'schedule'],
    queryFn: fetchMySchedule,
  });
}

export function useMyLessonPlans() {
  return useQuery({
    queryKey: ['me', 'lesson-plans'],
    queryFn: fetchMyLessonPlans,
  });
}

export function useMyClassMaterials() {
  return useQuery({
    queryKey: ['me', 'class-materials'],
    queryFn: fetchMyClassMaterials,
  });
}

export function useMyTeachResource(id: number | undefined) {
  return useQuery({
    queryKey: ['me', 'teach-resources', id],
    queryFn: () => fetchMyTeachResource(id!),
    enabled: Boolean(id),
  });
}

export function useMyHomeworks() {
  return useQuery({
    queryKey: ['me', 'homeworks'],
    queryFn: fetchMyHomeworks,
  });
}

export function useMyHomework(id: number | undefined) {
  return useQuery({
    queryKey: ['me', 'homeworks', id],
    queryFn: () => fetchMyHomework(id!),
    enabled: Boolean(id),
  });
}

export function useHomeworkSubmit(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { content?: string; file?: File | null }) => {
      let fileId: string | undefined;
      if (payload.file) {
        const uploaded = await uploadHomeworkFile(payload.file);
        fileId = uploaded.ossId;
      }
      return submitHomework(id, { content: payload.content, fileId });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['me', 'homeworks'] });
    },
  });
}

export function useResourceDownload() {
  return useMutation({
    mutationFn: async ({ resourceId, fileId }: { resourceId: number; fileId: number }) => {
      const d = await downloadTeachResourceFile(resourceId, fileId);
      window.open(d.fileUrl, '_blank', 'noopener,noreferrer');
      return d;
    },
  });
}
