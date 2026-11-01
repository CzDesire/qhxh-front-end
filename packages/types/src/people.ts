import type { HoursPackageDto, MembershipDto } from './domain';

/** 管理端教师主数据 */
export interface TeacherAdminDto {
  userId: number;
  profileId: number;
  /** 兼容表格 id（= userId） */
  id: number;
  userName: string;
  nickName?: string;
  displayName: string;
  title?: string;
  avatar?: string;
  avatarUrl?: string;
  intro?: string;
  subjects?: string[];
  employeeNo?: string;
  showOnHome: boolean;
  status: 'active' | 'inactive';
  phonenumber?: string;
  email?: string;
  accountStatus?: string;
  sortOrder: number;
  studentCount?: number;
  remark?: string;
  createdAt?: string;
  updatedAt?: string;
}

/** 管理端学员主数据 */
export interface StudentAdminDto {
  userId: number;
  profileId: number;
  id: number;
  userName: string;
  nickName?: string;
  realName?: string;
  displayName?: string;
  avatar?: string;
  avatarUrl?: string;
  targetExam?: string;
  targetScore?: string;
  subjects?: string[];
  sourceChannel?: string;
  studentNo?: string;
  advisorRemark?: string;
  status: 'active' | 'inactive' | 'graduated';
  enrolledAt?: string;
  phonenumber?: string;
  email?: string;
  accountStatus?: string;
  teacherCount?: number;
  membership?: MembershipDto;
  memberships?: MembershipDto[];
  hours?: { remainingHours?: number; totalHours?: number };
  hoursPackages?: HoursPackageDto[];
  remark?: string;
  createdAt?: string;
  updatedAt?: string;
}

/** 师生绑定 */
export interface TeacherStudentBindingDto {
  id: number;
  teacherId: number;
  teacherName?: string;
  studentId: number;
  studentName?: string;
  relationType: 'primary' | 'assistant';
  subjects?: string[];
  status: 'active' | 'paused' | 'ended';
  startAt?: string;
  endAt?: string;
  remark?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TeacherCreatePayload {
  userName: string;
  password: string;
  displayName?: string;
  title?: string;
  avatarUrl?: string;
  intro?: string;
  subjects?: string[] | string;
  employeeNo?: string;
  sortOrder?: number;
  showOnHome?: boolean;
  phonenumber?: string;
  email?: string;
  remark?: string;
}

export interface StudentCreatePayload {
  userName: string;
  password: string;
  realName?: string;
  displayName?: string;
  targetExam?: string;
  targetScore?: string;
  subjects?: string[] | string;
  sourceChannel?: string;
  studentNo?: string;
  advisorRemark?: string;
  phonenumber?: string;
  email?: string;
  teacherId?: number;
  relationType?: 'primary' | 'assistant';
  remark?: string;
}

/** 管理端教师注册申请 */
export interface TeacherApplicationDto {
  id: number;
  phone: string;
  realName: string;
  subjects: string[];
  title?: string;
  intro?: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectReason?: string;
  submittedAt?: string;
  reviewedAt?: string;
  reviewedByName?: string;
  approvedUserId?: string | null;
  approvedUserName?: string | null;
  existingUserAccount?: boolean;
}

export interface TeacherApplicationUpdatePayload {
  realName?: string;
  subjects?: string[];
  title?: string;
  intro?: string;
}

export interface TeacherApplicationApproveResult {
  applicationId: number;
  userId: string;
  userName: string;
  teacherProfileId?: number;
}
