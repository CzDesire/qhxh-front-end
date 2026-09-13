import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Grid, Heading, Stack, Text, Thinking } from '@qhxh/ui';
import { RefreshCw } from 'lucide-react';
import { IELTS_SUBJECT_LABELS } from '@qhxh/types';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import { DifficultyStars } from '../../features/ielts/components/DifficultyStars';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import {
  useAIReviewRecommendations,
  useRefreshAIReview,
} from '../../features/ielts/hooks/useAIPractice';
import { useMembership } from '../../features/ielts/hooks/useMembership';

const ACTION_URL_ALLOWLIST = [
  '/ielts/wrong-questions',
  '/ielts/practice',
  '/ielts/ai-practice',
  '/ielts/vocabulary',
];

function isSafeActionUrl(url: string | undefined): url is string {
  if (!url || typeof url !== 'string') return false;
  if (url.startsWith('//') || url.includes('://')) return false;
  return ACTION_URL_ALLOWLIST.some(
    (prefix) => url === prefix || url.startsWith(`${prefix}?`) || url.startsWith(`${prefix}/`),
  );
}

export default function AIReviewPage() {
  const navigate = useNavigate();
  const { canPractice } = useMembership();
  const [unlockOpen, setUnlockOpen] = useState(false);
  const { data, isLoading } = useAIReviewRecommendations();
  const refresh = useRefreshAIReview();
  const [items, setItems] = useState(data);

  if (data && items !== data && !refresh.isPending) {
    // keep local override after refresh
  }

  const list = refresh.data ?? data;

  if (!canPractice) {
    return (
      <IeltsPageShell>
        <div className="shell-empty">
          <p className="shell-kicker">
            <i />
            会员
          </p>
          <h1 className="shell-display">该功能需要开通完整练习</h1>
          <p>开通后可使用 AI 定向复习。</p>
          <button type="button" className="shell-cta" onClick={() => setUnlockOpen(true)}>
            了解会员
          </button>
        </div>
        <UnlockDialog open={unlockOpen} onOpenChange={setUnlockOpen} />
      </IeltsPageShell>
    );
  }

  return (
    <IeltsPageShell>
      <Stack direction="horizontal" hAlign="between" vAlign="center">
        <Stack gap={1}>
          <Heading level={1} className="shell-display">
            AI 定向复习
          </Heading>
          <Text type="supporting">基于弱项知识点的智能推荐练习</Text>
        </Stack>
        <button
          type="button"
          className="shell-cta shell-cta-sm shell-cta-ghost"
          onClick={async () => {
            const res = await refresh.mutateAsync();
            setItems(res);
          }}
          disabled={refresh.isPending}
        >
          <RefreshCw size={16} />
          {refresh.isPending ? '刷新中...' : '刷新推荐'}
        </button>
      </Stack>

      {isLoading ? (
        <Thinking />
      ) : !list?.length ? (
        <div className="shell-empty">
          <p className="shell-kicker">
            <i />
            复习
          </p>
          <h1 className="shell-display">暂无推荐</h1>
          <p>多做几套真题后会生成定向复习建议。</p>
        </div>
      ) : (
        <Grid columns={{ minWidth: 280, max: 3 }} gap={4}>
          {list.map((item) => (
            <Card key={item.id} padding={4}>
              <Stack gap={3}>
                <Stack gap={1}>
                  <Text type="label" color="secondary">
                    {IELTS_SUBJECT_LABELS[item.subject]}
                    {item.type ? ` · ${item.type}` : ''}
                  </Text>
                  <Heading level={4}>{item.knowledgePointName}</Heading>
                  <DifficultyStars value={item.difficulty} />
                </Stack>
                <Text type="supporting">{item.reason}</Text>
                <Text type="supporting">
                  约 {item.estimatedMinutes} 分钟 · {item.questionCount} 题
                </Text>
                <button
                  type="button"
                  className="shell-cta shell-cta-sm"
                  onClick={() => {
                    if (isSafeActionUrl(item.actionUrl)) {
                      navigate(item.actionUrl);
                      return;
                    }
                    navigate(
                      `/ielts/ai-practice?topic=topic-${item.subject}-form&kpId=${item.knowledgePointId ?? ''}`,
                    );
                  }}
                >
                  开始复习
                </button>
              </Stack>
            </Card>
          ))}
        </Grid>
      )}
    </IeltsPageShell>
  );
}
