import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AttachmentRow } from './attachment-row';

afterEach(() => cleanup());

describe('AttachmentRow', () => {
  it('renders name, meta, and action', () => {
    const onAction = vi.fn();
    render(
      <AttachmentRow fileName="paper.pdf" meta="1.2 MB" actionLabel="移除" onAction={onAction} />,
    );
    expect(screen.getByText('paper.pdf')).toBeTruthy();
    expect(screen.getByText('1.2 MB')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '移除' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
