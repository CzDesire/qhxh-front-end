import { useState, useRef } from 'react';
import { Button, Stack } from '@qhxh/ui';
import { Upload, X } from 'lucide-react';
import { apiClient } from '../../../lib/api';

interface ImageUploaderProps {
  value?: string;
  onChange: (url?: string) => void;
}

export function ImageUploader({ value, onChange }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file: File) => {
    setUploading(true);
    const form = new FormData();
    form.append('file', file);
    const res = await apiClient.post('/common/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    onChange(res.data.url);
    setUploading(false);
  };

  return (
    <Stack gap={2}>
      {value ? (
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <img
            src={value}
            alt="uploaded"
            style={{
              maxHeight: 192,
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-element)',
            }}
          />
          <button
            type="button"
            onClick={() => onChange(undefined)}
            style={{
              position: 'absolute',
              top: -8,
              right: -8,
              padding: 4,
              borderRadius: '50%',
              border: 'none',
              backgroundColor: 'var(--color-error)',
              color: '#fff',
              cursor: 'pointer',
              lineHeight: 0,
            }}
          >
            <X size={12} />
          </button>
        </div>
      ) : (
        <Button
          variant="secondary"
          type="button"
          onClick={() => inputRef.current?.click()}
          isDisabled={uploading}
          label={uploading ? 'Uploading...' : 'Photo / Upload'}
          icon={<Upload size={16} />}
        />
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
      />
    </Stack>
  );
}
