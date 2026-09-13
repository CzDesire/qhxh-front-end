import { Card, Section, Stack, Text, Token } from '@qhxh/ui';
import type { AlevelReportDto } from '@qhxh/types';
import { subjectLabel } from '../utils/labels';

interface AIReportCardProps {
  report: AlevelReportDto;
}

export function AIReportCard({ report }: AIReportCardProps) {
  const isPaperTask = report.mode === 'paper_task';

  return (
    <Stack gap={5}>
      <div className="alevel-score-hero">
        <Stack gap={2}>
          <Text type="label" color="secondary">
            {report.subject ? subjectLabel(report.subject) : 'A-Level'} · {report.title}
          </Text>
          <div className="score">
            {isPaperTask && report.selfScore == null && !report.score
              ? '—'
              : (report.selfScore ?? report.score)}
            <span> / {report.totalScore || '—'}</span>
          </div>
          <Text type="supporting">
            {isPaperTask
              ? `试卷任务 · ${report.judgeStatus === 'not_requested' ? 'AI 未请求' : report.judgeStatus || ''}`
              : `Request ID: ${report.requestId}`}
          </Text>
        </Stack>
        {isPaperTask ? (
          <Token label="任务已完成" color="green" />
        ) : report.manualReview ? (
          <Token label="人工复核中" color="yellow" />
        ) : (
          <Token label="AI 批改完成" color="green" />
        )}
      </div>

      {isPaperTask && (
        <Card padding={4} className="alevel-panel">
          <div className="alevel-section-title">任务画像 v0</div>
          <Stack gap={2} style={{ marginTop: 8 }}>
            <Text type="body" color="secondary">
              用时：
              {report.durationSeconds != null
                ? `${Math.round(report.durationSeconds / 60)} 分钟`
                : '—'}
            </Text>
            <Text type="body" color="secondary">
              答卷资产：{report.assets?.length ?? report.taskProfile?.assetCount ?? 0} 份
            </Text>
            <Text type="body" color="secondary">
              Mark Scheme：{report.msUnlocked ? '已解锁' : '未解锁'}
            </Text>
            <Text type="body" color="secondary">
              AI 研判：本版未启用（judgeStatus={report.judgeStatus || 'not_requested'}）
            </Text>
          </Stack>
        </Card>
      )}

      <Card padding={4} className="alevel-panel">
        <Stack gap={2}>
          <div className="alevel-section-title">{isPaperTask ? '完成说明' : 'AI 总评'}</div>
          <Text type="body" color="secondary" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
            {report.aiFeedback ||
              (isPaperTask
                ? '答卷已回收。请对照 Mark Scheme 自批；AI 辅助研判将单独上线。'
                : '暂无评语')}
          </Text>
        </Stack>
      </Card>

      {report.knowledgeStats && report.knowledgeStats.length > 0 && (
        <Card padding={4} className="alevel-panel">
          <div className="alevel-section-title">知识点掌握度</div>
          <Stack gap={3} style={{ marginTop: 8 }}>
            {report.knowledgeStats.map((item) => (
              <div key={item.name}>
                <Stack direction="horizontal" hAlign="between" vAlign="center">
                  <Text type="label" weight="medium">
                    {item.name}
                  </Text>
                  <Text type="label" color="secondary">
                    {item.mastery}%
                  </Text>
                </Stack>
                <div className="alevel-mastery" style={{ marginTop: 6 }}>
                  <span style={{ width: `${Math.min(100, Math.max(0, item.mastery))}%` }} />
                </div>
              </div>
            ))}
          </Stack>
        </Card>
      )}

      <Card padding={0} className="alevel-panel">
        <Section padding={4} dividers={['bottom']}>
          <Text type="label" weight="medium">
            分题批改
          </Text>
        </Section>
        <Stack>
          {report.corrections.map((item, idx) => {
            const kpText = (item.knowledgePoints ?? [])
              .map((k) => (typeof k === 'string' ? k : String(k)))
              .join(' / ');
            return (
              <Section key={`${item.questionId}-${idx}`} padding={4} dividers={['bottom']}>
                <Stack direction="horizontal" hAlign="between" vAlign="center">
                  <Text type="label" weight="medium">
                    第 {idx + 1} 题{kpText ? ` · ${kpText}` : ''}
                  </Text>
                  <Text type="label" weight="medium">
                    {item.score}
                    {item.maxScore != null ? ` / ${item.maxScore}` : ''} 分
                  </Text>
                </Stack>
                <Text type="body" color="secondary" style={{ marginTop: 6, lineHeight: 1.55 }}>
                  {item.comment || '—'}
                </Text>
              </Section>
            );
          })}
        </Stack>
      </Card>
    </Stack>
  );
}
