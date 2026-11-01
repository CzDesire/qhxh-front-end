import { useQuery } from '@tanstack/react-query';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Thinking } from '@qhxh/ui';
import type { ExamPaper } from '@qhxh/ielts-exam';
import { IeltsPageShell } from '../components/IeltsPageShell';
import { fetchExamPaper } from '../exam/api';
import { speakingLiveErrorMessage } from './api';
import SpeakingRoomPage from '../../../pages/ielts/SpeakingRoomPage';

/** `GET /exams/{id}` 对口语卷会带 `live` 配置块（§9.8）。 */
type LegacySpeakingPaper = ExamPaper & { live?: unknown };

/**
 * 旧入口 `/ielts/exam/:attemptId/speaking` 的分流器（§5.1）：
 * - live 场次 → `/ielts/speaking/room/:attemptId`
 * - 没有 live 的 recorded 场次 → 旧房间（24h 窗口），一个字节都不改。
 * 加载/错误给提示，不白屏。
 */
export default function SpeakingLegacyRoute() {
  const { attemptId = '' } = useParams();
  const paperQuery = useQuery({
    queryKey: ['speaking-legacy-paper', attemptId],
    queryFn: () => fetchExamPaper<LegacySpeakingPaper>(attemptId),
    enabled: Boolean(attemptId),
    retry: false,
  });

  if (!attemptId) {
    return (
      <IeltsPageShell>
        <div className="shell-empty">
          <h1 className="shell-display">没有找到这场口语</h1>
          <p>链接缺少场次编号，请从口语首页重新进入。</p>
          <Link to="/ielts/speaking" className="shell-cta shell-cta-sm">
            回口语首页
          </Link>
        </div>
      </IeltsPageShell>
    );
  }

  if (paperQuery.isLoading) return <Thinking variant="page" label="加载中…" />;

  if (paperQuery.isError || !paperQuery.data) {
    return (
      <IeltsPageShell>
        <div className="shell-empty">
          <p className="shell-kicker">
            <i />
            口语
          </p>
          <h1 className="shell-display">口语场次加载失败</h1>
          <p>{speakingLiveErrorMessage(paperQuery.error)}</p>
          <button
            type="button"
            className="shell-cta shell-cta-sm"
            disabled={paperQuery.isFetching}
            onClick={() => {
              void paperQuery.refetch();
            }}
          >
            重试
          </button>
          <Link to="/ielts/speaking" className="shell-link">
            回口语首页
          </Link>
        </div>
      </IeltsPageShell>
    );
  }

  if (paperQuery.data.live) {
    return <Navigate to={`/ielts/speaking/room/${encodeURIComponent(attemptId)}`} replace />;
  }

  return <SpeakingRoomPage />;
}
