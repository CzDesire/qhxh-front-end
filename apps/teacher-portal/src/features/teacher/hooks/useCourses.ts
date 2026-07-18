import { useQuery } from '@tanstack/react-query';
import { fetchCoursePpt, fetchCourses } from '../api/teacherApi';

export function useCourses() {
  return useQuery({
    queryKey: ['teacher', 'courses'],
    queryFn: fetchCourses,
  });
}

export function useCoursePpt(courseId: number | undefined) {
  return useQuery({
    queryKey: ['teacher', 'courses', courseId, 'ppt'],
    queryFn: () => fetchCoursePpt(courseId!),
    enabled: Boolean(courseId),
  });
}
