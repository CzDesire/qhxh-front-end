import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';

export function useHomeData() {
  const carousel = useQuery({
    queryKey: ['home', 'carousel'],
    queryFn: () => apiClient.get('/home/carousel').then((r) => r.data),
  });
  const teachers = useQuery({
    queryKey: ['home', 'teachers'],
    queryFn: () => apiClient.get('/home/teachers').then((r) => r.data),
  });
  const scoreBoard = useQuery({
    queryKey: ['home', 'scoreBoard'],
    queryFn: () => apiClient.get('/home/scoreBoard').then((r) => r.data),
  });
  const courses = useQuery({
    queryKey: ['home', 'courses'],
    queryFn: () => apiClient.get('/home/courses').then((r) => r.data),
  });

  return { carousel, teachers, scoreBoard, courses };
}
