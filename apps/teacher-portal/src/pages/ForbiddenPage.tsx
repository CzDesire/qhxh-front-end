import { useNavigate } from 'react-router-dom';
import { Button, EmptyState, Stack } from '@qhxh/ui';
import { useAuth } from '@qhxh/auth';

export default function ForbiddenPage() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  return (
    <Stack gap={4} padding={8} vAlign="center" style={{ minHeight: '60vh' }}>
      <EmptyState
        title="无权访问"
        description="请使用教师账号登录教师端。学生请前往用户端。"
      />
      <Stack direction="horizontal" gap={3}>
        <Button
          label="重新登录"
          onClick={async () => {
            await logout();
            navigate('/login', { replace: true });
          }}
        />
      </Stack>
    </Stack>
  );
}
