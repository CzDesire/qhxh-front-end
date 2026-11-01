import { useAuth } from '@qhxh/auth';
import { BrandLogo, Button, TopNav } from '@qhxh/ui';
import { TopNavHeading } from '@astryxdesign/core';
import { LogOut } from 'lucide-react';
import { RouterLink } from '../components/RouterLink';

export function Header() {
  const { logout } = useAuth();

  return (
    <TopNav
      label="教师端导航"
      heading={
        <TopNavHeading
          logo={<BrandLogo size={28} />}
          heading="启汇曦和 · 教师端"
          headingHref="/"
          as={RouterLink}
        />
      }
      endContent={
        <Button
          label="退出登录"
          variant="ghost"
          size="sm"
          icon={<LogOut size={16} />}
          onClick={logout}
        />
      }
    />
  );
}
