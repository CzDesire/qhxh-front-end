import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Card, Stack, Text, TextArea, TextInput, Thinking } from '@qhxh/ui';
import { ArrowLeft, Plus, Upload } from 'lucide-react';
import {
  useContentCrud,
  useWordList,
  useWordMutations,
} from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { ImageUploadField } from '../../features/content/components/ImageUploadField';
import type { AdminWordBookRow } from './WordBookListPage';
import { contentPaths } from '../../routes/contentPaths';

export default function WordBookDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const bookId = isNew ? undefined : Number(id);
  const { list, create, update } = useContentCrud<AdminWordBookRow>('word-books');
  const wordsQuery = useWordList(bookId);
  const { addWord, removeWord, importCsv, fetchTemplate } = useWordMutations(bookId);

  const [book, setBook] = useState<Partial<AdminWordBookRow>>({
    title: '',
    coverUrl: '',
    category: '',
    description: '',
    wordCount: 0,
    status: '0',
  });
  const [draft, setDraft] = useState({
    word: '',
    phonetic: '',
    definition: '',
    example: '',
    pos: '',
  });
  const [csvText, setCsvText] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isNew && list.data) {
      const row = list.data.find((item) => item.id === Number(id));
      if (row) {
        setBook({
          ...row,
          title: row.title || row.name || '',
        });
      }
    }
  }, [isNew, id, list.data]);

  if (!isNew && list.isLoading) return <Thinking variant="page" />;

  const words = wordsQuery.data || [];

  const handleSaveBook = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        title: book.title || book.name || '',
        description: book.description || '',
        category: book.category || '',
        coverUrl: book.coverUrl || '',
        status: book.status || '0',
        sortOrder: book.sortOrder ?? 0,
      };
      if (isNew) {
        // interceptor unwrap → 实体本身
        const created = (await create.mutateAsync(payload)) as AdminWordBookRow | undefined;
        const newId = created?.id;
        setMessage('词书已创建');
        if (newId) navigate(contentPaths.toolsWordBook(newId), { replace: true });
        else navigate(contentPaths.toolsWordBooks);
      } else {
        await update.mutateAsync({ id: Number(id), payload });
        setMessage('词书已保存');
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleAddWord = async () => {
    if (!bookId || !draft.word || !draft.definition) return;
    setMessage(null);
    try {
      await addWord.mutateAsync({
        word: draft.word,
        phonetic: draft.phonetic,
        meaning: draft.definition,
        example: draft.example,
        pos: draft.pos,
      });
      setDraft({ word: '', phonetic: '', definition: '', example: '', pos: '' });
      setMessage('单词已添加');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '添加失败');
    }
  };

  const handleImport = async () => {
    if (!bookId || !csvText.trim()) return;
    try {
      const res = (await importCsv.mutateAsync(csvText)) as {
        imported?: number;
        created?: number;
        updated?: number;
        skipped?: number;
        failed?: number;
      };
      setMessage(
        `导入完成：新增 ${res?.created ?? 0}，更新 ${res?.updated ?? 0}，跳过 ${res?.skipped ?? 0}，失败 ${res?.failed ?? 0}`,
      );
      setCsvText('');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '导入失败');
    }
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
          onClick={() => navigate(contentPaths.toolsWordBooks)}
        />
        <Text type="display-2" as="h1">
          {isNew ? '新建单词书' : book.title || book.name || '词书详情'}
        </Text>
      </Stack>

      {message ? (
        <Text type="supporting" style={{ color: 'var(--color-text-secondary)' }}>
          {message}
        </Text>
      ) : null}

      <Card padding={6}>
        <Stack gap={4}>
          <Text type="large">词书信息</Text>
          <TextInput
            label="词书名"
            value={book.title || book.name || ''}
            onChange={(value) => setBook((p) => ({ ...p, title: value, name: value }))}
            isRequired
          />
          <ImageUploadField
            label="词书封面"
            value={book.coverUrl || ''}
            onChange={(url) => setBook((p) => ({ ...p, coverUrl: url }))}
            variant="cover"
            hint="可选"
          />
          <TextInput
            label="分类"
            value={book.category || ''}
            onChange={(value) => setBook((p) => ({ ...p, category: value }))}
            placeholder="core / academic"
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
                  value={draft.word}
                  onChange={(value) => setDraft((p) => ({ ...p, word: value }))}
                  style={{ minWidth: 120 }}
                />
                <TextInput
                  label="词性"
                  isLabelHidden
                  placeholder="n. / v. / adj."
                  value={draft.pos}
                  onChange={(value) => setDraft((p) => ({ ...p, pos: value }))}
                  style={{ minWidth: 88 }}
                />
                <TextInput
                  label="音标"
                  isLabelHidden
                  placeholder="音标"
                  value={draft.phonetic}
                  onChange={(value) => setDraft((p) => ({ ...p, phonetic: value }))}
                  style={{ minWidth: 120 }}
                />
                <TextInput
                  label="释义"
                  isLabelHidden
                  placeholder="释义"
                  value={draft.definition}
                  onChange={(value) => setDraft((p) => ({ ...p, definition: value }))}
                  style={{ minWidth: 180, flex: 1 }}
                />
                <Button
                  label="添加"
                  icon={<Plus size={16} />}
                  size="sm"
                  onClick={handleAddWord}
                  isLoading={addWord.isPending}
                />
              </Stack>
              <TextArea
                label="CSV 批量导入"
                value={csvText}
                onChange={setCsvText}
                rows={4}
                placeholder={
                  'word,pos,phonetic,definition_zh,example_en,example_zh,collocations,synonyms,topic,band,audio_url'
                }
              />
              <Stack direction="horizontal" justify="end" gap={2}>
                <Button
                  label="下载模板"
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    try {
                      const data = (await fetchTemplate.mutateAsync()) as {
                        filename?: string;
                        csv?: string;
                      };
                      const csv =
                        data?.csv ||
                        'word,pos,phonetic,definition_zh,example_en,example_zh,collocations,synonyms,topic,band,audio_url\n';
                      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = data?.filename || 'ielts-vocab-import.csv';
                      a.click();
                      URL.revokeObjectURL(url);
                    } catch (e) {
                      setMessage(e instanceof Error ? e.message : '下载模板失败');
                    }
                  }}
                  isLoading={fetchTemplate.isPending}
                />
                <Button
                  label="导入 CSV"
                  icon={<Upload size={16} />}
                  variant="secondary"
                  size="sm"
                  onClick={handleImport}
                  isLoading={importCsv.isPending}
                />
              </Stack>
            </Stack>
          </Card>
          {wordsQuery.isLoading ? (
            <Thinking />
          ) : (
            <CrudTable
              data={words}
              onDelete={async (wordId) => {
                await removeWord.mutateAsync(wordId);
              }}
              columns={[
                { key: 'word', header: '单词', render: (row) => row.word },
                { key: 'pos', header: '词性', render: (row) => row.pos || '-' },
                { key: 'phonetic', header: '音标', render: (row) => row.phonetic || '-' },
                {
                  key: 'def',
                  header: '释义',
                  render: (row) => row.definition || row.meaning || '-',
                },
                { key: 'topic', header: '话题', render: (row) => row.topic || '-' },
                { key: 'example', header: '例句', render: (row) => row.example || '-' },
              ]}
            />
          )}
        </>
      ) : (
        <Text type="supporting">保存词书后可管理单词与 CSV 导入</Text>
      )}
    </Stack>
  );
}
