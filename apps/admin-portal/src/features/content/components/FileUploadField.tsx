import { useId, useRef, useState } from 'react';
import { Button, ProgressBar, Stack, Text } from '@qhxh/ui';
import { FileUp, Trash2, Upload } from 'lucide-react';
import { uploadOssFile } from '../api/ossUpload';

const DEFAULT_MAX_BYTES = 100 * 1024 * 1024;

export interface FileUploadMeta {
  fileName?: string;
  size?: number;
  file?: File;
  ossId?: string;
}

export interface FileUploadFieldProps {
  label: string;
  value?: string | null;
  onChange: (url: string, meta?: FileUploadMeta) => void;
  hint?: string;
  isRequired?: boolean;
  accept?: string;
  isDisabled?: boolean;
  /** 默认 100MB；录播视频可提到 5GB（超过 32MB 走 OSS 分片直传） */
  maxBytes?: number;
  onUploadingChange?: (uploading: boolean) => void;
}

/**
 * 通用文件上传（OSS）。用于教辅资料等非纯图片场景。
 */
export function FileUploadField({
  label,
  value,
  onChange,
  hint,
  isRequired,
  accept,
  isDisabled,
  maxBytes = DEFAULT_MAX_BYTES,
  onUploadingChange,
}: FileUploadFieldProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const hasFile = Boolean(value);

  const setBusy = (busy: boolean) => {
    setUploading(busy);
    onUploadingChange?.(busy);
  };

  const handleFile = async (file: File) => {
    setError(null);
    if (accept && !fileMatchesAccept(file, accept)) {
      setError('文件类型不符合要求');
      return;
    }
    if (file.size > maxBytes) {
      setError(`文件过大，请压缩后重试（最大 ${formatMaxBytes(maxBytes)}）`);
      return;
    }

    setProgress(0);
    setBusy(true);
    try {
      const result = await uploadOssFile(file, { onProgress: setProgress });
      setFileName(result.fileName || file.name);
      setProgress(100);
      onChange(result.url, {
        fileName: result.fileName || file.name,
        size: file.size,
        file,
        ossId: result.ossId,
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : '上传失败，请重试';
      setError(msg || '上传失败，请重试');
    } finally {
      setBusy(false);
    }
  };

  const openPicker = () => {
    if (isDisabled || uploading) return;
    inputRef.current?.click();
  };

  const clear = () => {
    setError(null);
    setFileName(null);
    onChange('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const displayName = fileName || (hasFile ? shortUrl(value!) : null);

  return (
    <Stack gap={2}>
      <label htmlFor={inputId} style={{ display: 'block' }}>
        <Text type="label">
          {label}
          {isRequired ? (
            <span style={{ color: 'var(--geist-red-700, #fc0035)', marginLeft: 4 }}>*</span>
          ) : null}
        </Text>
      </label>

      <Stack
        direction="horizontal"
        gap={3}
        vAlign="center"
        style={{
          padding: 12,
          border: '1px dashed var(--geist-gray-300, #d4d4d4)',
          borderRadius: 8,
          background: 'var(--geist-gray-50, #fafafa)',
        }}
      >
        <FileUp size={20} color="var(--geist-gray-500, #737373)" />
        <Stack gap={1} style={{ flex: 1, minWidth: 0 }}>
          <Text type="supporting" style={{ wordBreak: 'break-all' }}>
            {uploading
              ? `上传中… ${progress}%`
              : displayName
                ? displayName
                : '尚未选择文件，点击下方按钮上传'}
          </Text>
          {uploading ? <ProgressBar value={progress} max={100} showLabel={false} /> : null}
        </Stack>
      </Stack>

      <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          label={uploading ? '上传中…' : hasFile ? '重新上传' : '选择文件'}
          icon={<Upload size={14} />}
          isDisabled={isDisabled || uploading}
          isLoading={uploading}
          onClick={openPicker}
        />
        {hasFile ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            label="移除"
            icon={<Trash2 size={14} />}
            isDisabled={isDisabled || uploading}
            onClick={clear}
          />
        ) : null}
      </Stack>

      {hint ? (
        <Text type="supporting" style={{ color: 'var(--geist-gray-500, #737373)' }}>
          {hint}
        </Text>
      ) : null}
      {error ? (
        <Text type="supporting" style={{ color: 'var(--geist-red-700, #fc0035)' }}>
          {error}
        </Text>
      ) : null}

      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept={accept}
        style={{ display: 'none' }}
        disabled={isDisabled || uploading}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />
    </Stack>
  );
}

export function formatMaxBytes(maxBytes: number): string {
  if (maxBytes >= 1024 * 1024 * 1024) {
    const gb = maxBytes / (1024 * 1024 * 1024);
    return Number.isInteger(gb) ? `${gb}GB` : `${gb.toFixed(1)}GB`;
  }
  if (maxBytes >= 1024 * 1024) {
    return `${Math.round(maxBytes / (1024 * 1024))}MB`;
  }
  return `${Math.max(1, Math.round(maxBytes / 1024))}KB`;
}

function fileMatchesAccept(file: File, accept: string): boolean {
  const rules = accept
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (rules.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = (file.type || '').toLowerCase();
  return rules.some((rule) => {
    if (rule.startsWith('.')) return name.endsWith(rule);
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
    return type === rule || name.endsWith(`.${rule.replace(/^\./, '')}`);
  });
}

function shortUrl(url: string): string {
  try {
    const u = new URL(url);
    const path = u.pathname.split('/').filter(Boolean).pop() || url;
    return path.length > 48 ? `${path.slice(0, 45)}…` : path;
  } catch {
    return url.length > 48 ? `${url.slice(0, 45)}…` : url;
  }
}
