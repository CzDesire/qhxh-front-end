import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Card, Stack, Text, Thinking, Token } from '@qhxh/ui';
import type { AgentsAdviceContent, PaperQuestionReview } from '@qhxh/types';
import { ChevronDown, ChevronRight, Sparkles } from 'lucide-react';
import { AlevelEmpty, AlevelPageShell } from '../../features/alevel/components/AlevelPageShell';
import {
  usePaperReview,
  useRunAgentsAdvice,
  useRunAgentsJudge,
} from '../../features/alevel/hooks/usePaperAgents';
import { usePaperPractice } from '../../features/alevel/hooks/usePaperTask';
import '../../features/alevel/alevel.css';

function criteriaText(raw: unknown): string {
  if (raw == null) return '';
  if (typeof raw === 'string') return raw;
  try {
    return JSON.stringify(raw, null, 2);
  } catch {
    return String(raw);
  }
}

function breakdownLines(aiResult: Record<string, unknown> | null | undefined): string[] {
  if (!aiResult) return [];
  const bd = aiResult.breakdown;
  if (!Array.isArray(bd)) return [];
  return bd.map((b, i) => {
    if (!b || typeof b !== 'object') return String(b);
    const o = b as Record<string, unknown>;
    const desc = String(o.description ?? o.criterion ?? o.criterionId ?? `点${i + 1}`);
    const marks = o.marks ?? o.score ?? 0;
    const max = o.maxMarks ?? o.maxScore ?? '';
    const comment = o.comment ? ` — ${o.comment}` : '';
    return `${desc}: ${marks}${max !== '' ? ` / ${max}` : ''}${comment}`;
  });
}

function AdviceBlock({ advice }: { advice: AgentsAdviceContent }) {
  const lists: Array<{ title: string; items?: string[] }> = [
    { title: '优势', items: advice.strengths },
    { title: '薄弱点', items: advice.weaknesses },
    { title: '知识点缺口', items: advice.knowledgeGaps },
    { title: '失分模式', items: advice.lossPatterns },
    { title: '复习计划', items: advice.studyPlan },
    { title: '下一步', items: advice.nextActions },
  ];
  return (
    <Stack gap={3}>
      {advice.overallSummary && (
        <Text type="body" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.65 }}>
          {advice.overallSummary}
        </Text>
      )}
      {(advice.estimatedTotal != null || advice.estimatedMax != null) && (
        <Text type="supporting" color="secondary">
          估计总分：{advice.estimatedTotal ?? '—'} / {advice.estimatedMax ?? '—'}
        </Text>
      )}
      {lists.map(
        (block) =>
          block.items &&
          block.items.length > 0 && (
            <div key={block.title}>
              <Text type="label" weight="medium">
                {block.title}
              </Text>
              <ul className="alevel-advice-list">
                {block.items.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>
          ),
      )}
      {advice.gradeHint && (
        <Text type="supporting" color="secondary">
          等级参考：{advice.gradeHint}
        </Text>
      )}
    </Stack>
  );
}

function ReviewItem({ item }: { item: PaperQuestionReview }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ai = (item.aiResult ?? null) as Record<string, unknown> | null;
  const comment = ai ? String(ai.overallComment ?? ai.overall_comment ?? '') : '';
  const errors = Array.isArray(ai?.errors) ? (ai!.errors as unknown[]) : [];
  const lines = breakdownLines(ai);

  const status =
    item.aiStatus === 'not_judged'
      ? { label: '未研判', color: 'gray' as const }
      : item.aiStatus === 'manual_review'
        ? { label: '待人工', color: 'yellow' as const }
        : item.aiStatus === 'success' || item.aiStatus === 'partial'
          ? { label: '已研判', color: 'green' as const }
          : { label: item.aiStatus || '—', color: 'gray' as const };

  return (
    <Card padding={4} className="alevel-review-card alevel-panel">
      <button type="button" className="alevel-review-head" onClick={() => setOpen((v) => !v)}>
        <span className="alevel-review-head-left">
          {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          <Text type="label" weight="medium">
            第 {item.sortOrder ?? item.questionId} 题
          </Text>
          <Token label={status.label} color={status.color} />
        </span>
        <Text type="label" weight="medium">
          {item.score != null ? item.score : '—'}
          <span style={{ color: 'var(--shell-muted, #656565)', fontWeight: 400 }}>
            {' '}
            / {item.maxScore ?? '—'}
          </span>
        </Text>
      </button>
      {open && (
        <Stack gap={3} style={{ marginTop: 12 }}>
          <div>
            <Text type="label" color="secondary">
              题干{item.questionNo ? ` · Q${item.questionNo}` : ''}
            </Text>
            {(item.stemImageUrls ?? []).length > 0 ? (
              <Stack gap={2} style={{ marginTop: 8 }}>
                {(item.stemImageUrls ?? []).map((url, i) => (
                  <img
                    key={`${url}-${i}`}
                    src={url}
                    alt={`第 ${item.sortOrder ?? item.questionId} 题切图 ${i + 1}`}
                    style={{
                      width: '100%',
                      maxHeight: 640,
                      objectFit: 'contain',
                      background: 'var(--shell-surface, #ffffff)',
                      borderRadius: 'var(--shell-radius, 4px)',
                      border: '1px solid var(--shell-hairline-strong, #00000014)',
                    }}
                  />
                ))}
              </Stack>
            ) : (
              <Text type="body" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                {item.stem || '（无题干）'}
              </Text>
            )}
          </div>
          {(item.msImageUrls ?? []).length > 0 && (
            <div>
              <Text type="label" color="secondary">
                评分细则截图
              </Text>
              <Stack gap={2} style={{ marginTop: 8 }}>
                {(item.msImageUrls ?? []).map((url, i) => (
                  <img
                    key={`${url}-ms-${i}`}
                    src={url}
                    alt={`细则 ${i + 1}`}
                    style={{
                      width: '100%',
                      maxHeight: 480,
                      objectFit: 'contain',
                      background: 'var(--shell-surface, #ffffff)',
                      borderRadius: 'var(--shell-radius, 4px)',
                      border: '1px solid var(--shell-hairline-strong, #00000014)',
                    }}
                  />
                ))}
              </Stack>
            </div>
          )}
          {item.referenceAnswer && (
            <div>
              <Text type="label" color="secondary">
                标准答案 / 参考步骤
              </Text>
              <Text type="body" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                {item.referenceAnswer}
              </Text>
            </div>
          )}
          {item.scoringCriteria != null && criteriaText(item.scoringCriteria) && (
            <div>
              <Text type="label" color="secondary">
                评分细则
              </Text>
              <pre className="alevel-criteria-pre">{criteriaText(item.scoringCriteria)}</pre>
            </div>
          )}
          {comment && (
            <div>
              <Text type="label" color="secondary">
                AI 评语
              </Text>
              <Text type="body" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                {comment}
              </Text>
            </div>
          )}
          {lines.length > 0 && (
            <div>
              <Text type="label" color="secondary">
                得分点
              </Text>
              <ul className="alevel-advice-list">
                {lines.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ul>
            </div>
          )}
          {errors.length > 0 && (
            <div>
              <Text type="label" color="secondary">
                问题
              </Text>
              <ul className="alevel-advice-list">
                {errors.map((e, i) => (
                  <li key={i}>{typeof e === 'string' ? e : JSON.stringify(e)}</li>
                ))}
              </ul>
            </div>
          )}
          {item.aiStatus === 'not_judged' && (
            <Text type="supporting" color="secondary">
              本题尚未 AI 研判。请返回任务页点击「开始 AI 研判」。
            </Text>
          )}
          {item.score != null &&
            item.maxScore != null &&
            item.score < item.maxScore &&
            item.questionId != null && (
              <Button
                size="sm"
                variant="secondary"
                label="去错题本复盘"
                onClick={() => navigate(`/alevel/wrong-questions?questionId=${item.questionId}`)}
              />
            )}
        </Stack>
      )}
    </Card>
  );
}

export default function PaperTaskReviewPage() {
  const { practiceId: rawId } = useParams<{ practiceId: string }>();
  const practiceId = Number(rawId);
  const navigate = useNavigate();
  const practiceQ = usePaperPractice(Number.isFinite(practiceId) ? practiceId : undefined);
  const reviewQ = usePaperReview(Number.isFinite(practiceId) ? practiceId : undefined);
  const judgeMut = useRunAgentsJudge(Number.isFinite(practiceId) ? practiceId : undefined);
  const adviceMut = useRunAgentsAdvice(Number.isFinite(practiceId) ? practiceId : undefined);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'review' | 'advice'>('review');

  const advice = useMemo(() => {
    const fromBundle = reviewQ.data?.agentsAdvice?.advice;
    if (fromBundle) return fromBundle;
    return adviceMut.data?.advice ?? null;
  }, [reviewQ.data?.agentsAdvice, adviceMut.data]);

  const judgeSummary = reviewQ.data?.agentsJudge;
  const totalScore =
    judgeSummary?.totalScore ??
    practiceQ.data?.score ??
    (judgeMut.data?.totalScore != null ? Number(judgeMut.data.totalScore) : null);
  const maxScore =
    judgeSummary?.maxScore ??
    practiceQ.data?.totalScore ??
    (judgeMut.data?.maxScore != null ? Number(judgeMut.data.maxScore) : null);

  const runJudge = async () => {
    setError(null);
    try {
      await judgeMut.mutateAsync({});
      setTab('review');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'AI 研判失败');
    }
  };

  const runAdvice = async () => {
    setError(null);
    try {
      await adviceMut.mutateAsync({});
      setTab('advice');
    } catch (e) {
      setError(e instanceof Error ? e.message : '生成综合建议失败（请先完成分题研判）');
    }
  };

  if (!Number.isFinite(practiceId)) {
    return (
      <AlevelPageShell>
        <AlevelEmpty kicker="复盘" title="无效任务" description="请从试卷任务页进入。" />
      </AlevelPageShell>
    );
  }

  if (practiceQ.isLoading || reviewQ.isLoading) {
    return <Thinking variant="page" label="加载复盘…" />;
  }

  if (practiceQ.isError || reviewQ.isError) {
    return (
      <AlevelPageShell>
        <AlevelEmpty
          kicker="复盘"
          title="无法加载复盘"
          description="请确认已交卷，且该卷已结构化入库题目。未拆题时只能下载整卷评分细则。"
          action={
            <button type="button" className="shell-cta shell-cta-sm" onClick={() => navigate(-1)}>
              返回
            </button>
          }
        />
      </AlevelPageShell>
    );
  }

  const items = reviewQ.data?.items ?? [];
  const busy = judgeMut.isPending || adviceMut.isPending;

  return (
    <AlevelPageShell maxWidth={840}>
      <div className="alevel-hero">
        <div>
          <div className="shell-kicker">
            <i /> 分题复盘
          </div>
          <h1 className="shell-display">分题复盘与综合建议</h1>
          <p className="alevel-hero-desc">
            {practiceQ.data?.title || `任务 #${practiceId}`}
            {totalScore != null || maxScore != null
              ? ` · AI 总分 ${totalScore ?? '—'} / ${maxScore ?? '—'}`
              : ''}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          label="返回任务"
          onClick={() =>
            navigate(
              practiceQ.data?.paperId
                ? `/alevel/practice/${practiceQ.data.paperId}/task`
                : '/alevel/practice',
            )
          }
        />
      </div>

      <div className="alevel-task-panel">
        <Text type="supporting" color="secondary">
          交卷后可对照标准答案与评分细则查看 AI 分题结果；综合建议基于整卷结果生成，不改动单题分数。
        </Text>

        <div className="alevel-task-actions">
          <button
            type="button"
            className="shell-cta"
            onClick={() => void runJudge()}
            disabled={busy}
          >
            <Sparkles size={16} aria-hidden />
            {judgeMut.isPending ? '研判中…' : '重新 AI 分题研判'}
          </button>
          <Button
            label={adviceMut.isPending ? '生成中…' : '生成综合建议'}
            variant="secondary"
            onClick={() => void runAdvice()}
            isDisabled={busy}
            isLoading={adviceMut.isPending}
          />
        </div>

        {(judgeMut.isPending || adviceMut.isPending) && (
          <Thinking
            variant="inline"
            label={
              judgeMut.isPending
                ? 'AI 正在按 Mark Scheme 分题研判（可能需数分钟）…'
                : 'AI 正在生成综合建议…'
            }
          />
        )}

        {error && (
          <Text type="supporting" className="alevel-danger">
            {error}
          </Text>
        )}

        <div className="alevel-review-tabs">
          <button
            type="button"
            className={tab === 'review' ? 'active' : ''}
            onClick={() => setTab('review')}
          >
            分题复盘 ({items.length})
          </button>
          <button
            type="button"
            className={tab === 'advice' ? 'active' : ''}
            onClick={() => setTab('advice')}
          >
            综合建议
          </button>
        </div>

        {tab === 'review' && (
          <Stack gap={3}>
            {items.length === 0 ? (
              <AlevelEmpty
                kicker="复盘"
                title="暂无结构化题目"
                description="请管理员在后台对本卷拆题入库后，再查看分题复盘。你仍可下载整卷评分细则。"
              />
            ) : (
              items.map((item) => <ReviewItem key={item.questionId} item={item} />)
            )}
          </Stack>
        )}

        {tab === 'advice' && (
          <Card padding={5} className="alevel-panel">
            {advice ? (
              <AdviceBlock advice={advice} />
            ) : (
              <Stack gap={3}>
                <Text type="body" color="secondary">
                  尚未生成综合建议。请先完成分题研判，再点击「生成综合建议」。
                </Text>
                <button
                  type="button"
                  className="shell-cta shell-cta-sm"
                  onClick={() => void runAdvice()}
                  disabled={busy}
                >
                  生成综合建议
                </button>
              </Stack>
            )}
          </Card>
        )}
      </div>
    </AlevelPageShell>
  );
}
