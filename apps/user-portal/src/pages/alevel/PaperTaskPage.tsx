import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Clock, Download, FileText, Lock, Sparkles, Trash2, Upload } from 'lucide-react';
import { Button, NumberInput, Text, Thinking } from '@qhxh/ui';
import type { AlevelSubmissionAsset } from '@qhxh/types';
import { AlevelEmpty, AlevelPageShell } from '../../features/alevel/components/AlevelPageShell';
import {
  downloadPaperFile,
  openDownloadLink,
  usePaperPractice,
  usePaperTaskMeta,
  useSavePaperAssets,
  useStartPaperTask,
  useSubmitPaperTask,
} from '../../features/alevel/hooks/usePaperTask';
import {
  useAgentsJudgeStatus,
  useRunAgentsJudge,
} from '../../features/alevel/hooks/usePaperAgents';
import { formatDuration, seasonLabel, subjectLabel } from '../../features/alevel/utils/labels';
import { apiClient } from '../../lib/api';
import { unwrapApiData } from '../../features/alevel/utils/apiResult';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import { useMembership } from '../../features/ielts/hooks/useMembership';
import '../../features/alevel/alevel.css';

const MAX_FILE_BYTES = 20 * 1024 * 1024;

function statusLabel(status?: string) {
  if (status === 'submitted' || status === 'completed') return '已提交';
  if (status === 'in_progress') return '进行中';
  return '未开始';
}

export default function PaperTaskPage() {
  const { paperId: paperIdParam } = useParams<{ paperId: string }>();
  const paperId = Number(paperIdParam);
  const navigate = useNavigate();
  const { isAuthenticated, canPractice } = useMembership();
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [practiceId, setPracticeId] = useState<number | null>(null);
  const [localAssets, setLocalAssets] = useState<AlevelSubmissionAsset[]>([]);
  const [selfScore, setSelfScore] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const tickRef = useRef<number | null>(null);

  const metaQ = usePaperTaskMeta(Number.isFinite(paperId) ? paperId : undefined);
  const meta = metaQ.data;
  const practiceQ = usePaperPractice(practiceId);
  const practice = practiceQ.data;

  const startMut = useStartPaperTask();
  const saveMut = useSavePaperAssets(practiceId ?? undefined);
  const submitMut = useSubmitPaperTask(practiceId ?? undefined);

  const locked = Boolean(meta?.locked) || (!meta?.isFree && !canPractice);
  const submitted =
    practice?.status === 'submitted' ||
    practice?.status === 'completed' ||
    Boolean(practice?.msUnlocked);

  const judgeMut = useRunAgentsJudge(practiceId ?? undefined);
  const judgeStatusQ = useAgentsJudgeStatus(submitted ? practiceId : undefined);

  // 恢复进行中的任务
  useEffect(() => {
    if (meta?.latestPracticeId && meta.latestStatus === 'in_progress') {
      setPracticeId(Number(meta.latestPracticeId));
    } else if (
      meta?.latestPracticeId &&
      (meta.latestStatus === 'submitted' || meta.latestStatus === 'completed')
    ) {
      setPracticeId(Number(meta.latestPracticeId));
    }
  }, [meta?.latestPracticeId, meta?.latestStatus]);

  useEffect(() => {
    if (practice?.assets?.length) {
      setLocalAssets(practice.assets);
    }
    if (practice?.selfScore != null) {
      setSelfScore(Number(practice.selfScore));
    }
  }, [practice?.assets, practice?.selfScore]);

  // 计时：进行中从 startedAt 推算
  useEffect(() => {
    if (tickRef.current) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
    if (!practice || practice.status !== 'in_progress' || !practice.startedAt) {
      if (practice?.durationSeconds != null) setElapsed(practice.durationSeconds);
      return;
    }
    const started = new Date(practice.startedAt).getTime();
    const update = () => setElapsed(Math.max(0, Math.floor((Date.now() - started) / 1000)));
    update();
    tickRef.current = window.setInterval(update, 1000);
    return () => {
      if (tickRef.current) window.clearInterval(tickRef.current);
    };
  }, [practice?.status, practice?.startedAt, practice?.durationSeconds]);

  const canOnline =
    meta &&
    (meta.primaryMode === 'online' || meta.primaryMode === 'both') &&
    Number(meta.questionCount ?? 0) > 0;

  const profile = practice?.taskProfile;

  const handleStart = async () => {
    setError(null);
    if (!isAuthenticated || locked) {
      setUnlockOpen(true);
      return;
    }
    try {
      const id = await startMut.mutateAsync(paperId);
      setPracticeId(id);
    } catch (e) {
      setError(e instanceof Error ? e.message : '开始任务失败');
    }
  };

  const handleDownloadQp = async () => {
    setError(null);
    if (!isAuthenticated || locked) {
      setUnlockOpen(true);
      return;
    }
    try {
      if (!practiceId) {
        const id = await startMut.mutateAsync(paperId);
        setPracticeId(id);
      }
      const link = await downloadPaperFile(paperId, 'question-paper');
      openDownloadLink(link);
    } catch (e) {
      setError(e instanceof Error ? e.message : '下载试题失败（可能尚未配置试题文件）');
    }
  };

  const handleDownloadMs = async () => {
    setError(null);
    try {
      const link = await downloadPaperFile(paperId, 'mark-scheme');
      openDownloadLink(link);
    } catch (e) {
      setError(e instanceof Error ? e.message : '暂不可下载评分细则（需先提交答卷）');
    }
  };

  const uploadFile = async (file: File) => {
    if (file.size > MAX_FILE_BYTES) {
      setError('单文件不超过 20MB');
      return;
    }
    const okType =
      file.type.startsWith('image/') ||
      file.type === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf');
    if (!okType) {
      setError('仅支持图片或 PDF');
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await apiClient.post('/resource/oss/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const data = unwrapApiData<{ url: string }>(res);
      const asset: AlevelSubmissionAsset = {
        url: data.url,
        fileName: file.name,
        contentType: file.type || (file.name.endsWith('.pdf') ? 'application/pdf' : 'image/*'),
        sortOrder: localAssets.length,
        uploadedAt: new Date().toISOString(),
      };
      const next = [...localAssets, asset];
      setLocalAssets(next);
      if (practiceId) {
        await saveMut.mutateAsync(next);
      }
    } catch {
      setError('上传失败，请重试');
    } finally {
      setUploading(false);
    }
  };

  const removeAsset = async (index: number) => {
    const next = localAssets.filter((_, i) => i !== index).map((a, i) => ({ ...a, sortOrder: i }));
    setLocalAssets(next);
    if (practiceId && practice?.status === 'in_progress') {
      try {
        await saveMut.mutateAsync(next);
      } catch {
        setError('同步删除失败');
      }
    }
  };

  const handleSubmit = async () => {
    setError(null);
    if (!practiceId) {
      setError('请先开始任务');
      return;
    }
    if (localAssets.length === 0) {
      setError('请至少上传一份答卷（图片或 PDF）');
      return;
    }
    try {
      // 提交前再同步一次资产
      await saveMut.mutateAsync(localAssets);
      await submitMut.mutateAsync({
        durationSeconds: elapsed,
        selfScore: selfScore ?? undefined,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : '提交失败');
    }
  };

  const handleAgentsJudge = async () => {
    setError(null);
    if (!practiceId) return;
    try {
      await judgeMut.mutateAsync({});
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'AI 研判失败。请确认本卷已在管理端拆题入库，且 Agents 服务已启动。',
      );
    }
  };

  const judgeStatusStr = String(
    (judgeMut.data && 'status' in judgeMut.data ? judgeMut.data.status : undefined) ??
      judgeStatusQ.data?.agentsJudge?.status ??
      '',
  );
  const judgeDone = ['done', 'partial', 'success'].includes(judgeStatusStr);
  const aiScore =
    (judgeMut.data?.totalScore as number | undefined) ??
    judgeStatusQ.data?.agentsJudge?.totalScore ??
    judgeStatusQ.data?.scoreTotal ??
    practice?.score;
  const aiMax =
    (judgeMut.data?.maxScore as number | undefined) ??
    judgeStatusQ.data?.agentsJudge?.maxScore ??
    judgeStatusQ.data?.maxScoreTotal ??
    practice?.totalScore;

  if (!Number.isFinite(paperId)) {
    return (
      <AlevelPageShell>
        <AlevelEmpty kicker="试卷任务" title="试卷无效" description="请从真题列表重新进入。" />
      </AlevelPageShell>
    );
  }

  if (metaQ.isLoading) {
    return <Thinking variant="page" label="加载试卷任务…" />;
  }

  if (metaQ.isError) {
    return (
      <AlevelPageShell>
        <AlevelEmpty
          kicker="试卷任务"
          title="加载试卷失败"
          description="请检查网络后重试。若仍异常，请返回列表再进入。"
          action={
            <button
              type="button"
              className="shell-cta shell-cta-sm"
              onClick={() => navigate('/alevel/practice')}
            >
              返回列表
            </button>
          }
        />
      </AlevelPageShell>
    );
  }

  if (!meta) {
    return (
      <AlevelPageShell>
        <AlevelEmpty
          kicker="试卷任务"
          title="试卷不存在"
          description="该卷不在题库中或已下架。请从真题列表重新选择。"
          action={
            <button
              type="button"
              className="shell-cta shell-cta-sm"
              onClick={() => navigate('/alevel/practice')}
            >
              返回列表
            </button>
          }
        />
      </AlevelPageShell>
    );
  }

  const phase = submitted ? 'submitted' : practiceId ? 'in_progress' : 'idle';

  return (
    <AlevelPageShell maxWidth={800}>
      <div className="alevel-hero">
        <div>
          <div className="shell-kicker">
            <i /> 试卷任务
          </div>
          <h1 className="shell-display">{meta.title || '试卷任务'}</h1>
          <p className="alevel-hero-desc">
            {[
              subjectLabel(meta.subject as never),
              meta.year,
              seasonLabel(meta.season as never),
              meta.paperNumber,
            ]
              .filter(Boolean)
              .join(' · ')}
            {meta.durationSeconds ? ` · 建议 ${formatDuration(Number(meta.durationSeconds))}` : ''}
            {meta.totalScore != null ? ` · 满分 ${meta.totalScore}` : ''}
          </p>
        </div>
        <span className={`alevel-badge ${phase === 'submitted' ? 'paid' : ''}`}>
          {statusLabel(phase === 'idle' ? undefined : phase)}
        </span>
      </div>

      <div className="alevel-task-panel">
        <Text type="supporting" color="secondary">
          下载试题后在线下完成整卷，再一次上传答卷。提交后解锁 Mark Scheme，并可发起 AI
          分题研判与综合建议（需本卷已在管理端拆题入库）。
        </Text>

        <div className="alevel-task-actions">
          {phase === 'idle' && (
            <button
              type="button"
              className="shell-cta"
              onClick={() => void handleStart()}
              disabled={startMut.isPending}
            >
              {startMut.isPending ? '开始中…' : '开始任务'}
            </button>
          )}
          <Button
            label="下载试题 PDF"
            variant="secondary"
            icon={<Download size={16} />}
            onClick={() => void handleDownloadQp()}
            isDisabled={!meta.hasQuestionPaper && phase === 'idle'}
          />
          {phase !== 'idle' && (
            <span className="alevel-task-timer">
              <Clock size={14} /> {formatDuration(elapsed)}
            </span>
          )}
        </div>

        {!meta.hasQuestionPaper && (
          <Text type="supporting" color="secondary">
            试题文件尚未配置，请联系管理员在后台上传 Question Paper。
          </Text>
        )}

        {phase === 'in_progress' && (
          <section className="alevel-task-section">
            <div className="alevel-section-title">上传答卷（整卷）</div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*,application/pdf,.pdf"
              multiple
              style={{ display: 'none' }}
              onChange={(e) => {
                const files = e.target.files;
                if (!files) return;
                void (async () => {
                  for (const f of Array.from(files)) {
                    await uploadFile(f);
                  }
                  e.target.value = '';
                })();
              }}
            />
            <Button
              label={uploading ? '上传中…' : '添加图片 / PDF'}
              variant="secondary"
              icon={<Upload size={16} />}
              onClick={() => fileRef.current?.click()}
              isDisabled={uploading || saveMut.isPending}
            />
            {localAssets.length === 0 ? (
              <Text type="supporting" color="secondary">
                尚未上传。建议按页顺序添加手写卷照片或整份 PDF。
              </Text>
            ) : (
              <ul className="alevel-asset-list">
                {localAssets.map((a, idx) => (
                  <li key={`${a.url}-${idx}`} className="alevel-asset-item">
                    <span className="alevel-asset-name">
                      {idx + 1}. {a.fileName || a.url.slice(-32)}
                    </span>
                    <div className="alevel-asset-ops">
                      <a href={a.url} target="_blank" rel="noreferrer">
                        预览
                      </a>
                      <button type="button" onClick={() => void removeAsset(idx)} aria-label="删除">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="alevel-task-actions">
              <button
                type="button"
                className="shell-cta"
                onClick={() => void handleSubmit()}
                disabled={submitMut.isPending || localAssets.length === 0}
              >
                {submitMut.isPending ? '提交中…' : '提交答卷'}
              </button>
            </div>
          </section>
        )}

        {submitted && practice && (
          <section className="alevel-task-section">
            <div className="alevel-section-title">任务完成</div>
            <div className="alevel-profile-card">
              <div>
                <strong>用时</strong>
                <div>{formatDuration(practice.durationSeconds ?? elapsed)}</div>
              </div>
              <div>
                <strong>答卷页数</strong>
                <div>{practice.assets?.length ?? localAssets.length}</div>
              </div>
              <div>
                <strong>AI 研判</strong>
                <div>
                  {judgeMut.isPending
                    ? '进行中…'
                    : judgeDone
                      ? `已完成${aiScore != null ? ` ${aiScore}/${aiMax ?? '—'}` : ''}`
                      : '未请求 / 可发起'}
                </div>
              </div>
              {profile?.completedAt && (
                <div>
                  <strong>完成时间</strong>
                  <div>{new Date(profile.completedAt).toLocaleString()}</div>
                </div>
              )}
            </div>

            {judgeMut.isPending && (
              <Thinking variant="inline" label="AI 正在按 Mark Scheme 分题研判，请稍候…" />
            )}

            <div className="alevel-task-actions">
              <button
                type="button"
                className="shell-cta"
                onClick={() => void handleDownloadMs()}
                disabled={!meta.hasMarkScheme}
              >
                {meta.hasMarkScheme ? (
                  <FileText size={16} aria-hidden />
                ) : (
                  <Lock size={16} aria-hidden />
                )}
                {meta.hasMarkScheme ? '下载评分细则' : '评分细则未配置'}
              </button>
              <button
                type="button"
                className="shell-cta shell-cta-ghost"
                onClick={() => void handleAgentsJudge()}
                disabled={judgeMut.isPending}
              >
                <Sparkles size={16} aria-hidden />
                {judgeMut.isPending ? '研判中…' : judgeDone ? '重新 AI 研判' : '开始 AI 研判'}
              </button>
              <Button
                variant="secondary"
                label="分题复盘 / 综合建议"
                onClick={() => navigate(`/alevel/practice/task/${practice.id}/review`)}
              />
              <Button
                variant="ghost"
                label="任务报告"
                onClick={() => navigate(`/alevel/report/${practice.id}`)}
              />
            </div>

            <div style={{ maxWidth: 200 }}>
              <NumberInput
                label="自评分（可选，对照 MS 后填写）"
                value={selfScore}
                onChange={setSelfScore}
              />
              <Button
                size="sm"
                variant="ghost"
                label="保存自评分"
                onClick={() =>
                  void submitMut.mutateAsync({
                    durationSeconds: practice.durationSeconds ?? elapsed,
                    selfScore: selfScore ?? undefined,
                  })
                }
              />
            </div>

            <Text type="supporting" color="secondary">
              {judgeDone
                ? 'AI 分题研判已写入。可进入「分题复盘 / 综合建议」查看题干、标准答案、细则与改进建议。'
                : practice.aiFeedback ||
                  '答卷已回收，Mark Scheme 已解锁。可下载 MS 自批，或在本卷已拆题入库后发起 AI 研判。'}
            </Text>
          </section>
        )}

        {error && (
          <Text type="supporting" className="alevel-danger">
            {error}
          </Text>
        )}

        <div className="alevel-task-actions">
          <Button
            variant="ghost"
            size="sm"
            label="返回真题列表"
            onClick={() => navigate('/alevel/practice')}
          />
          {canOnline && (
            <Button
              variant="ghost"
              size="sm"
              label="在线小题练习（辅）"
              onClick={() => navigate(`/alevel/practice/${paperId}`)}
            />
          )}
        </div>
      </div>

      <UnlockDialog open={unlockOpen} onOpenChange={setUnlockOpen} />
    </AlevelPageShell>
  );
}
