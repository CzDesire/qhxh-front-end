export type UserRole = 'guest' | 'user' | 'paid_user' | 'teacher' | 'admin';

export interface Permission {
  name: string;
  value: string;
}
