export interface CourseDto {
  id: number;
  title: string;
  coverUrl?: string;
  description?: string;
  teacherId?: number;
  teacherName?: string;
  isPublic: boolean;
  createdAt: string;
}

export interface MaterialDto {
  id: number;
  title: string;
  fileUrl: string;
  fileType: 'pdf' | 'audio' | 'video' | 'image';
  size: number;
  downloadCount: number;
}

export interface CarouselDto {
  id: number;
  title: string;
  subtitle?: string;
  imageUrl: string;
  linkUrl?: string;
  buttonText?: string;
  sortOrder: number;
  isEnabled: boolean;
}

export interface TeacherDto {
  id: number;
  name: string;
  avatar?: string;
  title?: string;
  introduction?: string;
  subjects?: string[];
}

export interface ScoreBoardCaseDto {
  id: number;
  studentName: string;
  beforeScore: number;
  afterScore: number;
  examType: 'ielts' | 'alevel';
  subject?: string;
  testDate?: string;
  comment?: string;
  description?: string;
}

export interface TestimonialDto {
  id: number;
  nickname: string;
  avatar?: string;
  rating: number;
  content: string;
  courseName?: string;
}

export interface ScheduleDto {
  id: number;
  title: string;
  startTime: string;
  endTime: string;
  teacherId?: number;
  classId?: number;
  location?: string;
}
