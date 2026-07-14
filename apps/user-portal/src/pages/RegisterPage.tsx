import { Link } from 'react-router-dom';
import { Button, Card, Heading, Text } from '@qhxh/ui';

export default function RegisterPage() {
  return (
    <Card
      padding={6}
      maxWidth={384}
      style={{ width: '100%', textAlign: 'center', boxShadow: 'var(--shadow-high)' }}
    >
      <Heading level={1}>创建账号</Heading>
      <Text
        type="body"
        color="secondary"
        style={{ marginTop: 'var(--spacing-4)', marginBottom: 'var(--spacing-6)' }}
      >
        注册功能即将上线，敬请期待。
      </Text>
      <Link to="/login" style={{ textDecoration: 'none' }}>
        <Button variant="ghost" label="已有账号？去登录" style={{ width: '100%' }} />
      </Link>
    </Card>
  );
}
