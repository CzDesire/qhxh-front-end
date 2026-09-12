import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { StatusStepper } from './status-stepper';

const STEPS = [
  { key: 'a', label: '已交卷' },
  { key: 'b', label: '处理中' },
  { key: 'c', label: '已有答案' },
];

afterEach(() => cleanup());

describe('StatusStepper', () => {
  it('marks the current step', () => {
    render(<StatusStepper steps={STEPS} currentIndex={1} />);
    expect(screen.getByText('处理中').getAttribute('aria-current')).toBe('step');
    expect(screen.getByText('已交卷').getAttribute('aria-current')).toBeNull();
  });

  it('renders cancelled label instead of steps', () => {
    render(<StatusStepper steps={STEPS} currentIndex={0} cancelled cancelledLabel="已取消" />);
    expect(screen.getByText('已取消')).toBeTruthy();
    expect(screen.queryByText('已交卷')).toBeNull();
  });
});
