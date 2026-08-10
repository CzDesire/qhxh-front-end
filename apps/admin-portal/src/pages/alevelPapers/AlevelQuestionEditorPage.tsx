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

type QuestionType = 'choice' | 'fill' | 'essay' | 'proof';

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

export default function AlevelQuestionEditorPage() {
  const { id } = useParams();
  const paperId = Number(id);
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const [paperTitle, setPaperTitle] = useState(`试卷 #${id}`);
  const [questions, setQuestions] = useState<DraftQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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

  const load = useCallback(async () => {
    if (!Number.isFinite(paperId) || paperId <= 0) return;
    setLoading(true);
    setError(null);
    try {
      // paper meta from list
      try {
        const papers = await apiClient.get(adminPath('alevel-papers'));
        const rows = Array.isArray(papers)
          ? papers
          : ((papers as { rows?: unknown[] })?.rows ?? []);
        const p = (rows as { id: number; title?: string }[]).find((x) => Number(x.id) === paperId);
        if (p?.title) setPaperTitle(p.title);
      } catch {
        // ignore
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
    if (mode === 'replace' || questions.length === 0) {
      setQuestions(mapped);
      if (mapped[0]) setExpandedId(mapped[0].id ?? null);
    } else {
      const base = questions.length;
      const appended = mapped.map((q, i) => ({
        ...q,
        id: `tmp-ai-${Date.now()}-${i}`,
        sortOrder: base + i + 1,
      }));
      setQuestions((prev) => [...prev, ...appended]);
    }
  };

  const handleFile = async (file: File) => {
    setParsing(true);
    setError(null);
    setMessage(null);
    try {
      const form = new FormData();
      form.append('file', file);
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      form.append('fileType', isPdf ? 'pdf' : 'image');
      // Content-Type 由 @qhxh/api request 拦截器对 FormData 自动清除（避免 application/json）
      // AI 解析可能 1–3 分钟；过短会导致 axios 超时 → 前端显示「网络异常」、后端 Broken pipe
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
      if (fileRef.current) fileRef.current.value = '';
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

  /** Agents 整卷拆题：依赖试卷已配置 QP/MS，或后端同机 local 路径 */
  const handleAgentsIngest = async (opts?: { commit?: boolean }) => {
    setAgentsBusy(true);
    setParsing(true);
    setError(null);
    setMessage(null);
    try {
      const body: Record<string, unknown> = {
        maxPages: agentsMaxPages,
        useMock: agentsUseMock,
        commit: Boolean(opts?.commit),
        replace: Boolean(opts?.commit),
      };
      if (agentsExamCode.trim()) body.examCode = agentsExamCode.trim();
      const res = await apiClient.post(adminPath('alevel-papers', paperId, 'agents-ingest'), body, {
        timeout: 600_000,
      });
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
        setError(
          `Agents 未返回题目（status=${data?.status ?? '—'}）。请确认：1) 试卷已上传 QP/MS；2) qhxh-ai-agents 已启动；3) 或改用 mock 试跑。`,
        );
        return;
      }
      mergeDrafts(list, 'replace');
      const warn =
        data.warnings && data.warnings.length ? ` 警告：${data.warnings.join('; ')}` : '';
      setMessage(
        (data.message || `Agents 拆题得到 ${list.length} 题草稿${data.mock ? '（mock）' : ''}`) +
          (data.committed ? ' · 已入库' : ' · 请核对后点「保存入库」') +
          warn,
      );
      if (data.committed) {
        await load();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Agents 拆题失败（检查 agents 服务与 QP/MS 配置）');
    } finally {
      setAgentsBusy(false);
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

      {/* Agents 整卷拆题（主路径） */}
      <Card padding={5}>
        <Stack gap={3}>
          <Stack direction="horizontal" gap={2} vAlign="center">
            <Sparkles size={18} />
            <Text type="label" weight="medium">
              Agents 整卷拆题（推荐 · QP + Mark Scheme）
            </Text>
          </Stack>
          <Text type="supporting" color="secondary">
            调用 qhxh-ai-agents：对本卷已配置的 Question Paper / Mark Scheme 做 OCR
            并结构化为分题草稿（题干、满分、细则）。结果进入下方编辑区，人工核对后「保存入库」。
            扫描版 PDF 较慢，请预留数分钟。
          </Text>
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
              isDisabled={parsing || agentsBusy}
              isLoading={agentsBusy}
              onClick={() => void handleAgentsIngest({ commit: false })}
            />
            <Button
              label="拆题并直接入库"
              variant="secondary"
              isDisabled={parsing || agentsBusy}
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
          </Stack>
        </Stack>
      </Card>

      {/* AI 导入区（辅路径） */}
      <Card padding={5}>
        <Stack gap={3}>
          <Stack direction="horizontal" gap={2} vAlign="center">
            <Sparkles size={18} />
            <Text type="label" weight="medium">
              辅路径：上传 PDF/图片/粘贴文本解析
            </Text>
          </Stack>
          <Text type="supporting" color="secondary">
            旧版直连解析。扫描 PDF 无文字层时请优先用上方 Agents 整卷拆题。解析结果进入下方编辑区。
          </Text>
          <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
            <input
              ref={fileRef}
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp,image/*"
              capture="environment"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFile(f);
              }}
            />
            <Button
              label={parsing && !agentsBusy ? 'AI 解析中…' : '上传 PDF'}
              icon={<FileUp size={16} />}
              variant="secondary"
              isDisabled={parsing}
              onClick={() => {
                if (fileRef.current) {
                  fileRef.current.accept = 'application/pdf';
                  fileRef.current.click();
                }
              }}
            />
            <Button
              label={parsing && !agentsBusy ? 'AI 解析中…' : '拍照 / 图片'}
              icon={<Camera size={16} />}
              variant="secondary"
              isDisabled={parsing}
              onClick={() => {
                if (fileRef.current) {
                  fileRef.current.accept = 'image/jpeg,image/png,image/webp,image/*';
                  fileRef.current.click();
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
                  ? 'Agents 正在 OCR + 结构化整卷（可能需数分钟）…'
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
              暂无题目。可 AI 导入，或点击「手动加题」。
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
