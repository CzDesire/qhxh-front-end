import { File, FileArchive, FileText, Image } from 'lucide-react';
import { Button, Stack, Text } from '@astryxdesign/core';

function kindOf(fileName: string, contentType?: string | null) {
  const lower = fileName.toLowerCase();
  const mime = (contentType || '').toLowerCase();
  if (mime.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/.test(lower)) return 'image';
  if (mime.includes('pdf') || lower.endsWith('.pdf')) return 'pdf';
  if (mime.includes('zip') || lower.endsWith('.zip')) return 'zip';
  if (mime.includes('word') || /\.docx?$/.test(lower)) return 'doc';
  return 'file';
}

const ICONS = {
  image: Image,
  pdf: FileText,
  zip: FileArchive,
  doc: FileText,
  file: File,
} as const;

interface AttachmentRowProps {
  fileName: string;
  meta?: string;
  contentType?: string | null;
  actionLabel?: string;
  onAction?: () => void;
  actionDisabled?: boolean;
}

export function AttachmentRow({
  fileName,
  meta,
  contentType,
  actionLabel,
  onAction,
  actionDisabled,
}: AttachmentRowProps) {
  const kind = kindOf(fileName, contentType);
  const Icon = ICONS[kind];

  return (
    <Stack
      direction="horizontal"
      gap={3}
      vAlign="center"
      justify="between"
      style={{
        padding: '10px 12px',
        border: '1px solid var(--color-border)',
        borderRadius: 12,
        background: 'var(--color-background-100, #fff)',
      }}
    >
      <Stack direction="horizontal" gap={3} vAlign="center" style={{ minWidth: 0, flex: 1 }}>
        <span
          aria-hidden="true"
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--geist-gray-100, #f2f2f2)',
            color: 'var(--geist-gray-800, #7d7d7d)',
            flexShrink: 0,
          }}
        >
          <Icon size={16} />
        </span>
        <Stack gap={0} style={{ minWidth: 0 }}>
          <Text
            type="body"
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {fileName}
          </Text>
          {meta ? (
            <Text type="supporting" color="secondary">
              {meta}
            </Text>
          ) : null}
        </Stack>
      </Stack>
      {onAction && actionLabel ? (
        <Button
          label={actionLabel}
          size="sm"
          variant="secondary"
          isDisabled={actionDisabled}
          onClick={onAction}
        />
      ) : null}
    </Stack>
  );
}
