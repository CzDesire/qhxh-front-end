import { useQuery } from '@tanstack/react-query';

export interface TeacherDashboardStats {
  classCount: number;
  pendingGrading: number;
  homeworkSubmitRate: number;
  studentCount: number;
  classAverages: { name: string; value: number }[];
  wrongQuestionDistribution: { name: string; value: number }[];
  studentAbility: { subject: string; score: number; fullMark: number }[];
}

async function fetchTeacherDashboardStats(): Promise<TeacherDashboardStats> {
  // TODO: replace with real API call
  return {
    classCount: 4,
    pendingGrading: 12,
    homeworkSubmitRate: 86,
    studentCount: 128,
    classAverages: [
      { name: '雅思冲刺班', value: 7.2 },
      { name: 'A-Level 数学', value: 82 },
      { name: '听力专项', value: 7.5 },
      { name: '写作批改', value: 6.8 },
    ],
    wrongQuestionDistribution: [
      { name: '听力', value: 35 },
      { name: '阅读', value: 28 },
      { name: '写作', value: 22 },
      { name: '口语', value: 15 },
    ],
    studentAbility: [
      { subject: '听力', score: 85, fullMark: 100 },
      { subject: '阅读', score: 78, fullMark: 100 },
      { subject: '写作', score: 72, fullMark: 100 },
      { subject: '口语', score: 80, fullMark: 100 },
      { subject: '数学', score: 88, fullMark: 100 },
    ],
  };
}

export function useTeacherDashboardStats() {
  const { data, isLoading } = useQuery<TeacherDashboardStats>({
    queryKey: ['teacher', 'dashboard', 'stats'],
    queryFn: fetchTeacherDashboardStats,
  });

  return { stats: data, isLoading };
}
