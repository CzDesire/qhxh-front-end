import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Stack, Text } from '@qhxh/ui';
import {
  reportJumpPath,
  type IeltsPdfIssue,
  type IeltsPdfIssueLevel,
  type IeltsPdfReportData,
  type IeltsPdfSkill,
} from '../../features/content/api/ieltsPdfIngest';

const SKILL_LABEL: Record<string, string> = {
  listening: '听力',
  reading: '阅读',
  writing: '写作',
  speaking: '口语',
};

const SECTION_WORD: Record<IeltsPdfSkill, string> = {
  listening: 'Part',
  reading: 'Passage',
  writing: 'Task',
  speaking: 'Part',
};

const SKILL_ORDER: Record<IeltsPdfSkill, number> = {
  listening: 0,
  reading: 1,
  writing: 2,
  speaking: 3,
};

interface IssueGroup {
  key: string;
  skill: string;
  section: number | null;
  label: string;
  issues: IeltsPdfIssue[];
  errorCount: number;
  warnCount: number;
  defaultOpen: boolean;
}

function sectionLabel(skill: string, section: number | null): string {
  const base = SKILL_LABEL[skill] || skill || '未知科目';
  if (section == null) return base;
  if (skill === 'listening' || skill === 'reading' || skill === 'writing' || skill === 'speaking') {
    return `${base} ${SECTION_WORD[skill]} ${section}`;
  }
  return `${base} 第 ${section} 部分`;
}

function groupIssues(issues: IeltsPdfIssue[]): IssueGroup[] {
  const map = new Map<string, IssueGroup>();
  for (const issue of issues) {
    const skill = issue.skill || 'unknown';
    const key = `${skill}:${issue.section ?? 'all'}`;
    let group = map.get(key);
    if (!group) {
      group = {
        key,
        skill,
        section: issue.section,
        label: sectionLabel(skill, issue.section),
        issues: [],
        errorCount: 0,
        warnCount: 0,
        defaultOpen: false,
      };
      map.set(key, group);
    }
    group.issues.push(issue);
    if (issue.level === 'error') group.errorCount += 1;
    if (issue.level === 'warn') group.warnCount += 1;
  }
  for (const group of map.values()) {
    group.defaultOpen = group.errorCount > 0 || group.warnCount > 0;
  }
  return [...map.values()].sort((a, b) => {
    const rankA = a.skill in SKILL_ORDER ? SKILL_ORDER[a.skill as IeltsPdfSkill] : 99;
    const rankB = b.skill in SKILL_ORDER ? SKILL_ORDER[b.skill as IeltsPdfSkill] : 99;
    if (rankA !== rankB) return rankA - rankB;
    return (a.section ?? 999) - (b.section ?? 999);
  });
}

function levelColor(level: IeltsPdfIssueLevel): string {
  if (level === 'error') return 'var(--geist-red-700, #fc0035)';
  if (level === 'warn') return 'var(--geist-amber-700, #b45309)';
  return 'var(--geist-blue-700, #2563eb)';
}

function levelText(level: IeltsPdfIssueLevel): string {
  if (level === 'error') return '错误';
  if (level === 'warn') return '警告';
  return '提示';
}

export function IeltsPdfReport({
  setId,
  report,
  onJump,
}: {
  setId: number;
  report: IeltsPdfReportData;
  onJump?: (link: string) => void;
}) {
  const navigate = useNavigate();
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const groups = groupIssues(report.issues);
  const { summary } = report;
  const failures = summary.readiness.failures;

  const jumpTo = (issue: IeltsPdfIssue) => {
    const link = reportJumpPath(setId, issue.skill, issue.section, issue.questionNo);
    if (!link) return;
    if (onJump) onJump(link);
    else navigate(link);
  };

  const toggleGroup = (group: IssueGroup) => {
    const isOpen = closed[group.key] === undefined ? group.defaultOpen : !closed[group.key];
    setClosed((prev) => ({ ...prev, [group.key]: isOpen }));
  };

  return (
    <Stack gap={3}>
      <Stack
        direction="horizontal"
        gap={2}
        vAlign="center"
        style={{ flexWrap: 'wrap', justifyContent: 'space-between' }}
      >
        <Text type="large">解析报告</Text>
        <Text type="supporting">{`报告版本 v${report.version}`}</Text>
      </Stack>

      <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
        <Badge label={`页数 ${summary.pages}`} />
        <Badge
          label={`听力 ${summary.listening.sections} 段/${summary.listening.units} 单元/${summary.listening.answers} 答案`}
          variant={summary.listening.issues > 0 ? 'warning' : 'neutral'}
        />
        <Badge
          label={`阅读 ${summary.reading.sections} 段/${summary.reading.units} 单元/${summary.reading.answers} 答案`}
          variant={summary.reading.issues > 0 ? 'warning' : 'neutral'}
        />
        <Badge
          label={`写作 ${summary.writing.tasks} 题/${summary.writing.images} 图`}
          variant={summary.writing.issues > 0 ? 'warning' : 'neutral'}
        />
        <Badge label={`review 字段 ${summary.reviewFields}`} />
        {summary.speaking.parts > 0 ? (
          <Badge label={`口语 ${summary.speaking.parts} 部分`} />
        ) : null}
      </Stack>

      {failures.length > 0 ? (
        <Stack gap={1}>
          <Text type="label">上架清单未通过</Text>
          {failures.map((failure, index) => (
            <Text key={`${failure.code}-${failure.path}-${index}`} type="supporting">
              {failure.path ? `${failure.message}（${failure.path}）` : failure.message}
            </Text>
          ))}
        </Stack>
      ) : summary.readiness.passed ? (
        <Text type="supporting">上架清单已通过。</Text>
      ) : null}

      {groups.length === 0 ? (
        <Text type="supporting">没有发现明显问题。</Text>
      ) : (
        <Stack gap={2}>
          {groups.map((group) => {
            const isOpen = closed[group.key] === undefined ? group.defaultOpen : !closed[group.key];
            const variant =
              group.errorCount > 0 ? 'error' : group.warnCount > 0 ? 'warning' : 'info';
            return (
              <Stack
                key={group.key}
                gap={1}
                style={{
                  border: '1px solid var(--geist-gray-200, #e5e5e5)',
                  borderRadius: 8,
                  overflow: 'hidden',
                }}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleGroup(group)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    width: '100%',
                    padding: '10px 12px',
                    border: 'none',
                    background: 'var(--geist-gray-50, #fafafa)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    flexWrap: 'wrap',
                  }}
                >
                  <Text type="label" weight="medium">
                    {`${isOpen ? '▾' : '▸'} ${group.label}`}
                  </Text>
                  <Badge label={`${group.issues.length} 条`} variant={variant} />
                  {group.errorCount > 0 ? (
                    <Text type="supporting" style={{ color: levelColor('error') }}>
                      {`错误 ${group.errorCount}`}
                    </Text>
                  ) : null}
                  {group.warnCount > 0 ? (
                    <Text type="supporting" style={{ color: levelColor('warn') }}>
                      {`警告 ${group.warnCount}`}
                    </Text>
                  ) : null}
                </button>

                {isOpen ? (
                  <Stack gap={2} style={{ padding: '4px 12px 12px' }}>
                    {group.issues.map((issue, index) => {
                      const link = reportJumpPath(
                        setId,
                        issue.skill,
                        issue.section,
                        issue.questionNo,
                      );
                      const row = (
                        <Stack gap={1}>
                          <Stack
                            direction="horizontal"
                            gap={2}
                            vAlign="center"
                            style={{ flexWrap: 'wrap' }}
                          >
                            <span
                              aria-hidden="true"
                              style={{
                                width: 8,
                                height: 8,
                                borderRadius: '50%',
                                backgroundColor: levelColor(issue.level),
                                flex: '0 0 auto',
                              }}
                            />
                            <Text type="supporting" style={{ color: levelColor(issue.level) }}>
                              {levelText(issue.level)}
                            </Text>
                            {issue.questionNo != null ? (
                              <Text type="label" weight="medium">
                                {`第 ${issue.questionNo} 题`}
                              </Text>
                            ) : null}
                            <Text type="body">{issue.message}</Text>
                          </Stack>
                          {issue.suggestion ? (
                            <Text type="supporting" color="secondary">
                              {`建议：${issue.suggestion}`}
                            </Text>
                          ) : null}
                        </Stack>
                      );
                      return (
                        <Stack
                          key={`${issue.code}-${index}`}
                          gap={1}
                          role={link ? 'button' : undefined}
                          tabIndex={link ? 0 : undefined}
                          onClick={link ? () => jumpTo(issue) : undefined}
                          onKeyDown={
                            link
                              ? (event) => {
                                  if (event.key === 'Enter' || event.key === ' ') {
                                    event.preventDefault();
                                    jumpTo(issue);
                                  }
                                }
                              : undefined
                          }
                          style={{
                            padding: '4px 2px',
                            borderRadius: 6,
                            cursor: link ? 'pointer' : 'default',
                          }}
                        >
                          {row}
                        </Stack>
                      );
                    })}
                  </Stack>
                ) : null}
              </Stack>
            );
          })}
        </Stack>
      )}
    </Stack>
  );
}
