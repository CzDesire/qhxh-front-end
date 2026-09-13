import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createTeachResource,
  deleteTeachResource,
  fetchTeachResource,
  fetchTeachResources,
  updateTeachResource,
  uploadTeachFile,
  type TeachResourcePayload,
} from '../api/teachResourceApi';

export function useTeachResources(kind: 'lesson_plan' | 'material') {
  return useQuery({
    queryKey: ['teacher', 'teach-resources', kind],
    queryFn: () => fetchTeachResources(kind),
  });
}

export function useTeachResource(id: number | undefined) {
  return useQuery({
    queryKey: ['teacher', 'teach-resources', 'detail', id],
    queryFn: () => fetchTeachResource(id!),
    enabled: Boolean(id),
  });
}

export function useTeachResourceMutations(kind: 'lesson_plan' | 'material') {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['teacher', 'teach-resources'] });
  };
  return {
    upload: (file: File) => uploadTeachFile(file),
    create: useMutation({
      mutationFn: (payload: TeachResourcePayload) => createTeachResource({ ...payload, kind }),
      onSuccess: invalidate,
    }),
    update: useMutation({
      mutationFn: ({ id, payload }: { id: number; payload: Partial<TeachResourcePayload> }) =>
        updateTeachResource(id, payload),
      onSuccess: invalidate,
    }),
    remove: useMutation({
      mutationFn: (id: number) => deleteTeachResource(id),
      onSuccess: invalidate,
    }),
  };
}
