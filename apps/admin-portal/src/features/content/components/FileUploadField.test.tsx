import type { ReactNode } from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { FileUploadField, formatMaxBytes } from './FileUploadField';
import { uploadOssFile } from '../api/ossUpload';

vi.mock('../api/ossUpload', () => ({
  uploadOssFile: vi.fn(),
}));

vi.mock('@qhxh/ui', () => ({
  Button: ({
    label,
    onClick,
    isDisabled,
    type = 'button',
  }: {
    label: string;
    onClick?: (e: { stopPropagation: () => void }) => void;
    isDisabled?: boolean;
    type?: 'button' | 'submit';
  }) => (
    <button type={type} onClick={onClick} disabled={isDisabled}>
      {label}
    </button>
  ),
  Stack: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Text: ({ children }: { children?: ReactNode }) => <span>{children}</span>,
  ProgressBar: () => <div role="progressbar" />,
}));

const mockedUpload = vi.mocked(uploadOssFile);

function makeFile(name: string, type: string, contents = 'video-bytes') {
  return new File([contents], name, { type });
}

describe('FileUploadField', () => {
  beforeEach(() => {
    mockedUpload.mockReset();
  });

  it('rejects files that do not match accept', async () => {
    const onChange = vi.fn();
    render(
      <FileUploadField label="录播视频" value="" onChange={onChange} accept="video/mp4,.mp4" />,
    );

    fireEvent.change(screen.getByLabelText('录播视频'), {
      target: { files: [makeFile('notes.pdf', 'application/pdf')] },
    });

    expect(await screen.findByText('文件类型不符合要求')).toBeInTheDocument();
    expect(mockedUpload).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('rejects oversized files', async () => {
    const onChange = vi.fn();
    render(
      <FileUploadField
        label="录播视频"
        value=""
        onChange={onChange}
        accept="video/mp4,.mp4"
        maxBytes={8}
      />,
    );

    fireEvent.change(screen.getByLabelText('录播视频'), {
      target: { files: [makeFile('lesson.mp4', 'video/mp4', 'longer-than-limit')] },
    });

    expect(await screen.findByText(/文件过大/)).toBeInTheDocument();
    expect(mockedUpload).not.toHaveBeenCalled();
  });

  it('formats the 5GB course-video cap in the error', async () => {
    expect(formatMaxBytes(5 * 1024 * 1024 * 1024)).toBe('5GB');
    const onChange = vi.fn();
    const huge = makeFile('lesson.mp4', 'video/mp4');
    Object.defineProperty(huge, 'size', { value: 5 * 1024 * 1024 * 1024 + 1 });
    render(
      <FileUploadField
        label="录播视频"
        value=""
        onChange={onChange}
        accept="video/mp4,.mp4"
        maxBytes={5 * 1024 * 1024 * 1024}
      />,
    );

    fireEvent.change(screen.getByLabelText('录播视频'), {
      target: { files: [huge] },
    });

    expect(await screen.findByText(/最大 5GB/)).toBeInTheDocument();
    expect(mockedUpload).not.toHaveBeenCalled();
  });

  it('uploads to OSS and returns a stable url', async () => {
    mockedUpload.mockResolvedValue({
      url: 'https://qhxhdemo.oss-cn-beijing.aliyuncs.com/course/lesson.mp4',
      fileName: 'lesson.mp4',
    });
    const onChange = vi.fn();
    render(
      <FileUploadField label="录播视频" value="" onChange={onChange} accept="video/mp4,.mp4" />,
    );

    fireEvent.change(screen.getByLabelText('录播视频'), {
      target: { files: [makeFile('lesson.mp4', 'video/mp4')] },
    });

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith(
        'https://qhxhdemo.oss-cn-beijing.aliyuncs.com/course/lesson.mp4',
        expect.objectContaining({ fileName: 'lesson.mp4' }),
      );
    });
    expect(mockedUpload).toHaveBeenCalledTimes(1);
  });
});
