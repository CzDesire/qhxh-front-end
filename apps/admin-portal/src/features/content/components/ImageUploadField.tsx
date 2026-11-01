import { useId, useRef, useState, type CSSProperties } from 'react';
import { Button, Stack, Text } from '@qhxh/ui';
import { ImagePlus, Trash2, Upload } from 'lucide-react';
import { uploadOssFile } from '../api/ossUpload';
import { useSignedImageUrl } from '../hooks/useSignedImageUrl';

const MAX_BYTES = 20 * 1024 * 1024;
const DEFAULT_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,image/*';

export interface ImageUploadFieldProps {
  label: string;
  value?: string | null;
  onChange: (url: string) => void;
  /** 展示用提示，如「建议 16:9」 */
  hint?: string;
  isRequired?: boolean;
  /** 预览样式：方形头像 / 微信号二维码 / 宽封面 */
  variant?: 'avatar' | 'cover' | 'banner' | 'portrait' | 'square';
  accept?: string;
  isDisabled?: boolean;
}

export function ImageUploadField({
  label,
  value,
  onChange,
  hint,
  isRequired,
  variant = 'cover',
  accept = DEFAULT_ACCEPT,
  isDisabled,
}: ImageUploadFieldProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragover, setDragover] = useState(false);

  const previewStyle = previewBoxStyle(variant);
  const previewSrc = useSignedImageUrl(value);
  const hasImage = Boolean(previewSrc || value);

  const handleFile = async (file: File) => {
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('仅支持图片文件（JPEG / PNG / WebP 等）');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('图片过大，请压缩后重试（最大 20MB）');
      return;
    }

    setUploading(true);
    try {
      const result = await uploadOssFile(file);
      onChange(result.url);
    } catch (e) {
      const msg = e instanceof Error ? e.message : '上传失败，请重试';
      setError(msg || '上传失败，请重试');
    } finally {
      setUploading(false);
    }
  };

  const openPicker = () => {
    if (isDisabled || uploading) return;
    inputRef.current?.click();
  };

  const clear = () => {
    setError(null);
    onChange('');
    if (inputRef.current) inputRef.current.value = '';
  };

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

      <div
        role="button"
        tabIndex={isDisabled ? -1 : 0}
        aria-label={hasImage ? `${label}，点击重新上传` : `${label}，点击或拖拽上传`}
        onClick={openPicker}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openPicker();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!isDisabled) setDragover(true);
        }}
        onDragLeave={() => setDragover(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragover(false);
          if (isDisabled || uploading) return;
          const file = e.dataTransfer.files?.[0];
          if (file) void handleFile(file);
        }}
        style={{
          ...previewStyle,
          position: 'relative',
          border: dragover
            ? '1.5px dashed var(--geist-blue-700, #006bff)'
            : '1px dashed var(--geist-gray-300, #d4d4d4)',
          borderRadius: variant === 'avatar' ? '50%' : 8,
          background: 'var(--geist-gray-50, #fafafa)',
          overflow: 'hidden',
          cursor: isDisabled ? 'not-allowed' : 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: isDisabled ? 0.6 : 1,
          transition: 'border-color 0.15s ease',
        }}
      >
        {hasImage ? (
          <img
            src={previewSrc || value!}
            alt={label}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
              pointerEvents: 'none',
            }}
          />
        ) : (
          <Stack gap={1} hAlign="center" style={{ padding: 12, textAlign: 'center' }}>
            <ImagePlus size={28} color="var(--geist-gray-500, #737373)" />
            <Text type="supporting" style={{ color: 'var(--geist-gray-600, #525252)' }}>
              {uploading ? '上传中…' : '点击或拖拽上传图片'}
            </Text>
          </Stack>
        )}
      </div>

      <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          label={uploading ? '上传中…' : hasImage ? '重新上传' : '选择图片'}
          icon={<Upload size={14} />}
          isDisabled={isDisabled || uploading}
          isLoading={uploading}
          onClick={(e) => {
            e.stopPropagation();
            openPicker();
          }}
        />
        {hasImage ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            label="移除"
            icon={<Trash2 size={14} />}
            isDisabled={isDisabled || uploading}
            onClick={(e) => {
              e.stopPropagation();
              clear();
            }}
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

function previewBoxStyle(variant: NonNullable<ImageUploadFieldProps['variant']>): CSSProperties {
  switch (variant) {
    case 'avatar':
      return { width: 96, height: 96 };
    case 'portrait':
      return { width: 168, height: 224 };
    case 'square':
      return { width: 200, height: 200 };
    case 'banner':
      return { width: '100%', maxWidth: 480, height: 160, aspectRatio: '16 / 9' };
    case 'cover':
    default:
      return { width: '100%', maxWidth: 280, height: 160 };
  }
}
