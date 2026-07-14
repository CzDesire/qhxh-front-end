import { MessageCircle } from 'lucide-react';
import { Button } from '@qhxh/ui';

export function FloatingConsultButton() {
  return (
    <Button
      id="floating-consult"
      type="button"
      label="咨询"
      icon={<MessageCircle size={20} />}
      size="lg"
      style={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 40,
        borderRadius: 9999,
        boxShadow: 'var(--shadow-high)',
      }}
    />
  );
}
