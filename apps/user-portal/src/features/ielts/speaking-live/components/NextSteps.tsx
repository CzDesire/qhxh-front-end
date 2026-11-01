import { Card, Heading, Stack, Text } from '@qhxh/ui';
import { Link } from 'react-router-dom';
import type { SpeakingEvidence } from './EvidenceList';

export interface NextStepsProps {
  suggestions: SpeakingEvidence[];
  /** 由四项派生的最弱项；没有分项数据时为 null。 */
  weakest: { label: string; band: string } | null;
  attemptId: string;
}

function genericSteps(weakest: NextStepsProps['weakest']): string[] {
  const steps = [
    '再考一次：用同一套 Part 2 题目把 2 分钟说满，先练结构再练流利。',
    weakest
      ? `优先练「${weakest.label}」：把下面证据里的原句改写一遍，再录音对比。`
      : '把下面证据里的原句改写一遍，再录音对比。',
  ];
  steps.push('回听本场录音，挑 3 个长停顿换成本周新学的连接词。');
  return steps;
}

/**
 * 报告第 8 块：3 条建议 + 再考一次 + 请老师复盘。
 * 优先用服务端 suggestions[].text；不足 3 条时补通用练习动作，不编分数。
 */
export function NextSteps({ suggestions, weakest, attemptId }: NextStepsProps) {
  const fromServer = suggestions
    .map((item) => item.text?.trim() ?? '')
    .filter((text) => text.length > 0);
  const steps = Array.from(new Set([...fromServer, ...genericSteps(weakest)])).slice(0, 3);

  return (
    <Card padding={4}>
      <Stack gap={3}>
        <Heading level={3}>下一步</Heading>
        <Stack gap={2} as="ol" style={{ margin: 0, paddingLeft: 20 }}>
          {steps.map((step) => (
            <li key={step}>
              <Text type="body">{step}</Text>
            </li>
          ))}
        </Stack>
        <Stack direction="horizontal" gap={2} wrap="wrap">
          <Link to="/ielts/speaking" className="shell-cta shell-cta-sm">
            再考一次
          </Link>
          <Link
            to={`/ielts/records/${encodeURIComponent(attemptId)}`}
            className="shell-cta shell-cta-sm shell-cta-ghost"
          >
            请老师复盘
          </Link>
        </Stack>
        <Text type="supporting">
          老师复盘会在批改后出现在学习记录里；本页不会自动把分数同步给老师。
        </Text>
      </Stack>
    </Card>
  );
}
