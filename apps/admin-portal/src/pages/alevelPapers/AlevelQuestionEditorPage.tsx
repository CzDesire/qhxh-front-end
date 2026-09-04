import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Button,
  Card,
  NumberInput,
  Selector,
  Stack,
  Text,
  TextArea,
  TextInput,
  Thinking,
} from '@qhxh/ui';
import { ArrowLeft, Camera, FileUp, Plus, Save, Sparkles, Trash2 } from 'lucide-react';
import { apiClient } from '../../lib/api';
import { adminPath } from '../../features/content/hooks/useContentCrud';
import {
  openOssPreview,
  toStableOssUrl,
  uploadOssFile,
} from '../../features/content/api/ossUpload';

type QuestionType = 'choice' | 'fill' | 'essay' | 'proof';
type SourceKind = 'qp' | 'ms';

interface DraftOption {
  key: string;
  label: string;
}

export interface DraftQuestion {
  id?: number | string;
  paperId?: number;
  sortOrder: number;
  questionType: QuestionType;
  subtype?: string;
  stem: string;
  options?: DraftOption[];
  answerJson?: string;
  scoringCriteria?: string;
  referenceAnswer?: string;
  score: number;
  knowledgeIds?: string;
}

/** 题目录入页管理的试题 / 评分细则源文件（支持多份） */
interface SourceFile {
  id: string;
  kind: SourceKind;
  name: string;
  url: string;
  ossId?: number | string;
  selected: boolean;
  /** 是否为试卷主文件（用户下载用的 QP/MS） */
  primary?: boolean;
}

const TYPE_OPTIONS: QuestionType[] = ['choice', 'fill', 'essay', 'proof'];
const TYPE_LABEL: Record<QuestionType, string> = {
  choice: '选择',
  fill: '填空',
  essay: '解答',
  proof: '证明',
};

function emptyQuestion(order: number): DraftQuestion {
  return {
    id: `tmp-${Date.now()}-${order}`,
    sortOrder: order,
    questionType: 'essay',
    stem: '',
    options: [
      { key: 'A', label: '' },
      { key: 'B', label: '' },
      { key: 'C', label: '' },
      { key: 'D', label: '' },
    ],
    answerJson: '',
    scoringCriteria: '',
    referenceAnswer: '',
    score: 5,
  };
}

function normalizeFromApi(raw: Record<string, unknown>, index: number): DraftQuestion {
  const type = String(raw.questionType || 'essay') as QuestionType;
  let options: DraftOption[] | undefined;
  if (Array.isArray(raw.options)) {
    options = raw.options.map((o: Record<string, string>) => ({
      key: String(o.key ?? ''),
      label: String(o.label ?? ''),
    }));
  } else if (typeof raw.optionsJson === 'string' && raw.optionsJson.trim().startsWith('[')) {
    try {
      options = JSON.parse(raw.optionsJson);
    } catch {
      options = undefined;
    }
  }
  const scoring =
    typeof raw.scoringCriteria === 'string'
      ? raw.scoringCriteria
      : raw.scoringCriteria
        ? JSON.stringify(raw.scoringCriteria, null, 2)
        : typeof raw.scoringCriteriaJson === 'string'
          ? raw.scoringCriteriaJson
          : '';

  let answerJson = raw.answerJson != null ? String(raw.answerJson) : '';
  if (!answerJson && raw.answer != null) {
    answerJson = typeof raw.answer === 'string' ? raw.answer : JSON.stringify(raw.answer);
  }

  return {
    id: (raw.id as number | string) ?? `tmp-${index}`,
    paperId: raw.paperId as number | undefined,
    sortOrder: Number(raw.sortOrder ?? index + 1),
    questionType: TYPE_OPTIONS.includes(type) ? type : 'essay',
    subtype: raw.subtype ? String(raw.subtype) : undefined,
    stem: String(raw.stem ?? ''),
    options: options ?? emptyQuestion(1).options,
    answerJson,
    scoringCriteria: scoring,
    referenceAnswer: String(raw.referenceAnswer ?? ''),
    score: Number(raw.score ?? 5),
    knowledgeIds: raw.knowledgeIds ? String(raw.knowledgeIds) : undefined,
  };
}

function toSavePayload(q: DraftQuestion) {
  return {
    id: typeof q.id === 'number' ? q.id : undefined,
    sortOrder: q.sortOrder,
    questionType: q.questionType,
    subtype: q.subtype || null,
    stem: q.stem,
    options: q.questionType === 'choice' ? q.options : undefined,
    optionsJson: q.questionType === 'choice' ? q.options : undefined,
    answerJson: q.answerJson,
    scoringCriteria: q.scoringCriteria || undefined,
    referenceAnswer: q.referenceAnswer || undefined,
    score: q.score,
    knowledgeIds: q.knowledgeIds,
  };
}

function fileNameFromUrl(url: string, fallback: string) {
  try {
    const path = new URL(url).pathname;
    const seg = path.split('/').filter(Boolean).pop();
    return seg ? decodeURIComponent(seg) : fallback;
  } catch {
    const seg = url.split('/').filter(Boolean).pop();
    return seg || fallback;
  }
}

export default function AlevelQuestionEditorPage() {
  const { id } = useParams();
  const paperId = Number(id);
  const navigate = useNavigate();
  const qpInputRef = useRef<HTMLInputElement>(null);
  const msInputRef = useRef<HTMLInputElement>(null);
  const auxFileRef = useRef<HTMLInputElement>(null);

  const [paperTitle, setPaperTitle] = useState(`试卷 #${id}`);
  const [questions, setQuestions] = useState<DraftQuestion[]>([]);
  const [sourceFiles, setSourceFiles] = useState<SourceFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pasteText, setPasteText] = useState('');
  const [showPaste, setShowPaste] = useState(false);
  const [expandedId, setExpandedId] = useState<string | number | null>(null);
  const [agentsMaxPages, setAgentsMaxPages] = useState(8);
  const [agentsUseMock, setAgentsUseMock] = useState(false);
  const [agentsBusy, setAgentsBusy] = useState(false);
  const [agentsExamCode, setAgentsExamCode] = useState('');

  const qpFiles = useMemo(() => sourceFiles.filter((f) => f.kind === 'qp'), [sourceFiles]);
  const msFiles = useMemo(() => sourceFiles.filter((f) => f.kind === 'ms'), [sourceFiles]);
  const selectedFiles = useMemo(() => sourceFiles.filter((f) => f.selected), [sourceFiles]);
  const selectedQp = useMemo(() => selectedFiles.filter((f) => f.kind === 'qp'), [selectedFiles]);
  const selectedMs = useMemo(() => selectedFiles.filter((f) => f.kind === 'ms'), [selectedFiles]);

  /** 把当前列表中的主 QP/MS 写回试卷（用户下载用；只存稳定 URL） */
  const syncPaperPrimaryFiles = useCallback(
    async (files: SourceFile[]) => {
      const primaryQp =
        files.find((f) => f.kind === 'qp' && f.primary) ?? files.find((f) => f.kind === 'qp');
      const primaryMs =
        files.find((f) => f.kind === 'ms' && f.primary) ?? files.find((f) => f.kind === 'ms');
      const payload: Record<string, unknown> = {};
      if (primaryQp) {
        payload.questionPaperUrl = toStableOssUrl(primaryQp.url);
        if (primaryQp.ossId != null) payload.questionPaperOssId = primaryQp.ossId;
      } else {
        payload.questionPaperUrl = '';
        payload.questionPaperOssId = null;
      }
      if (primaryMs) {
        payload.markSchemeUrl = toStableOssUrl(primaryMs.url);
        if (primaryMs.ossId != null) payload.markSchemeOssId = primaryMs.ossId;
      } else {
        payload.markSchemeUrl = '';
        payload.markSchemeOssId = null;
      }
      await apiClient.put(adminPath('alevel-papers', paperId), payload);
    },
    [paperId],
  );

  const handlePreview = async (f: SourceFile) => {
    setError(null);
    try {
      await openOssPreview({ ossId: f.ossId, url: f.url });
    } catch (e) {
      setError(e instanceof Error ? e.message : '预览失败（私有桶需重新签名）');
    }
  };

  const load = useCallback(async () => {
    if (!Number.isFinite(paperId) || paperId <= 0) return;
    setLoading(true);
    setError(null);
    try {
      try {
        const papers = await apiClient.get(adminPath('alevel-papers'));
        const rows = Array.isArray(papers)
          ? papers
          : ((papers as { rows?: unknown[] })?.rows ?? []);
        const p = (
          rows as {
            id: number;
            title?: string;
            questionPaperUrl?: string;
            markSchemeUrl?: string;
            questionPaperOssId?: number | string;
            markSchemeOssId?: number | string;
          }[]
        ).find((x) => Number(x.id) === paperId);
        if (p?.title) setPaperTitle(p.title);
        const seeded: SourceFile[] = [];
        if (p?.questionPaperUrl) {
          const stableQp = toStableOssUrl(p.questionPaperUrl);
          seeded.push({
            id: `qp-seed-${paperId}`,
            kind: 'qp',
            name: fileNameFromUrl(stableQp, '试题 PDF'),
            url: stableQp,
            ossId: p.questionPaperOssId,
            selected: true,
            primary: true,
          });
        }
        if (p?.markSchemeUrl) {
          const stableMs = toStableOssUrl(p.markSchemeUrl);
          seeded.push({
            id: `ms-seed-${paperId}`,
            kind: 'ms',
            name: fileNameFromUrl(stableMs, '评分细则 PDF'),
            url: stableMs,
            ossId: p.markSchemeOssId,
            selected: true,
            primary: true,
          });
        }
        setSourceFiles(seeded);
      } catch {
        // ignore paper meta failure
      }
      const res = await apiClient.get(adminPath('alevel-papers', paperId, 'questions'));
      const list = Array.isArray(res) ? res : [];
      const normalized = list.map((q: Record<string, unknown>, i: number) =>
        normalizeFromApi(q, i),
      );
      setQuestions(normalized);
      if (normalized[0]) setExpandedId(normalized[0].id ?? 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载题目失败');
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  }, [paperId]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalScore = useMemo(
    () => questions.reduce((s, q) => s + (Number(q.score) || 0), 0),
    [questions],
  );

  const updateQuestion = (idx: number, patch: Partial<DraftQuestion>) => {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  };

  const addBlank = () => {
    const q = emptyQuestion(questions.length + 1);
    setQuestions((prev) => [...prev, q]);
    setExpandedId(q.id ?? null);
  };

  const removeAt = (idx: number) => {
    setQuestions((prev) =>
      prev.filter((_, i) => i !== idx).map((q, i) => ({ ...q, sortOrder: i + 1 })),
    );
  };

  const handleSave = async (replace = true) => {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const payload = {
        replace,
        questions: questions.map(toSavePayload),
      };
      await apiClient.put(adminPath('alevel-papers', paperId, 'questions'), payload);
      setMessage(`已保存 ${questions.length} 道题（满分合计 ${totalScore}）`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const mergeDrafts = (drafts: Record<string, unknown>[], mode: 'replace' | 'append') => {
    const mapped = drafts.map((d, i) => normalizeFromApi(d, i));
    if (mode === 'replace') {
      setQuestions(mapped);
      if (mapped[0]) setExpandedId(mapped[0].id ?? null);
      return;
    }
    setQuestions((prev) => {
      if (prev.length === 0) {
        if (mapped[0]) setExpandedId(mapped[0].id ?? null);
        return mapped;
      }
      const base = prev.length;
      const stamp = Date.now();
      const appended = mapped.map((q, i) => ({
        ...q,
        id: `tmp-ai-${stamp}-${i}`,
        sortOrder: base + i + 1,
      }));
      return [...prev, ...appended];
    });
  };

  const handleUploadFiles = async (fileList: FileList | File[], kind: SourceKind) => {
    const files = Array.from(fileList);
    if (!files.length) return;
    setUploading(true);
    setError(null);
    setMessage(null);
    try {
      const uploaded: SourceFile[] = [];
      for (const file of files) {
        const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
        if (!isPdf) {
          throw new Error(`「${file.name}」不是 PDF，请上传 PDF 文件`);
        }
        const result = await uploadOssFile(file);
        uploaded.push({
          id: `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          kind,
          name: file.name,
          url: result.url,
          ossId: result.ossId,
          selected: true,
          primary: false,
        });
      }
      let next: SourceFile[] = [];
      setSourceFiles((prev) => {
        const hasPrimaryOfKind = prev.some((f) => f.kind === kind && f.primary);
        const withPrimary = uploaded.map((f, i) => ({
          ...f,
          // 该类型尚无主文件时，第一份新上传自动设为主文件
          primary: !hasPrimaryOfKind && i === 0,
        }));
        next = [...prev, ...withPrimary];
        // 若仍无主文件标记（极端情况），补第一份
        if (!next.some((f) => f.kind === kind && f.primary)) {
          const first = next.find((f) => f.kind === kind);
          if (first) {
            next = next.map((f) =>
              f.id === first.id
                ? { ...f, primary: true }
                : f.kind === kind
                  ? { ...f, primary: false }
                  : f,
            );
          }
        }
        return next;
      });
      await syncPaperPrimaryFiles(next);
      setMessage(
        `已上传 ${uploaded.length} 个${kind === 'qp' ? '试题' : '评分细则'}文件（可勾选后 AI 拆题）`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : '上传失败');
    } finally {
      setUploading(false);
      if (qpInputRef.current) qpInputRef.current.value = '';
      if (msInputRef.current) msInputRef.current.value = '';
    }
  };

  const removeSourceFile = async (fileId: string) => {
    let next: SourceFile[] = [];
    setSourceFiles((prev) => {
      const removed = prev.find((f) => f.id === fileId);
      next = prev.filter((f) => f.id !== fileId);
      if (removed?.primary) {
        const first = next.find((f) => f.kind === removed.kind);
        if (first) {
          next = next.map((f) =>
            f.id === first.id
              ? { ...f, primary: true }
              : f.kind === removed.kind
                ? { ...f, primary: false }
                : f,
          );
        }
      }
      return next;
    });
    try {
      await syncPaperPrimaryFiles(next);
      setMessage('已移除文件，并同步试卷主文件');
    } catch (e) {
      setError(e instanceof Error ? e.message : '同步试卷文件失败');
    }
  };

  const setPrimaryFile = async (fileId: string) => {
    let next: SourceFile[] = [];
    let kind: SourceKind | undefined;
    setSourceFiles((prev) => {
      const target = prev.find((f) => f.id === fileId);
      if (!target) {
        next = prev;
        return prev;
      }
      kind = target.kind;
      next = prev.map((f) => (f.kind === target.kind ? { ...f, primary: f.id === fileId } : f));
      return next;
    });
    if (!kind) return;
    try {
      await syncPaperPrimaryFiles(next);
      setMessage(`已设为试卷主${targetKindLabel(kind)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : '设置主文件失败');
    }
  };

  const toggleFileSelected = (fileId: string, selected: boolean) => {
    setSourceFiles((prev) => prev.map((f) => (f.id === fileId ? { ...f, selected } : f)));
  };

  const setAllSelected = (selected: boolean) => {
    setSourceFiles((prev) => prev.map((f) => ({ ...f, selected })));
  };

  /** 辅路径：单文件直传解析（图片等） */
  const handleAuxFile = async (file: File) => {
    setParsing(true);
    setError(null);
    setMessage(null);
    try {
      const form = new FormData();
      form.append('file', file);
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      form.append('fileType', isPdf ? 'pdf' : 'image');
      const res = await apiClient.post(
        adminPath('alevel-papers', paperId, 'ai-parse-upload'),
        form,
        { timeout: 300_000 },
      );
      const data = res as {
        questions?: Record<string, unknown>[];
        message?: string;
        count?: number;
      };
      const list = data?.questions ?? [];
      if (!list.length) {
        setError('AI 未识别到题目，请尝试更清晰的图片或粘贴文本');
        return;
      }
      mergeDrafts(list, questions.length ? 'append' : 'replace');
      setMessage(
        data.message || `AI 解析得到 ${list.length} 题草稿，已填入下方，请核对后点击「保存入库」`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'AI 解析失败');
    } finally {
      setParsing(false);
      if (auxFileRef.current) auxFileRef.current.value = '';
    }
  };

  const handlePasteParse = async () => {
    if (!pasteText.trim()) {
      setError('请先粘贴卷面文本');
      return;
    }
    setParsing(true);
    setError(null);
    setMessage(null);
    try {
      const res = await apiClient.post(adminPath('alevel-papers', paperId, 'ai-parse-text'), {
        text: pasteText,
      });
      const data = res as { questions?: Record<string, unknown>[]; message?: string };
      const list = data?.questions ?? [];
      if (!list.length) {
        setError('未解析出题目');
        return;
      }
      mergeDrafts(list, questions.length ? 'append' : 'replace');
      setMessage(data.message || `已生成 ${list.length} 题草稿，请编辑后保存`);
      setShowPaste(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : '文本解析失败');
    } finally {
      setParsing(false);
    }
  };

  /**
   * Agents 拆题：仅对勾选的试题文件；评分细则用勾选的 MS（多份时按序配对，多余 QP 复用第一份 MS）。
   */
  const handleAgentsIngest = async (opts?: { commit?: boolean }) => {
    if (!selectedQp.length) {
      setError('请先勾选至少一个试题文件（Question Paper）再拆题');
      return;
    }
    setAgentsBusy(true);
    setParsing(true);
    setError(null);
    setMessage(null);
    try {
      const allDrafts: Record<string, unknown>[] = [];
      const warnings: string[] = [];
      let committedAny = false;
      let usedMock = false;

      for (let i = 0; i < selectedQp.length; i++) {
        const qp = selectedQp[i];
        const ms = selectedMs[i] ?? selectedMs[0];
        const body: Record<string, unknown> = {
          maxPages: agentsMaxPages,
          useMock: agentsUseMock,
          // 多份 QP 时仅最后一次 commit，避免中间 replace 冲掉；多份用 append 合并后由前端保存
          commit: Boolean(opts?.commit) && selectedQp.length === 1,
          replace: Boolean(opts?.commit) && selectedQp.length === 1,
          // 只传稳定 URL，由后端预签名后下载（避免前端过期签名 403）
          qpUrl: toStableOssUrl(qp.url),
        };
        if (ms?.url) body.msUrl = toStableOssUrl(ms.url);
        if (agentsExamCode.trim()) body.examCode = agentsExamCode.trim();

        const res = await apiClient.post(
          adminPath('alevel-papers', paperId, 'agents-ingest'),
          body,
          { timeout: 600_000 },
        );
        const data = res as unknown as {
          questions?: Record<string, unknown>[];
          message?: string;
          count?: number;
          status?: string;
          mock?: boolean;
          warnings?: string[];
          committed?: boolean;
        };
        const list = data?.questions ?? [];
        if (!list.length) {
          warnings.push(`${qp.name}：未返回题目（status=${data?.status ?? '—'}）`);
          continue;
        }
        allDrafts.push(...list);
        if (data.mock) usedMock = true;
        if (data.warnings?.length) warnings.push(...data.warnings.map((w) => `${qp.name}: ${w}`));
        if (data.committed) committedAny = true;
      }

      if (!allDrafts.length) {
        setError(
          `Agents 未返回题目。${warnings.join('；') || '请确认已勾选试题文件，且 qhxh-ai-agents 已启动。'}`,
        );
        return;
      }

      // 多份 QP 且用户要求入库：前端 bulk 一次 replace
      if (opts?.commit && selectedQp.length > 1) {
        const payload = {
          replace: true,
          questions: allDrafts.map((d, i) => toSavePayload(normalizeFromApi(d, i))),
        };
        await apiClient.put(adminPath('alevel-papers', paperId, 'questions'), payload);
        committedAny = true;
      }

      mergeDrafts(allDrafts, 'replace');
      const warn = warnings.length ? ` 警告：${warnings.join('; ')}` : '';
      setMessage(
        `已对 ${selectedQp.length} 份试题` +
          (selectedMs.length ? ` + ${selectedMs.length} 份评分细则` : '') +
          ` 拆题，得到 ${allDrafts.length} 题草稿` +
          (usedMock ? '（mock）' : '') +
          (committedAny ? ' · 已入库' : ' · 请核对后点「保存入库」') +
          warn,
      );
      if (committedAny) {
        await load();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Agents 拆题失败（检查 agents 服务与勾选文件）');
    } finally {
      setAgentsBusy(false);
      setParsing(false);
    }
  };

  /** 辅路径：对勾选的 OSS 文件用旧版 ai-parse（按 URL）逐个解析 */
  const handleParseSelectedViaAi = async () => {
    if (!selectedFiles.length) {
      setError('请先勾选要解析的文件');
      return;
    }
    setParsing(true);
    setError(null);
    setMessage(null);
    try {
      let total = 0;
      let mode: 'replace' | 'append' = questions.length ? 'append' : 'replace';
      for (const f of selectedFiles) {
        const res = await apiClient.post(
          adminPath('alevel-papers', paperId, 'ai-parse'),
          { ossUrl: f.url, fileType: 'pdf' },
          { timeout: 300_000 },
        );
        const data = res as { questions?: Record<string, unknown>[]; message?: string };
        const list = data?.questions ?? [];
        if (list.length) {
          mergeDrafts(list, mode);
          mode = 'append';
          total += list.length;
        }
      }
      if (!total) {
        setError('勾选文件均未解析出题目');
        return;
      }
      setMessage(`已解析勾选文件，共 ${total} 题草稿，请核对后保存入库`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'AI 解析失败');
    } finally {
      setParsing(false);
    }
  };

  if (!Number.isFinite(paperId) || paperId <= 0) {
    return <Text type="body">无效的试卷 ID</Text>;
  }

  if (loading) {
    return <Thinking variant="page" label="加载题目…" />;
  }

  return (
    <Stack gap={5} style={{ maxWidth: '56rem', marginInline: 'auto' }} padding={0}>
      <Stack direction="horizontal" gap={3} vAlign="center" hAlign="between">
        <Stack direction="horizontal" gap={3} vAlign="center">
          <Button
            label="返回"
            icon={<ArrowLeft size={16} />}
            variant="secondary"
            size="sm"
            isIconOnly
            onClick={() => navigate('/content/alevel-papers')}
          />
          <div>
            <Text type="display-2" as="h1">
              题目录入
            </Text>
            <Text type="supporting" color="secondary">
              {paperTitle} · 共 {questions.length} 题 · 满分 {totalScore}
            </Text>
          </div>
        </Stack>
        <Stack direction="horizontal" gap={2}>
          <Button
            label="手动加题"
            icon={<Plus size={16} />}
            variant="secondary"
            size="sm"
            onClick={addBlank}
          />
          <Button
            label={saving ? '保存中…' : '保存入库'}
            icon={<Save size={16} />}
            variant="primary"
            size="sm"
            isDisabled={saving || parsing}
            isLoading={saving}
            onClick={() => void handleSave(true)}
          />
        </Stack>
      </Stack>

      {/* 文件上传：试题 + 评分细则（多文件） */}
      <Card padding={5}>
        <Stack gap={3}>
          <Text type="label" weight="medium">
            上传试题与评分细则
          </Text>
          <Text type="supporting" color="secondary">
            支持多个 PDF。主文件用于学生下载；AI 拆题时请在下方勾选要参与解析的文件。
          </Text>
          <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
            <input
              ref={qpInputRef}
              type="file"
              accept="application/pdf,.pdf"
              multiple
              style={{ display: 'none' }}
              onChange={(e) => {
                if (e.target.files?.length) void handleUploadFiles(e.target.files, 'qp');
              }}
            />
            <input
              ref={msInputRef}
              type="file"
              accept="application/pdf,.pdf"
              multiple
              style={{ display: 'none' }}
              onChange={(e) => {
                if (e.target.files?.length) void handleUploadFiles(e.target.files, 'ms');
              }}
            />
            <Button
              label={uploading ? '上传中…' : '上传试题 PDF'}
              icon={<FileUp size={16} />}
              variant="secondary"
              isDisabled={uploading || parsing}
              isLoading={uploading}
              onClick={() => qpInputRef.current?.click()}
            />
            <Button
              label={uploading ? '上传中…' : '上传评分细则 PDF'}
              icon={<FileUp size={16} />}
              variant="secondary"
              isDisabled={uploading || parsing}
              isLoading={uploading}
              onClick={() => msInputRef.current?.click()}
            />
          </Stack>

          {sourceFiles.length === 0 ? (
            <Text type="supporting" color="secondary">
              尚未上传文件。请上传至少一份试题 PDF。
            </Text>
          ) : (
            <Stack gap={2}>
              <SourceFileGroup
                title={`试题 Question Paper（${qpFiles.length}）`}
                files={qpFiles}
                onToggle={toggleFileSelected}
                onRemove={(fid) => void removeSourceFile(fid)}
                onSetPrimary={(fid) => void setPrimaryFile(fid)}
                onPreview={(f) => void handlePreview(f)}
              />
              <SourceFileGroup
                title={`评分细则 Mark Scheme（${msFiles.length}）`}
                files={msFiles}
                onToggle={toggleFileSelected}
                onRemove={(fid) => void removeSourceFile(fid)}
                onSetPrimary={(fid) => void setPrimaryFile(fid)}
                onPreview={(f) => void handlePreview(f)}
              />
            </Stack>
          )}
        </Stack>
      </Card>

      {/* AI 解析：对勾选文件拆题 */}
      <Card padding={5}>
        <Stack gap={3}>
          <Stack direction="horizontal" gap={2} vAlign="center">
            <Sparkles size={18} />
            <Text type="label" weight="medium">
              AI 解析拆题（勾选文件）
            </Text>
          </Stack>
          <Text type="supporting" color="secondary">
            仅对下方勾选的文件进行拆题。推荐 Agents（QP + MS）；多份试题会依次解析后合并为草稿。
          </Text>

          {sourceFiles.length > 0 && (
            <Stack gap={2}>
              <Stack direction="horizontal" gap={2} vAlign="center" style={{ flexWrap: 'wrap' }}>
                <Text type="supporting" color="secondary">
                  已勾选 {selectedQp.length} 试题 / {selectedMs.length} 评分细则
                </Text>
                <Button
                  label="全选"
                  variant="ghost"
                  size="sm"
                  onClick={() => setAllSelected(true)}
                />
                <Button
                  label="全不选"
                  variant="ghost"
                  size="sm"
                  onClick={() => setAllSelected(false)}
                />
              </Stack>
              <div
                style={{
                  border: '1px solid var(--geist-gray-200, #e5e5e5)',
                  borderRadius: 8,
                  padding: '8px 12px',
                  maxHeight: 220,
                  overflow: 'auto',
                }}
              >
                <Stack gap={1}>
                  {sourceFiles.map((f) => (
                    <label
                      key={f.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        fontSize: 13,
                        cursor: 'pointer',
                        padding: '4px 0',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={f.selected}
                        onChange={(e) => toggleFileSelected(f.id, e.target.checked)}
                      />
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          color: f.kind === 'qp' ? '#2563eb' : '#059669',
                          minWidth: 28,
                        }}
                      >
                        {f.kind === 'qp' ? '试题' : '细则'}
                      </span>
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {f.name}
                        {f.primary ? ' · 主文件' : ''}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          void handlePreview(f);
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#2563eb',
                          cursor: 'pointer',
                          fontSize: 13,
                          padding: 0,
                          textDecoration: 'underline',
                        }}
                      >
                        预览
                      </button>
                    </label>
                  ))}
                </Stack>
              </div>
            </Stack>
          )}

          <Stack direction="horizontal" gap={3} style={{ flexWrap: 'wrap' }} vAlign="end">
            <div style={{ minWidth: 120 }}>
              <NumberInput
                label="解析页数上限"
                value={agentsMaxPages}
                onChange={(v) => setAgentsMaxPages(Math.max(1, Math.min(40, Number(v) || 8)))}
              />
            </div>
            <div style={{ minWidth: 180 }}>
              <TextInput
                label="examCode（可选）"
                value={agentsExamCode}
                onChange={setAgentsExamCode}
                placeholder="如 9231_s21_11"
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
                checked={agentsUseMock}
                onChange={(e) => setAgentsUseMock(e.target.checked)}
              />
              强制 Mock（不花额度）
            </label>
          </Stack>

          <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
            <Button
              label={agentsBusy ? 'Agents 拆题中…' : 'Agents 拆题 → 草稿'}
              icon={<Sparkles size={16} />}
              variant="primary"
              isDisabled={parsing || agentsBusy || !selectedQp.length}
              isLoading={agentsBusy}
              onClick={() => void handleAgentsIngest({ commit: false })}
            />
            <Button
              label="拆题并直接入库"
              variant="secondary"
              isDisabled={parsing || agentsBusy || !selectedQp.length}
              onClick={() => {
                if (
                  window.confirm(
                    '将用 Agents 结果替换/写入本题库（replace）。建议先「拆题→草稿」人工核对。仍要直接入库？',
                  )
                ) {
                  void handleAgentsIngest({ commit: true });
                }
              }}
            />
            <Button
              label="旧版解析勾选文件"
              variant="ghost"
              isDisabled={parsing || agentsBusy || !selectedFiles.length}
              onClick={() => void handleParseSelectedViaAi()}
            />
          </Stack>

          <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
            <input
              ref={auxFileRef}
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp,image/*"
              capture="environment"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleAuxFile(f);
              }}
            />
            <Button
              label={parsing && !agentsBusy ? 'AI 解析中…' : '拍照 / 图片解析'}
              icon={<Camera size={16} />}
              variant="ghost"
              isDisabled={parsing}
              onClick={() => {
                if (auxFileRef.current) {
                  auxFileRef.current.accept = 'image/jpeg,image/png,image/webp,image/*';
                  auxFileRef.current.click();
                }
              }}
            />
            <Button
              label="粘贴文本解析"
              variant="ghost"
              isDisabled={parsing}
              onClick={() => setShowPaste((v) => !v)}
            />
          </Stack>

          {showPaste && (
            <Stack gap={2}>
              <TextArea
                label="卷面 / OCR 文本"
                value={pasteText}
                onChange={setPasteText}
                rows={6}
                placeholder="粘贴题目文本、mark scheme 等…"
              />
              <Button
                label={parsing ? '解析中…' : '开始解析文本'}
                variant="primary"
                size="sm"
                isDisabled={parsing}
                onClick={() => void handlePasteParse()}
              />
            </Stack>
          )}

          {parsing && (
            <Thinking
              variant="inline"
              label={
                agentsBusy
                  ? `Agents 正在解析勾选文件（${selectedQp.length} 试题）…`
                  : 'DeepSeek 正在识别题目结构…'
              }
            />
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
        </Stack>
      </Card>

      {/* 题目列表 */}
      {questions.length === 0 ? (
        <Card padding={6}>
          <Stack gap={3} hAlign="center">
            <Text type="body" color="secondary">
              暂无题目。可上传文件后 AI 拆题，或点击「手动加题」。
            </Text>
            <Button label="手动加题" icon={<Plus size={16} />} onClick={addBlank} />
          </Stack>
        </Card>
      ) : (
        <Stack gap={3}>
          {questions.map((q, idx) => {
            const key = q.id ?? idx;
            const open = expandedId === key;
            return (
              <Card key={String(key)} padding={4}>
                <Stack gap={3}>
                  <Stack direction="horizontal" hAlign="between" vAlign="center">
                    <button
                      type="button"
                      onClick={() => setExpandedId(open ? null : key)}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        textAlign: 'left',
                        flex: 1,
                        padding: 0,
                      }}
                    >
                      <Text type="label" weight="medium">
                        第 {q.sortOrder} 题 · {TYPE_LABEL[q.questionType]} · {q.score} 分
                      </Text>
                      <Text
                        type="supporting"
                        color="secondary"
                        style={{
                          display: 'block',
                          marginTop: 4,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          maxWidth: '40rem',
                        }}
                      >
                        {q.stem || '（空题干）'}
                      </Text>
                    </button>
                    <Button
                      label="删除"
                      icon={<Trash2 size={14} />}
                      variant="ghost"
                      size="sm"
                      onClick={() => removeAt(idx)}
                    />
                  </Stack>

                  {open && (
                    <Stack gap={3}>
                      <Stack direction="horizontal" gap={3} style={{ flexWrap: 'wrap' }}>
                        <Selector
                          label="题型"
                          options={[...TYPE_OPTIONS]}
                          value={q.questionType}
                          onChange={(value) =>
                            updateQuestion(idx, {
                              questionType: value as QuestionType,
                            })
                          }
                        />
                        <NumberInput
                          label="满分"
                          value={q.score}
                          onChange={(value) => updateQuestion(idx, { score: value ?? 0 })}
                        />
                        <NumberInput
                          label="排序"
                          value={q.sortOrder}
                          onChange={(value) => updateQuestion(idx, { sortOrder: value ?? idx + 1 })}
                        />
                        {(q.questionType === 'essay' || q.questionType === 'proof') && (
                          <Selector
                            label="子类型"
                            options={['', 'short_answer', 'long_answer', 'calculation']}
                            value={q.subtype || ''}
                            onChange={(value) =>
                              updateQuestion(idx, { subtype: value || undefined })
                            }
                          />
                        )}
                      </Stack>
                      <TextArea
                        label="题干"
                        value={q.stem}
                        onChange={(value) => updateQuestion(idx, { stem: value })}
                        rows={4}
                        isRequired
                      />
                      {q.questionType === 'choice' && (
                        <Stack gap={2}>
                          <Text type="label" color="secondary">
                            选项
                          </Text>
                          {(q.options ?? []).map((opt, oi) => (
                            <Stack key={opt.key || oi} direction="horizontal" gap={2}>
                              <TextInput
                                label="键"
                                value={opt.key}
                                onChange={(value) => {
                                  const options = [...(q.options ?? [])];
                                  options[oi] = { ...options[oi], key: value };
                                  updateQuestion(idx, { options });
                                }}
                                style={{ width: 64 }}
                              />
                              <TextInput
                                label="内容"
                                value={opt.label}
                                onChange={(value) => {
                                  const options = [...(q.options ?? [])];
                                  options[oi] = { ...options[oi], label: value };
                                  updateQuestion(idx, { options });
                                }}
                                style={{ flex: 1 }}
                              />
                            </Stack>
                          ))}
                          <TextInput
                            label="标准答案（如 A 或 A,C）"
                            value={q.answerJson || ''}
                            onChange={(value) => updateQuestion(idx, { answerJson: value })}
                          />
                        </Stack>
                      )}
                      {q.questionType === 'fill' && (
                        <TextInput
                          label='标准答案 JSON（如 ["2","3"] 或 2,3）'
                          value={q.answerJson || ''}
                          onChange={(value) => updateQuestion(idx, { answerJson: value })}
                        />
                      )}
                      {(q.questionType === 'essay' || q.questionType === 'proof') && (
                        <>
                          <TextArea
                            label="评分细则 JSON（scoring_criteria）"
                            value={q.scoringCriteria || ''}
                            onChange={(value) => updateQuestion(idx, { scoringCriteria: value })}
                            rows={4}
                            placeholder='[{"criterionId":"c1","criterion":"关键步骤","maxScore":4}]'
                          />
                          <TextArea
                            label="参考答案 / 步骤"
                            value={q.referenceAnswer || ''}
                            onChange={(value) => updateQuestion(idx, { referenceAnswer: value })}
                            rows={3}
                          />
                        </>
                      )}
                    </Stack>
                  )}
                </Stack>
              </Card>
            );
          })}
        </Stack>
      )}

      <Stack direction="horizontal" gap={2} hAlign="end">
        <Button
          label="返回试卷列表"
          variant="secondary"
          onClick={() => navigate('/content/alevel-papers')}
        />
        <Button
          label={saving ? '保存中…' : '保存入库'}
          variant="primary"
          isDisabled={saving || questions.length === 0}
          isLoading={saving}
          onClick={() => void handleSave(true)}
        />
      </Stack>
    </Stack>
  );
}

function targetKindLabel(kind?: SourceKind) {
  return kind === 'ms' ? '评分细则' : '试题';
}

function SourceFileGroup({
  title,
  files,
  onToggle,
  onRemove,
  onSetPrimary,
  onPreview,
}: {
  title: string;
  files: SourceFile[];
  onToggle: (id: string, selected: boolean) => void;
  onRemove: (id: string) => void;
  onSetPrimary: (id: string) => void;
  onPreview: (f: SourceFile) => void;
}) {
  if (!files.length) {
    return (
      <Text type="supporting" color="secondary">
        {title}：无
      </Text>
    );
  }
  return (
    <Stack gap={1}>
      <Text type="supporting" weight="medium">
        {title}
      </Text>
      {files.map((f) => (
        <Stack
          key={f.id}
          direction="horizontal"
          gap={2}
          vAlign="center"
          style={{
            padding: '6px 8px',
            borderRadius: 6,
            background: 'var(--geist-gray-50, #fafafa)',
            flexWrap: 'wrap',
          }}
        >
          <input
            type="checkbox"
            checked={f.selected}
            onChange={(e) => onToggle(f.id, e.target.checked)}
            title="参与 AI 解析"
          />
          <Text type="supporting" style={{ flex: 1, minWidth: 120 }}>
            {f.name}
            {f.primary ? (
              <span style={{ marginLeft: 6, color: '#2563eb', fontSize: 12 }}>主文件</span>
            ) : null}
          </Text>
          <Button label="预览" variant="ghost" size="sm" onClick={() => onPreview(f)} />
          {!f.primary && (
            <Button
              label="设为主文件"
              variant="ghost"
              size="sm"
              onClick={() => onSetPrimary(f.id)}
            />
          )}
          <Button
            label="移除"
            icon={<Trash2 size={14} />}
            variant="ghost"
            size="sm"
            onClick={() => onRemove(f.id)}
          />
        </Stack>
      ))}
    </Stack>
  );
}
