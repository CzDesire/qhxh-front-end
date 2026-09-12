import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Card, CheckboxInput, Selector, Stack, Text, TextInput } from '@qhxh/ui';
import { ArrowLeft, FolderInput, Upload } from 'lucide-react';
import type { SubjectNodeDto } from '@qhxh/types';
import { apiClient } from '../../lib/api';
import { adminPath, useContentCrud } from '../../features/content/hooks/useContentCrud';
import { uploadOssFile } from '../../features/content/api/ossUpload';
import { groupCieFiles, type CiePairDraft } from './cieFilename';
import { contentPaths } from '../../routes/contentPaths';
import {
  UNASSIGNED_SUBJECT_KEY,
  buildSubjectSelectOptions,
  defaultSubjectCode,
  normalizeAlevelSubjectCode,
} from './subjectFolders';

type Mode = 'local' | 'upload';

type LocalItem = {
  examCode?: string;
  title?: string;
  year?: string;
  season?: string;
  paperNumber?: string;
  questionPaperUrl?: string;
  markSchemeUrl?: string;
  qpFileName?: string;
  msFileName?: string;
  hasQp?: boolean;
  hasMs?: boolean;
  ready?: boolean;
  selected?: boolean;
  warnings?: string[];
};

const DEFAULT_LOCAL_DIR = '/data/qhxh/CIE-IAL-进阶数学9231-真题（02-25）/2024/2024.10';

const EXAM_BOARDS = ['cie', 'edexcel', 'aqa', 'ocr', 'other'];

export default function AlevelPaperBatchImportPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fileRef = useRef<HTMLInputElement>(null);
  const presetSubject = normalizeAlevelSubjectCode(searchParams.get('subject'));
  const subjects = useContentCrud<SubjectNodeDto>('subjects');
  const subjectOptions = useMemo(
    () => buildSubjectSelectOptions(subjects.list.data, presetSubject),
    [subjects.list.data, presetSubject],
  );

  const [mode, setMode] = useState<Mode>('local');
  const [subject, setSubject] = useState(
    presetSubject && presetSubject !== UNASSIGNED_SUBJECT_KEY ? presetSubject : 'math',
  );
  const [examBoard, setExamBoard] = useState('cie');
  const [skipDuplicates, setSkipDuplicates] = useState(true);

  useEffect(() => {
    const next = defaultSubjectCode(subjectOptions, subject || presetSubject);
    if (next && next !== subject) setSubject(next);
    // Align once catalog options arrive.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectOptions.length]);

  const backHref = contentPaths.alevelPapersAt(subject);

  // local dir
  const [localDir, setLocalDir] = useState(DEFAULT_LOCAL_DIR);
  const [localItems, setLocalItems] = useState<LocalItem[]>([]);
  const [ignored, setIgnored] = useState<string[]>([]);

  // multi upload
  const [pairs, setPairs] = useState<CiePairDraft[]>([]);
  const [uploadIgnored, setUploadIgnored] = useState<string[]>([]);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);

  const selectedLocalCount = useMemo(
    () => localItems.filter((i) => i.selected !== false && i.hasQp).length,
    [localItems],
  );
  const selectedUploadCount = useMemo(
    () => pairs.filter((p) => p.selected && p.qpFile).length,
    [pairs],
  );

  const handlePreviewLocal = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    setResult(null);
    try {
      const res = (await apiClient.post(adminPath('alevel-papers', 'batch-preview-local'), {
        localDir,
        subject,
        examBoard,
        primaryMode: 'paper_task',
      })) as {
        items?: LocalItem[];
        ignored?: string[];
        message?: string;
        count?: number;
      };
      setLocalItems(
        (res.items || []).map((it) => ({
          ...it,
          selected: it.selected !== false && it.hasQp !== false,
        })),
      );
      setIgnored(res.ignored || []);
      setMessage(res.message || `识别到 ${res.count ?? 0} 套卷`);
    } catch (e) {
      setError(e instanceof Error ? e.message : '预览失败');
      setLocalItems([]);
    } finally {
      setBusy(false);
    }
  };

  const handleImportLocal = async () => {
    if (!selectedLocalCount) {
      setError('请至少选择一套有 QP 的卷');
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      // 后端 importLocalDir 会重新扫描目录；selected 过滤用 batch API 更稳
      const papers = localItems
        .filter((i) => i.selected !== false && i.questionPaperUrl)
        .map((i) => ({
          title: i.title,
          year: i.year,
          season: i.season,
          paperNumber: i.paperNumber,
          subject,
          examBoard,
          primaryMode: 'paper_task',
          questionPaperUrl: i.questionPaperUrl,
          markSchemeUrl: i.markSchemeUrl || undefined,
          examCode: i.examCode,
          description: `Batch import examCode=${i.examCode}`,
        }));
      const res = (await apiClient.post(adminPath('alevel-papers', 'batch'), {
        papers,
        skipDuplicates,
      })) as Record<string, unknown>;
      setResult(res);
      setMessage(String(res.message || '导入完成'));
    } catch (e) {
      setError(e instanceof Error ? e.message : '导入失败');
    } finally {
      setBusy(false);
    }
  };

  const handlePickFiles = (fileList: FileList | null) => {
    if (!fileList?.length) return;
    const files = Array.from(fileList);
    const { pairs: next, ignored: ig } = groupCieFiles(files);
    setPairs(next);
    setUploadIgnored(ig);
    setMessage(`已配对 ${next.length} 套卷，忽略 ${ig.length} 个非标准文件名`);
    setError(null);
    setResult(null);
  };

  const handleImportUpload = async () => {
    const selected = pairs.filter((p) => p.selected && p.qpFile);
    if (!selected.length) {
      setError('请至少选择一套有 QP 的卷');
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    setResult(null);
    try {
      const papers: Record<string, unknown>[] = [];
      for (let i = 0; i < selected.length; i++) {
        const p = selected[i];
        setMessage(`上传中 ${i + 1}/${selected.length}：${p.examCode}`);
        const qp = await uploadOssFile(p.qpFile!);
        let msUrl: string | undefined;
        let msOssId: number | string | undefined;
        if (p.msFile) {
          const ms = await uploadOssFile(p.msFile);
          msUrl = ms.url;
          msOssId = ms.ossId;
        }
        papers.push({
          title: p.title,
          year: p.year,
          season: p.season,
          paperNumber: p.paperNumber,
          subject,
          examBoard,
          primaryMode: 'paper_task',
          questionPaperUrl: qp.url,
          questionPaperOssId: qp.ossId,
          markSchemeUrl: msUrl,
          markSchemeOssId: msOssId,
          examCode: p.examCode,
          description: `Batch import examCode=${p.examCode}`,
        });
      }
      setMessage('写入试卷记录…');
      const res = (await apiClient.post(adminPath('alevel-papers', 'batch'), {
        papers,
        skipDuplicates,
      })) as Record<string, unknown>;
      setResult(res);
      setMessage(String(res.message || '导入完成'));
    } catch (e) {
      setError(e instanceof Error ? e.message : '导入失败');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Stack gap={5} style={{ maxWidth: '56rem', marginInline: 'auto' }} padding={0}>
      <Stack direction="horizontal" gap={3} vAlign="center" hAlign="between">
        <Stack direction="horizontal" gap={3} vAlign="center">
          <Button
            label="返回"
            icon={<ArrowLeft size={16} />}
            variant="ghost"
            size="sm"
            onClick={() => navigate(backHref)}
          />
          <div>
            <Text type="label" weight="medium">
              批量导入季考 PDF
            </Text>
            <Text type="supporting" color="secondary">
              支持 CIE 命名：9231_w24_qp_11.pdf + 9231_w24_ms_11.pdf（一季多卷一次入库）
            </Text>
          </div>
        </Stack>
      </Stack>

      <Card padding={5}>
        <Stack gap={3}>
          <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
            <Button
              label="服务器目录"
              icon={<FolderInput size={16} />}
              variant={mode === 'local' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setMode('local')}
            />
            <Button
              label="本机多选上传"
              icon={<Upload size={16} />}
              variant={mode === 'upload' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setMode('upload')}
            />
          </Stack>

          <Stack direction="horizontal" gap={3} style={{ flexWrap: 'wrap' }} vAlign="end">
            <div style={{ minWidth: 140 }}>
              <Selector
                label="科目"
                options={subjectOptions}
                value={subject}
                onChange={setSubject}
              />
            </div>
            <div style={{ minWidth: 140 }}>
              <Selector
                label="考局"
                options={[...EXAM_BOARDS]}
                value={examBoard}
                onChange={setExamBoard}
              />
            </div>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 13,
                paddingBottom: 8,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={skipDuplicates}
                onChange={(e) => setSkipDuplicates(e.target.checked)}
              />
              跳过已存在（同年季卷号）
            </label>
          </Stack>

          {mode === 'local' ? (
            <Stack gap={3}>
              <Text type="supporting" color="secondary">
                后端与语料同机时推荐：直接扫服务器目录，QP/MS 以本地路径写入（Agents
                可直接读，无需再传 OSS）。
              </Text>
              <TextInput
                label="本地目录绝对路径"
                value={localDir}
                onChange={setLocalDir}
                placeholder={DEFAULT_LOCAL_DIR}
              />
              <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
                <Button
                  label={busy ? '扫描中…' : '扫描 / 预览配对'}
                  variant="secondary"
                  isDisabled={busy}
                  isLoading={busy}
                  onClick={() => void handlePreviewLocal()}
                />
                <Button
                  label={busy ? '导入中…' : `确认导入（${selectedLocalCount} 套）`}
                  variant="primary"
                  isDisabled={busy || selectedLocalCount === 0}
                  isLoading={busy}
                  onClick={() => void handleImportLocal()}
                />
              </Stack>
              {ignored.length > 0 && (
                <Text type="supporting" color="secondary">
                  忽略非标准文件：{ignored.join(', ')}
                </Text>
              )}
              {localItems.length > 0 && (
                <Stack gap={2}>
                  {localItems.map((item, idx) => (
                    <Card key={item.examCode || idx} padding={3}>
                      <Stack direction="horizontal" gap={3} vAlign="start" hAlign="between">
                        <Stack gap={1} style={{ flex: 1 }}>
                          <Text type="label" weight="medium">
                            {item.title}
                          </Text>
                          <Text type="supporting" color="secondary">
                            {item.examCode} · QP: {item.qpFileName || '—'} · MS:{' '}
                            {item.msFileName || '—'}
                          </Text>
                          {item.warnings && item.warnings.length > 0 && (
                            <Text type="supporting" style={{ color: '#b42318' }}>
                              {item.warnings.join('；')}
                            </Text>
                          )}
                        </Stack>
                        <CheckboxInput
                          label="导入"
                          value={item.selected !== false}
                          onChange={(checked) => {
                            setLocalItems((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, selected: checked } : x)),
                            );
                          }}
                        />
                      </Stack>
                    </Card>
                  ))}
                </Stack>
              )}
            </Stack>
          ) : (
            <Stack gap={3}>
              <Text type="supporting" color="secondary">
                浏览器多选一季目录下的全部 PDF（QP+MS 一起选），按文件名自动配对后上传 OSS
                并创建试卷。
              </Text>
              <input
                ref={fileRef}
                type="file"
                accept="application/pdf,.pdf"
                multiple
                style={{ display: 'none' }}
                onChange={(e) => {
                  handlePickFiles(e.target.files);
                  e.target.value = '';
                }}
              />
              <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
                <Button
                  label="选择多个 PDF"
                  icon={<Upload size={16} />}
                  variant="secondary"
                  isDisabled={busy}
                  onClick={() => fileRef.current?.click()}
                />
                <Button
                  label={busy ? '导入中…' : `上传并导入（${selectedUploadCount} 套）`}
                  variant="primary"
                  isDisabled={busy || selectedUploadCount === 0}
                  isLoading={busy}
                  onClick={() => void handleImportUpload()}
                />
              </Stack>
              {uploadIgnored.length > 0 && (
                <Text type="supporting" color="secondary">
                  忽略：{uploadIgnored.join(', ')}
                </Text>
              )}
              {pairs.length > 0 && (
                <Stack gap={2}>
                  {pairs.map((p) => (
                    <Card key={p.key} padding={3}>
                      <Stack direction="horizontal" gap={3} vAlign="start" hAlign="between">
                        <Stack gap={1} style={{ flex: 1 }}>
                          <Text type="label" weight="medium">
                            {p.title}
                          </Text>
                          <Text type="supporting" color="secondary">
                            {p.examCode} · QP: {p.qpFileName || '—'} · MS: {p.msFileName || '—'}
                          </Text>
                          {p.warnings.length > 0 && (
                            <Text type="supporting" style={{ color: '#b42318' }}>
                              {p.warnings.join('；')}
                            </Text>
                          )}
                        </Stack>
                        <CheckboxInput
                          label="导入"
                          value={p.selected}
                          onChange={(checked) => {
                            setPairs((prev) =>
                              prev.map((x) => (x.key === p.key ? { ...x, selected: checked } : x)),
                            );
                          }}
                        />
                      </Stack>
                    </Card>
                  ))}
                </Stack>
              )}
            </Stack>
          )}

          {message && (
            <Text type="body" style={{ color: 'var(--geist-green-700, #28a948)' }}>
              {message}
            </Text>
          )}
          {error && (
            <Text type="body" style={{ color: 'var(--geist-red-700, #fc0035)' }}>
              {error}
            </Text>
          )}
          {result && (
            <Card padding={4}>
              <Stack gap={2}>
                <Text type="label" weight="medium">
                  导入结果
                </Text>
                <Text type="supporting" color="secondary">
                  新建 {String(result.createdCount ?? 0)} · 跳过 {String(result.skippedCount ?? 0)}{' '}
                  · 失败 {String(result.failedCount ?? 0)}
                </Text>
                <Button
                  label="返回试卷列表"
                  variant="primary"
                  size="sm"
                  onClick={() => navigate(backHref)}
                />
              </Stack>
            </Card>
          )}
        </Stack>
      </Card>
    </Stack>
  );
}
