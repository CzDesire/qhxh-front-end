import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';

interface FileDropzoneProps {
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  uploading?: boolean;
  label?: string;
  hint?: string;
  onFiles: (files: FileList) => void;
  children?: React.ReactNode;
}

export function FileDropzone({
  accept,
  multiple = true,
  disabled = false,
  uploading = false,
  label = '把文件拖到这里，或点击选择',
  hint,
  onFiles,
  children,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragover, setDragover] = useState(false);
  const blocked = disabled || uploading;

  const pick = (list: FileList | null) => {
    if (!list?.length || blocked) return;
    onFiles(list);
  };

  return (
    <div>
      <button
        type="button"
        disabled={blocked}
        onClick={() => inputRef.current?.click()}
        onDragEnter={(e) => {
          e.preventDefault();
          if (!blocked) setDragover(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!blocked) setDragover(true);
        }}
        onDragLeave={() => setDragover(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragover(false);
          pick(e.dataTransfer.files);
        }}
        style={{
          width: '100%',
          minHeight: 168,
          padding: 24,
          borderRadius: 16,
          border: `1.5px dashed ${
            dragover ? 'var(--geist-blue-700, #006bff)' : 'var(--geist-gray-400, #eaeaea)'
          }`,
          background: dragover
            ? 'var(--geist-blue-100, #f0f7ff)'
            : 'var(--color-background-200, #fafafa)',
          cursor: blocked ? 'not-allowed' : 'pointer',
          opacity: blocked && !uploading ? 0.55 : 1,
          textAlign: 'center',
        }}
      >
        <Upload size={22} style={{ color: 'var(--geist-gray-700, #8f8f8f)', marginBottom: 10 }} />
        <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--geist-gray-1000, #171717)' }}>
          {uploading ? '上传中…' : label}
        </div>
        {hint ? (
          <div
            style={{
              marginTop: 8,
              fontSize: 13,
              color: 'var(--geist-gray-700, #8f8f8f)',
              lineHeight: 1.5,
            }}
          >
            {hint}
          </div>
        ) : null}
      </button>
      <input
        ref={inputRef}
        type="file"
        multiple={multiple}
        accept={accept}
        disabled={blocked}
        style={{ display: 'none' }}
        onChange={(e) => {
          pick(e.target.files);
          if (inputRef.current) inputRef.current.value = '';
        }}
      />
      {children ? <div style={{ marginTop: 12 }}>{children}</div> : null}
    </div>
  );
}
