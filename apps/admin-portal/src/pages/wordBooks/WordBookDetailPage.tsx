import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Button,
  Card,
  Stack,
  Text,
  TextArea,
  TextInput,
  Thinking,
} from '@qhxh/ui';
import { ArrowLeft, Plus } from 'lucide-react';
import type { WordBookDto, WordDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { getMockWords } from '../../features/content/mocks/adminMockData';

export default function WordBookDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const { list, create, update } = useContentCrud<WordBookDto>('word-books');
  const [book, setBook] = useState<Partial<WordBookDto>>({
    name: '',
    coverUrl: '',
    category: '',
    description: '',
    wordCount: 0,
  });
  const [words, setWords] = useState<WordDto[]>([]);
  const [draft, setDraft] = useState<Partial<WordDto>>({
    word: '',
    phonetic: '',
    definition: '',
    example: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isNew && list.data) {
      const row = list.data.find((item) => item.id === Number(id));
      if (row) {
        setBook(row);
        setWords(getMockWords(row.id));
      }
    }
  }, [isNew, id, list.data]);

  if (!isNew && list.isLoading) return <Thinking variant="page" />;

  const handleSaveBook = async () => {
    setSaving(true);
    try {
      const payload = { ...book, wordCount: words.length };
      if (isNew) {
        await create.mutateAsync(payload);
      } else {
        await update.mutateAsync({ id: Number(id), payload });
      }
      if (isNew) navigate('/content/word-books');
    } finally {
      setSaving(false);
    }
  };

  const handleAddWord = () => {
    if (!draft.word || !draft.definition) return;
    const next: WordDto = {
      id: words.reduce((m, w) => Math.max(m, w.id), 0) + 1,
      word: draft.word,
      phonetic: draft.phonetic,
      definition: draft.definition,
      example: draft.example,
      audioUrl: draft.audioUrl,
    };
    setWords((prev) => [...prev, next]);
    setDraft({ word: '', phonetic: '', definition: '', example: '' });
  };

  return (
    <Stack gap={4} padding={0}>
      <Stack direction="horizontal" gap={3} vAlign="center">
        <Button
          label="返回"
          icon={<ArrowLeft size={16} />}
          variant="secondary"
          size="sm"
          isIconOnly
          onClick={() => navigate('/content/word-books')}
        />
        <Text type="display-2" as="h1">
          {isNew ? '新建单词书' : book.name || '词书详情'}
        </Text>
      </Stack>

      <Card padding={6}>
        <Stack gap={4}>
          <Text type="large">词书信息</Text>
          <TextInput
            label="词书名"
            value={book.name || ''}
            onChange={(value) => setBook((p) => ({ ...p, name: value }))}
            isRequired
          />
          <TextInput
            label="封面 URL"
            value={book.coverUrl || ''}
            onChange={(value) => setBook((p) => ({ ...p, coverUrl: value }))}
          />
          <TextInput
            label="分类"
            value={book.category || ''}
            onChange={(value) => setBook((p) => ({ ...p, category: value }))}
          />
          <TextArea
            label="描述"
            value={book.description || ''}
            onChange={(value) => setBook((p) => ({ ...p, description: value }))}
            rows={2}
          />
          <Stack direction="horizontal" justify="end">
            <Button
              label={saving ? '保存中…' : '保存词书'}
              variant="primary"
              isLoading={saving}
              onClick={handleSaveBook}
            />
          </Stack>
        </Stack>
      </Card>

      {!isNew ? (
        <>
          <Stack direction="horizontal" justify="between" vAlign="center">
            <Text type="large">单词列表（{words.length}）</Text>
          </Stack>
          <Card padding={4}>
            <Stack gap={3}>
              <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
                <TextInput
                  label="单词"
                  isLabelHidden
                  placeholder="单词"
                  value={draft.word || ''}
                  onChange={(value) => setDraft((p) => ({ ...p, word: value }))}
                  style={{ minWidth: 120 }}
                />
                <TextInput
                  label="音标"
                  isLabelHidden
                  placeholder="音标"
                  value={draft.phonetic || ''}
                  onChange={(value) => setDraft((p) => ({ ...p, phonetic: value }))}
                  style={{ minWidth: 120 }}
                />
                <TextInput
                  label="释义"
                  isLabelHidden
                  placeholder="释义"
                  value={draft.definition || ''}
                  onChange={(value) => setDraft((p) => ({ ...p, definition: value }))}
                  style={{ minWidth: 180, flex: 1 }}
                />
                <Button label="添加" icon={<Plus size={16} />} size="sm" onClick={handleAddWord} />
              </Stack>
            </Stack>
          </Card>
          <CrudTable
            data={words}
            onDelete={(wordId) => setWords((prev) => prev.filter((w) => w.id !== wordId))}
            columns={[
              { key: 'word', header: '单词', render: (row) => row.word },
              { key: 'phonetic', header: '音标', render: (row) => row.phonetic || '-' },
              { key: 'def', header: '释义', render: (row) => row.definition },
              { key: 'example', header: '例句', render: (row) => row.example || '-' },
            ]}
          />
        </>
      ) : (
        <Text type="supporting">保存词书后可管理单词</Text>
      )}
    </Stack>
  );
}
