import { Link, useNavigate, useParams } from 'react-router-dom';
import { Card, Grid, Heading, RadarChart, BarChart, Stack, Text, Thinking } from '@qhxh/ui';
import { IELTS_SUBJECT_LABELS } from '@qhxh/types';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import { useIeltsReport } from '../../features/ielts/hooks/useIeltsReport';
import { formatScore } from '../../features/ielts/utils/score';
import '../../features/ielts/exam.css';

export default function PracticeReportPage() {
  const { recordId = '' } = useParams();
  const navigate = useNavigate();
  const { data: report, isLoading } = useIeltsReport(recordId);

  if (isLoading) return <Thinking variant="page" />;
  if (!report) {
    return (
      <IeltsPageShell>
        <div className="shell-empty">
          <p className="shell-kicker">
            <i />
            练习报告
          </p>
          <h1 className="shell-display">报告不存在</h1>
          <p>这份练习记录可能已删除，或链接已失效。</p>
          <Link to="/ielts/practice" className="shell-cta shell-cta-sm">
            返回真题练习
          </Link>
        </div>
      </IeltsPageShell>
    );
  }

  const subjects = Array.isArray(report.subjects) ? report.subjects : [];
  const radarData = subjects.map((s) => ({
    subject: IELTS_SUBJECT_LABELS[s.subject] ?? s.subject,
    score: s.score,
  }));

  const barData = subjects.map((s) => ({
    name: IELTS_SUBJECT_LABELS[s.subject] ?? s.subject,
    value: Math.round((s.durationSeconds ?? 0) / 60),
  }));

  return (
    <IeltsPageShell>
      <Stack gap={1}>
        <Text type="supporting">
          <Link to="/ielts/practice" className="shell-link">
            真题练习
          </Link>
          {' / 练习报告'}
        </Text>
        <Stack
          direction="horizontal"
          hAlign="between"
          vAlign="center"
          wrap="wrap"
          style={{ gap: 12 }}
        >
          <Heading level={1} className="shell-display">
            {report.title}
          </Heading>
          <button
            type="button"
            className="shell-cta shell-cta-sm"
            onClick={() => navigate(`/ielts/practice/${report.setId}`)}
          >
            再次练习
          </button>
        </Stack>
        <Text type="supporting">生成时间：{new Date(report.generatedAt).toLocaleString()}</Text>
      </Stack>

      <Card padding={6}>
        <Stack gap={2} vAlign="center" style={{ textAlign: 'center' }}>
          <Text type="label" color="secondary">
            Band Score
          </Text>
          <div className="exam-score">{formatScore(report.bandScore)}</div>
          <Text type="supporting">
            {report.details && report.subjects?.[0]?.totalCount
              ? `正确 ${report.subjects[0].correctCount ?? '—'}/${report.subjects[0].totalCount} · `
              : null}
            客观分 {formatScore(report.totalScore, 0)} · 用时{' '}
            {Math.round(report.durationSeconds / 60)} 分钟
          </Text>
        </Stack>
      </Card>

      <Grid columns={{ minWidth: 160, max: 4 }} gap={3}>
        {subjects.map((s) => (
          <Card key={s.subject} padding={4}>
            <Stack gap={1}>
              <Text type="label" color="secondary">
                {IELTS_SUBJECT_LABELS[s.subject]}
              </Text>
              <Heading level={2}>{formatScore(s.score)}</Heading>
              <Text type="supporting">
                {s.totalCount ? `${s.correctCount ?? 0}/${s.totalCount} 题 · ` : null}
                {Math.round((s.durationSeconds ?? 0) / 60)} 分钟
              </Text>
            </Stack>
          </Card>
        ))}
      </Grid>

      <Grid columns={{ minWidth: 300, max: 2 }} gap={4}>
        <Card padding={4}>
          <Heading level={4} style={{ marginBottom: 12 }}>
            四科雷达图
          </Heading>
          <RadarChart data={radarData} dataKey="score" angleKey="subject" height={280} />
        </Card>
        <Card padding={4}>
          <Heading level={4} style={{ marginBottom: 12 }}>
            各科用时（分钟）
          </Heading>
          <BarChart data={barData} height={280} />
        </Card>
      </Grid>

      <Card padding={4}>
        <Heading level={4} style={{ marginBottom: 12 }}>
          知识点掌握度
        </Heading>
        <Stack gap={2}>
          {(report.knowledgePoints ?? []).map((kp) => (
            <Stack
              key={kp.id}
              direction="horizontal"
              hAlign="between"
              style={{
                paddingBlock: 8,
                borderBottom: '1px solid var(--shell-hairline-strong, #00000014)',
              }}
            >
              <Text type="body">
                {kp.name}（{IELTS_SUBJECT_LABELS[kp.subject]}）
              </Text>
              <Text type="supporting">
                掌握度 {Math.round(kp.mastery * 100)}% · 错 {kp.wrongCount} 次
              </Text>
            </Stack>
          ))}
        </Stack>
      </Card>

      {report.wrongQuestions?.length > 0 && (
        <Card padding={4}>
          <Heading level={4} style={{ marginBottom: 12 }}>
            错题回顾
          </Heading>
          <Stack gap={2}>
            {report.wrongQuestions.map((wq) => (
              <Stack
                key={wq.wqId}
                direction="horizontal"
                hAlign="between"
                vAlign="center"
                style={{
                  paddingBlock: 8,
                  borderBottom: '1px solid var(--shell-hairline-strong, #00000014)',
                }}
              >
                <Text type="body" style={{ flex: 1 }}>
                  {wq.stem}
                </Text>
                <button
                  type="button"
                  className="shell-cta shell-cta-sm shell-cta-ghost"
                  onClick={() => navigate(`/ielts/wrong-questions/${wq.wqId}`)}
                >
                  查看解析
                </button>
              </Stack>
            ))}
          </Stack>
        </Card>
      )}

      {report.details && (
        <Card padding={0}>
          <div
            style={{
              padding: '12px 16px',
              borderBottom: '1px solid var(--shell-hairline-strong, #00000014)',
            }}
          >
            <Heading level={4}>答题详情</Heading>
          </div>
          {report.details.map((d, idx) => (
            <div
              key={d.questionId}
              style={{
                padding: 16,
                borderBottom: '1px solid var(--shell-hairline-strong, #00000014)',
              }}
            >
              <Stack direction="horizontal" hAlign="between">
                <Text type="label" weight="medium">
                  Question {idx + 1}
                </Text>
                <Text type="label" className={d.correct ? 'exam-result-ok' : 'exam-result-bad'}>
                  {d.correct ? '正确' : '错误'} · {d.score} 分
                </Text>
              </Stack>
              {!d.correct && (
                <Stack gap={1} style={{ marginTop: 8 }}>
                  <Text type="supporting">你的答案：{String(d.userAnswer ?? '—')}</Text>
                  <Text type="supporting">正确答案：{String(d.correctAnswer ?? '—')}</Text>
                  {d.explanation && <Text type="supporting">解析：{d.explanation}</Text>}
                </Stack>
              )}
            </div>
          ))}
        </Card>
      )}

      {report.aiFeedback && (
        <Card padding={4}>
          <Stack gap={3}>
            <Heading level={4}>AI 评语</Heading>
            <Text type="body">{report.aiFeedback.overall}</Text>
            <Grid columns={{ minWidth: 140, max: 4 }} gap={2}>
              {report.aiFeedback.dimensions.map((dim) => (
                <Card key={dim.key} padding={3}>
                  <Text type="supporting">{dim.label}</Text>
                  <Heading level={3}>{formatScore(dim.score)}</Heading>
                </Card>
              ))}
            </Grid>
            <Stack gap={1}>
              <Text type="label" weight="medium">
                改进建议
              </Text>
              {report.aiFeedback.suggestions.map((s) => (
                <Text key={s} type="supporting">
                  · {s}
                </Text>
              ))}
            </Stack>
          </Stack>
        </Card>
      )}
    </IeltsPageShell>
  );
}
