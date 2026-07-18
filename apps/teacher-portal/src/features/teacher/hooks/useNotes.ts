import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchAllNotes, fetchNoteById, removeNote, saveNote } from '../api/teacherApi';

export function useNotes() {
  return useQuery({
    queryKey: ['teacher', 'notes'],
    queryFn: fetchAllNotes,
  });
}

export function useNoteDetail(id: number | undefined) {
  return useQuery({
    queryKey: ['teacher', 'notes', id],
    queryFn: () => fetchNoteById(id!),
    enabled: Boolean(id),
  });
}

export function useNoteMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['teacher', 'notes'] });

  const save = useMutation({
    mutationFn: (payload: { id?: number; courseId: number; title: string; content: string }) =>
      saveNote(payload),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: number) => removeNote(id),
    onSuccess: invalidate,
  });

  return { save, remove };
}
