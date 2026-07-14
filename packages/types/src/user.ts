import { UserRole } from './roles';

export interface UserDto {
  userId: number;
  userName: string;
  nickName?: string;
  email?: string;
  phonenumber?: string;
  avatar?: string;
  roles: UserRole[];
  permissions: string[];
}
