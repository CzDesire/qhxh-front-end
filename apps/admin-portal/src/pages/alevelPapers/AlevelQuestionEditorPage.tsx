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
import { ArrowLeft, FileUp, Plus, Sparkles, Trash2 } from 'lucide-react';
import { apiClient } from '../../lib/api';
import { adminPath } from '../../features/content/hooks/useContentCrud';
import {
  AlevelIngestJobPanel,
  ingestAppliedKey,
  isIngestActive,
  type IngestJobView,
} from './AlevelIngestJobPanel';
import {
  openOssPreview,
  signOssUrl,
  toStableOssUrl,
  uploadOssFile,
} from '../../features/content/api/ossUpload';
import { contentPaths } from '../../routes/contentPaths';
import { UNASSIGNED_SUBJECT_KEY, normalizeAlevelSubjectCode } from './subjectFolders';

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
  questionNo?: string;
  stemOcr?: string;
  stemImageUrls?: string[];
  msImageUrls?: string[];
  qpPageStart?: number;
  qpPageEnd?: number;
  cropMetaJson?: string;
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

function parseUrlList(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map((x) => String(x)).filter(Boolean);
  if (typeof raw === 'string' && raw.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) return parsed.map((x) => String(x)).filter(Boolean);
    } catch {
      return [];
    }
  }
  if (typeof raw === 'string' && raw.trim()) return [raw.trim()];
  return [];
}

function emptyQuestion(order: number): DraftQuestion {
  return {
    id: `tmp-${Date.now()}-${order}`,
    sortOrder: order,
    questionType: 'essay',
    stem: `Q${order}`,
    questionNo: String(order),
    stemImageUrls: [],
    msImageUrls: [],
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
    questionNo: raw.questionNo != null ? String(raw.questionNo) : undefined,
    stemOcr: raw.stemOcr != null ? String(raw.stemOcr) : undefined,
    stemImageUrls: parseUrlList(raw.stemImageUrls ?? raw.stemImageUrlsStable),
    msImageUrls: parseUrlList(raw.msImageUrls ?? raw.msImageUrlsStable),
    qpPageStart: raw.qpPageStart != null ? Number(raw.qpPageStart) : undefined,
    qpPageEnd: raw.qpPageEnd != null ? Number(raw.qpPageEnd) : undefined,
    cropMetaJson: raw.cropMetaJson != null ? String(raw.cropMetaJson) : undefined,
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
    questionNo: q.questionNo || undefined,
    stemOcr: q.stemOcr || undefined,
    stemImageUrls: (q.stemImageUrls ?? []).map(toStableOssUrl),
    msImageUrls: (q.msImageUrls ?? []).map(toStableOssUrl),
    qpPageStart: q.qpPageStart ?? undefined,
    qpPageEnd: q.qpPageEnd ?? undefined,
    cropMetaJson: q.cropMetaJson || undefined,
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

  const [paperTitle, setPaperTitle] = useState(`试卷 #${id}`);
  const [paperSubject, setPaperSubject] = useState('');
  const [questions, setQuestions] = useState<DraftQuestion[]>([]);
  const [sourceFiles, setSourceFiles] = useState<SourceFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | number | null>(null);
  const [agentsMaxPages, setAgentsMaxPages] = useState(0);
  const stemImgInputRef = useRef<HTMLInputElement>(null);
  const [stemImgTarget, setStemImgTarget] = useState<{
    idx: number;
    mode: 'replace' | 'append';
  } | null>(null);
  const [agentsUseMock, setAgentsUseMock] = useState(false);
  const [agentsExamCode, setAgentsExamCode] = useState('');
  const [ingestJob, setIngestJob] = useState<IngestJobView | null>(null);
  const [ingestSubmitting, setIngestSubmitting] = useState(false);
  const [ingestCancelling, setIngestCancelling] = useState(false);
  const ingestStartedHere = useRef(false);
  const agentsBusy = ingestSubmitting || isIngestActive(ingestJob?.status);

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
        const papers = await apiClient.get(adminPath('alevel-papers'), {
          params: { pageNum: 1, pageSize: 1000 },
        });
        const rows = Array.isArray(papers)
          ? papers
          : ((papers as { rows?: unknown[] })?.rows ?? []);
        const p = (
          rows as {
            id: number;
            title?: string;
            subject?: string;
            questionPaperUrl?: string;
            markSchemeUrl?: string;
            questionPaperOssId?: number | string;
            markSchemeOssId?: number | string;
          }[]
        ).find((x) => Number(x.id) === paperId);
        if (p?.title) setPaperTitle(p.title);
        if (p?.subject) setPaperSubject(String(p.subject));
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

  const applyIngestDrafts = useCallback(
    (job: IngestJobView) => {
      const drafts = job.questions ?? [];
      if (!drafts.length) return;
      const mapped = drafts.map((d, i) => normalizeFromApi(d, i));
      setQuestions(mapped);
      if (mapped[0]) setExpandedId(mapped[0].id ?? null);
      if (job.id != null) {
        sessionStorage.setItem(ingestAppliedKey(paperId), String(job.id));
      }
      const warn = job.warnings?.length ? ` 警告：${job.warnings.join('; ')}` : '';
      setMessage(
        job.message ||
          `切图完成，得到 ${drafts.length} 题草稿` +
            (job.mock ? '（mock）' : '') +
            (job.committed ? ' · 已入库' : ' · 请核对后点「保存入库」') +
            warn,
      );
    },
    [paperId],
  );

  useEffect(() => {
    if (!Number.isFinite(paperId) || paperId <= 0) return;
    let stopped = false;
    (async () => {
      try {
        const latest = (await apiClient.get(
          adminPath('alevel-papers', paperId, 'agents-ingest', 'latest'),
        )) as IngestJobView;
        if (!stopped && latest && latest.status !== 'idle') {
          setIngestJob(latest);
        }
      } catch {
        // no job yet
      }
    })();
    return () => {
      stopped = true;
    };
  }, [paperId]);

  useEffect(() => {
    if (!ingestJob?.id || !isIngestActive(ingestJob.status)) return;
    let stopped = false;
    const tick = async () => {
      try {
        const next = (await apiClient.get(
          adminPath('alevel-papers', paperId, 'agents-ingest', 'jobs', ingestJob.id!),
        )) as IngestJobView;
        if (!stopped) setIngestJob(next);
      } catch (e) {
        if (!stopped) {
          setError(e instanceof Error ? e.message : '查询切图任务失败');
        }
      }
    };
    void tick();
    const timer = window.setInterval(() => void tick(), 2000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [paperId, ingestJob?.id, ingestJob?.status]);

  useEffect(() => {
    if (!ingestJob || ingestJob.status !== 'done' || loading) return;
    const applied = sessionStorage.getItem(ingestAppliedKey(paperId));
    if (applied === String(ingestJob.id)) return;
    const drafts = ingestJob.questions ?? [];
    if (!drafts.length) return;
    if (ingestStartedHere.current || questions.length === 0) {
      applyIngestDrafts(ingestJob);
      ingestStartedHere.current = false;
      if (ingestJob.committed) {
        void load();
      }
    }
  }, [ingestJob, loading, paperId, questions.length, applyIngestDrafts, load]);

  const totalScore = useMemo(
    () => questions.reduce((s, q) => s + (Number(q.score) || 0), 0),
    [questions],
  );

  const updateQuestion = (idx: number, patch: Partial<DraftQuestion>) => {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  };

  const handleStemImageFile = async (file: File) => {
    if (!stemImgTarget) return;
    const { idx, mode } = stemImgTarget;
    setStemImgTarget(null);
    setUploading(true);
    setError(null);
    try {
      const result = await uploadOssFile(file);
      let url = result.url;
      try {
        url = await signOssUrl(result.url, 14400);
      } catch {
        // 预览签名失败仍用稳定 URL
      }
      setQuestions((prev) =>
        prev.map((q, i) => {
          if (i !== idx) return q;
          const current = q.stemImageUrls ?? [];
          return {
            ...q,
            stemImageUrls: mode === 'replace' ? [url] : [...current, url],
          };
        }),
      );
      setMessage('已更新题干截图');
    } catch (e) {
      setError(e instanceof Error ? e.message : '截图上传失败');
    } finally {
      setUploading(false);
      if (stemImgInputRef.current) stemImgInputRef.current.value = '';
    }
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
        `已上传 ${uploaded.length} 个${kind === 'qp' ? '试题' : '评分细则'}文件（可勾选后提交切图任务）`,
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

  /**
   * 提交异步切图任务（只出草稿，不落库）。多份 QP 由后端顺序处理；刷新后可从 latest 恢复进度。
   */
  const handleAgentsIngest = async () => {
    if (!selectedQp.length) {
      setError('请先勾选至少一个试题文件（Question Paper）再切图');
      return;
    }
    if (isIngestActive(ingestJob?.status)) {
      setError('该试卷已有切图任务在运行，请等待完成或先取消');
      return;
    }
    setIngestSubmitting(true);
    setError(null);
    setMessage(null);
    try {
      const files = selectedQp.map((qp, i) => {
        const ms = selectedMs[i] ?? selectedMs[0];
        const item: Record<string, unknown> = {
          name: qp.name,
          qpUrl: toStableOssUrl(qp.url),
        };
        if (ms?.url) item.msUrl = toStableOssUrl(ms.url);
        return item;
      });
      const body: Record<string, unknown> = {
        files,
        maxPages: agentsMaxPages,
        useMock: agentsUseMock,
        commit: false,
        replace: false,
      };
      if (agentsExamCode.trim()) body.examCode = agentsExamCode.trim();

      const job = (await apiClient.post(
        adminPath('alevel-papers', paperId, 'agents-ingest'),
        body,
        { timeout: 30_000 },
      )) as IngestJobView;
      ingestStartedHere.current = true;
      setIngestJob(job);
      if (job.duplicate) {
        setMessage(job.message || '该试卷已有切图任务在运行，已改为查看现有任务');
      } else if (job.status === 'done' && job.questions?.length) {
        applyIngestDrafts(job);
        if (job.committed) await load();
      } else {
        setMessage(job.message || '切图任务已提交，可离开或刷新，稍后在本页查看进度');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '提交切图任务失败（检查 agents 服务与勾选文件）');
    } finally {
      setIngestSubmitting(false);
    }
  };

  const handleCancelIngest = async () => {
    if (!ingestJob?.id || !isIngestActive(ingestJob.status)) return;
    if (!window.confirm('确定取消当前切图任务？已完成的部分不会写入编辑器。')) return;
    setIngestCancelling(true);
    setError(null);
    try {
      const next = (await apiClient.post(
        adminPath('alevel-papers', paperId, 'agents-ingest', 'jobs', ingestJob.id, 'cancel'),
      )) as IngestJobView;
      setIngestJob(next);
      setMessage('已请求取消切图任务');
    } catch (e) {
      setError(e instanceof Error ? e.message : '取消失败');
    } finally {
      setIngestCancelling(false);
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
      <input
        ref={stemImgInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleStemImageFile(f);
        }}
      />
      <Stack direction="horizontal" gap={3} vAlign="center">
        <Button
          label="返回"
          icon={<ArrowLeft size={16} />}
          variant="secondary"
          size="sm"
          isIconOnly
          onClick={() =>
            navigate(
              contentPaths.alevelPapersAt(
                normalizeAlevelSubjectCode(paperSubject) || UNASSIGNED_SUBJECT_KEY,
              ),
            )
          }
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

      {/* 文件上传：试题 + 评分细则（多文件） */}
      <Card padding={5}>
        <Stack gap={3}>
          <Text type="label" weight="medium">
            上传试题与评分细则
          </Text>
          <Text type="supporting" color="secondary">
            支持多个 PDF。主文件用于学生下载；切图时请在下方勾选要参与拆题的文件。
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
              isDisabled={uploading || agentsBusy}
              isLoading={uploading}
              onClick={() => qpInputRef.current?.click()}
            />
            <Button
              label={uploading ? '上传中…' : '上传评分细则 PDF'}
              icon={<FileUp size={16} />}
              variant="secondary"
              isDisabled={uploading || agentsBusy}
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

      {/* 切图任务：对勾选文件按题切图，草稿确认后再保存入库 */}
      <Card padding={5}>
        <Stack gap={3}>
          <Stack direction="horizontal" gap={2} vAlign="center">
            <Sparkles size={18} />
            <Text type="label" weight="medium">
              切图任务（勾选文件）
            </Text>
          </Stack>
          <Text type="supporting" color="secondary">
            先切图生成草稿，核对截图无误后再点底部「保存入库」写入题库。提交后可离开或刷新本页查看进度；同一试卷同时只能跑一个任务。推荐勾选试题
            PDF + 评分细则。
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
                label="解析页数上限（0=整卷）"
                value={agentsMaxPages}
                onChange={(v) => setAgentsMaxPages(Math.max(0, Math.min(40, Number(v) || 0)))}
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
              label={
                ingestSubmitting
                  ? '提交中…'
                  : isIngestActive(ingestJob?.status)
                    ? '切图任务进行中'
                    : '切图任务'
              }
              icon={<Sparkles size={16} />}
              variant="primary"
              isDisabled={agentsBusy || !selectedQp.length}
              isLoading={ingestSubmitting}
              onClick={() => void handleAgentsIngest()}
            />
          </Stack>

          {ingestJob && ingestJob.status !== 'idle' && (
            <AlevelIngestJobPanel
              job={ingestJob}
              cancelling={ingestCancelling}
              showApply={
                ingestJob.status === 'done' &&
                (ingestJob.questions?.length ?? 0) > 0 &&
                sessionStorage.getItem(ingestAppliedKey(paperId)) !== String(ingestJob.id)
              }
              onCancel={() => void handleCancelIngest()}
              onApply={() => {
                if (
                  questions.length > 0 &&
                  !window.confirm('将用切图草稿替换当前编辑器中的题目？')
                ) {
                  return;
                }
                applyIngestDrafts(ingestJob);
                if (ingestJob.committed) void load();
              }}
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
              暂无题目。可上传试题 PDF
              后提交切图任务，核对草稿后再点底部「保存入库」；也可点底部「手动加题」。
            </Text>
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
                        第 {q.questionNo || q.sortOrder} 题 · {TYPE_LABEL[q.questionType]} ·{' '}
                        {q.score} 分
                        {q.qpPageStart
                          ? ` · p.${q.qpPageStart}${q.qpPageEnd && q.qpPageEnd !== q.qpPageStart ? `–${q.qpPageEnd}` : ''}`
                          : ''}
                      </Text>
                      {q.stemImageUrls?.[0] ? (
                        <img
                          src={q.stemImageUrls[0]}
                          alt={`Q${q.questionNo || q.sortOrder}`}
                          style={{
                            display: 'block',
                            marginTop: 8,
                            maxHeight: 72,
                            maxWidth: '100%',
                            objectFit: 'contain',
                            borderRadius: 4,
                            border: '1px solid var(--geist-gray-200, #e5e5e5)',
                          }}
                        />
                      ) : (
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
                          {q.stem || '（无截图）'}
                        </Text>
                      )}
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
                      <Stack gap={2}>
                        <Text type="label" color="secondary">
                          题干截图
                        </Text>
                        {(q.stemImageUrls ?? []).length === 0 ? (
                          <Text type="supporting" color="secondary">
                            暂无切图。可点「上传截图」，或重新按题切图。
                          </Text>
                        ) : (
                          (q.stemImageUrls ?? []).map((url, ii) => (
                            <Stack key={`${url}-${ii}`} gap={1}>
                              <img
                                src={url}
                                alt={`Q${q.questionNo || q.sortOrder} 切图 ${ii + 1}`}
                                style={{
                                  width: '100%',
                                  maxHeight: 480,
                                  objectFit: 'contain',
                                  background: '#fff',
                                  border: '1px solid var(--geist-gray-200, #e5e5e5)',
                                  borderRadius: 8,
                                }}
                              />
                              <Button
                                label="删除这张"
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  updateQuestion(idx, {
                                    stemImageUrls: (q.stemImageUrls ?? []).filter(
                                      (_, j) => j !== ii,
                                    ),
                                  })
                                }
                              />
                            </Stack>
                          ))
                        )}
                        {(q.msImageUrls ?? []).length > 0 && (
                          <Stack gap={1}>
                            <Text type="label" color="secondary">
                              评分细则截图
                            </Text>
                            {(q.msImageUrls ?? []).map((url, ii) => (
                              <img
                                key={`${url}-ms-${ii}`}
                                src={url}
                                alt={`Q${q.questionNo || q.sortOrder} MS ${ii + 1}`}
                                style={{
                                  width: '100%',
                                  maxHeight: 320,
                                  objectFit: 'contain',
                                  background: '#fff',
                                  border: '1px solid var(--geist-gray-200, #e5e5e5)',
                                  borderRadius: 8,
                                }}
                              />
                            ))}
                          </Stack>
                        )}
                        <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
                          <Button
                            label="换图"
                            variant="secondary"
                            size="sm"
                            isDisabled={uploading}
                            onClick={() => {
                              setStemImgTarget({ idx, mode: 'replace' });
                              stemImgInputRef.current?.click();
                            }}
                          />
                          <Button
                            label="追加截图"
                            variant="ghost"
                            size="sm"
                            isDisabled={uploading}
                            onClick={() => {
                              setStemImgTarget({ idx, mode: 'append' });
                              stemImgInputRef.current?.click();
                            }}
                          />
                        </Stack>
                      </Stack>
                      <TextArea
                        label="检索用题干（可选，展示以截图为准）"
                        value={q.stem}
                        onChange={(value) => updateQuestion(idx, { stem: value })}
                        rows={2}
                      />
                      <TextInput
                        label="卷面题号"
                        value={q.questionNo || ''}
                        onChange={(value) => updateQuestion(idx, { questionNo: value })}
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
          onClick={() =>
            navigate(
              contentPaths.alevelPapersAt(
                normalizeAlevelSubjectCode(paperSubject) || UNASSIGNED_SUBJECT_KEY,
              ),
            )
          }
        />
        <Button label="手动加题" icon={<Plus size={16} />} variant="secondary" onClick={addBlank} />
        <Button
          label={saving ? '保存中…' : '保存入库'}
          variant="primary"
          isDisabled={saving || questions.length === 0 || agentsBusy}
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
            title="参与切图"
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
