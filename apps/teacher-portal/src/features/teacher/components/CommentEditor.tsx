import { TextArea } from '@qhxh/ui';

interface CommentEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  label?: string;
}

export function CommentEditor({
  value,
  onChange,
  placeholder = '输入评语...',
  rows = 5,
  label = '评语',
}: CommentEditorProps) {
  return (
    <TextArea
      label={label}
      value={value}
      onChange={onChange}
      rows={rows}
      placeholder={placeholder}
    />
  );
}
