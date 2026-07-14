import { useState } from 'react';
import { Button, Card, CheckboxInput, Stack, Text, TextArea, TextInput } from '@qhxh/ui';
import { useTeacherCrud } from '../../features/teacher/hooks/useTeacherCrud';

interface ClassNote {
  id: number;
  title: string;
  className: string;
  date: string;
  content: string;
  isPublic: boolean;
}

export default function NotesPage() {
  const { list, create } = useTeacherCrud<ClassNote>('notes');
  const [title, setTitle] = useState('');
  const [className, setClassName] = useState('');
  const [content, setContent] = useState('');
  const [isPublic, setIsPublic] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await create.mutateAsync({
      title,
      className,
      date: new Date().toISOString().split('T')[0],
      content,
      isPublic,
    });
    setTitle('');
    setClassName('');
    setContent('');
  };

  return (
    <Stack gap={6} padding={0}>
      <Text type="display-2" as="h1">
        班级笔记
      </Text>

      <Card padding={6}>
        <form onSubmit={handleSubmit}>
          <Stack gap={4}>
            <Stack direction="horizontal" gap={4}>
              <TextInput
                label="标题"
                value={title}
                onChange={setTitle}
                placeholder="输入笔记标题"
                isRequired
              />
              <TextInput
                label="班级"
                value={className}
                onChange={setClassName}
                placeholder="选择班级"
                isRequired
              />
            </Stack>

            <TextArea
              label="内容"
              value={content}
              onChange={setContent}
              rows={6}
              placeholder="编写课堂笔记..."
              isRequired
            />

            <CheckboxInput label="对学生公开" value={isPublic} onChange={setIsPublic} />

            <Stack direction="horizontal" gap={3} justify="end">
              <Button
                type="submit"
                label={create.isPending ? '保存中...' : '保存笔记'}
                variant="primary"
                isDisabled={create.isPending}
                isLoading={create.isPending}
              />
            </Stack>
          </Stack>
        </form>
      </Card>

      <Stack gap={3}>
        <Text type="display-1" as="h2">
          历史笔记
        </Text>
        {(list.data || []).length === 0 && (
          <Text type="body" color="secondary">
            暂无笔记
          </Text>
        )}
        {(list.data || []).map((note) => (
          <Card key={note.id} padding={4}>
            <Stack gap={2}>
              <Stack direction="horizontal" gap={3} vAlign="center" justify="between">
                <Text type="large" as="h3">
                  {note.title}
                </Text>
                <Text type="label" color="secondary">
                  {note.date}
                </Text>
              </Stack>
              <Text type="label" color="secondary">
                {note.className}
              </Text>
              <Text type="body" style={{ whiteSpace: 'pre-wrap' }}>
                {note.content}
              </Text>
            </Stack>
          </Card>
        ))}
      </Stack>
    </Stack>
  );
}
