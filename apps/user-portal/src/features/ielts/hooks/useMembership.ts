import { useAuth, usePermission } from '@qhxh/auth';
import { featureFlags } from '@qhxh/config';

/**
 * 付费能力判断。
 * - 第一阶段 `enablePaidGate=false` 时：已登录即放行（仍保留权限位判断代码路径）
 * - 第二阶段开启付费门控后：需 `ielts:practice:start` 或超级权限
 * - 未登录视为 free，触发登录/开通引导
 */
export function useMembership() {
  const { isAuthenticated } = useAuth();
  const practice = usePermission('ielts:practice:start');
  const superPerm = usePermission('*:*:*');
  const hasPaidPermission = practice.hasPermission || superPerm.hasPermission;
  // 付费门控关闭时默认放行；开启后严格按权限
  const isPaid = !featureFlags.enablePaidGate || hasPaidPermission;

  return {
    isAuthenticated,
    isPaid,
    canPractice: isAuthenticated && isPaid,
  };
}
