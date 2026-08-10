import { useRef, useState } from 'react';
import { Button, Stack, Text } from '@qhxh/ui';
import { Camera, Upload, X } from 'lucide-react';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../utils/apiResult';

interface ImageUploaderProps {
  value?: string;
  onChange: (url?: string) => void;
  /** 大尺寸拖拽上传区 */
  variant?: 'button' | 'zone';
  accept?: string;
}

const MAX_RAW_BYTES = 20 * 1024 * 1024;

export function ImageUploader({
  value,
  onChange,
  variant = 'button',
  accept = 'image/jpeg,image/png,image/*',
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragover, setDragover] = useState(false);

  const handleFile = async (file: File) => {
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('仅支持 JPEG、PNG 等图片格式');
      return;
    }
    if (file.size > MAX_RAW_BYTES) {
      setError('图片过大，请压缩后重新上传（最大 20MB）');
      return;
    }

    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await apiClient.post('/resource/oss/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const data = unwrapApiData<{ url: string }>(res);
      onChange(data.url);
    } catch {
      setError('上传失败，请重试');
    } finally {
      setUploading(false);
    }
  };

  const input = (
    <input
      ref={inputRef}
      type="file"
      accept={accept}
      capture="environment"
      style={{ display: 'none' }}
      onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
    />
  );

  if (value) {
    return (
      <Stack gap={2}>
        <div className="alevel-preview" style={{ position: 'relative' }}>
          <img src={value} alt="已上传图片" />
          <button
            type="button"
            onClick={() => onChange(undefined)}
            aria-label="移除图片"
            style={{
              position: 'absolute',
              top: 10,
              right: 10,
              padding: 6,
              borderRadius: '50%',
              border: 'none',
              backgroundColor: 'var(--geist-red-700, #fc0035)',
              color: '#fff',
              cursor: 'pointer',
              lineHeight: 0,
            }}
          >
            <X size={14} />
          </button>
        </div>
        <Button
          variant="secondary"
          size="sm"
          label="重新上传"
          onClick={() => inputRef.current?.click()}
          isDisabled={uploading}
        />
        {input}
      </Stack>
    );
  }

  if (variant === 'zone') {
    return (
      <Stack gap={2}>
        <div
          className={`alevel-upload-zone${dragover ? ' dragover' : ''}`}
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragover(true);
          }}
          onDragLeave={() => setDragover(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragover(false);
            const file = e.dataTransfer.files?.[0];
            if (file) void handleFile(file);
          }}
        >
          <Camera size={40} color="#7d7d7d" />
          <Text type="label" weight="medium">
            {uploading ? '上传中…' : '拍照或拖拽图片到此处'}
          </Text>
          <div className="hint">
            支持 JPEG / PNG，建议光线充足、字迹清晰
            <br />
            原始文件 ≤ 20MB，上传前自动压缩
          </div>
          <Button
            variant="secondary"
            size="sm"
            label="选择本地图片"
            icon={<Upload size={14} />}
            isDisabled={uploading}
            onClick={(e) => {
              e.stopPropagation();
              inputRef.current?.click();
            }}
          />
        </div>
        {error && (
          <Text type="supporting" style={{ color: 'var(--geist-red-700, #fc0035)' }}>
            {error}
          </Text>
        )}
        {input}
      </Stack>
    );
  }

  return (
    <Stack gap={2}>
      <Button
        variant="secondary"
        type="button"
        onClick={() => inputRef.current?.click()}
        isDisabled={uploading}
        label={uploading ? '上传中…' : '拍照 / 上传'}
        icon={<Upload size={16} />}
      />
      {error && (
        <Text type="supporting" style={{ color: 'var(--geist-red-700, #fc0035)' }}>
          {error}
        </Text>
      )}
      {input}
    </Stack>
  );
}
