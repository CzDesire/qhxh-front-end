import { useQuery } from '@tanstack/react-query';
import { fetchStudentProgress, fetchStudents } from '../api/teacherApi';

export function useStudents() {
  return useQuery({
    queryKey: ['teacher', 'students'],
    queryFn: fetchStudents,
  });
}

export function useStudentProgress(timeRange: string = '30d') {
  return useQuery({
    queryKey: ['teacher', 'students', 'progress', timeRange],
    queryFn: () => fetchStudentProgress(timeRange),
  });
}
