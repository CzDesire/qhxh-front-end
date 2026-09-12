import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FileDropzone } from './file-dropzone';

afterEach(() => cleanup());

describe('FileDropzone', () => {
  it('opens the file picker on click and reports files', () => {
    const onFiles = vi.fn();
    render(<FileDropzone onFiles={onFiles} hint="最多 10 个" />);
    expect(screen.getByText('最多 10 个')).toBeTruthy();
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['x'], 'a.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [file] } });
    expect(onFiles).toHaveBeenCalledTimes(1);
  });

  it('does not accept files when disabled', () => {
    const onFiles = vi.fn();
    render(<FileDropzone onFiles={onFiles} disabled />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input.disabled).toBe(true);
    fireEvent.change(input, {
      target: { files: [new File(['x'], 'a.pdf', { type: 'application/pdf' })] },
    });
    expect(onFiles).not.toHaveBeenCalled();
  });
});
