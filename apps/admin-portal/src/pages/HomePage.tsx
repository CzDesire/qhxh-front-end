import { Button, Stack, Text } from '@qhxh/ui';
import { useAuth } from '@qhxh/auth';

export default function HomePage() {
  const { logout } = useAuth();
  return (
    <Stack gap={4} padding={8}>
      <Text type="display-2" as="h1">
        管理后台首页
      </Text>
      <Text type="supporting">登录成功，后续接入管理后台模块。</Text>
      <Button label="退出登录" variant="ghost" onClick={logout} />
    </Stack>
  );
}
