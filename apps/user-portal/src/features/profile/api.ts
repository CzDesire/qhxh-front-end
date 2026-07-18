import { apiPut } from '@qhxh/api';
import {
  changeDemoPassword,
  isDemoSessionActive,
  updateDemoUser,
} from '@qhxh/auth';
import type { UserDto } from '@qhxh/types';

export type UpdateProfilePayload = {
  nickName?: string;
  email?: string;
  phonenumber?: string;
  avatar?: string;
};

export type ChangePasswordPayload = {
  oldPassword: string;
  newPassword: string;
};

export function updateProfile(payload: UpdateProfilePayload) {
  if (isDemoSessionActive()) {
    return Promise.resolve(updateDemoUser(payload));
  }
  return apiPut<UserDto>('/users/me', payload);
}

export function changePassword(payload: ChangePasswordPayload) {
  if (isDemoSessionActive()) {
    changeDemoPassword(payload.oldPassword, payload.newPassword);
    return Promise.resolve();
  }
  return apiPut<void>('/users/me/password', payload);
}
