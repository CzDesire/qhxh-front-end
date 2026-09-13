import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Stack, Thinking } from '@qhxh/ui';
import { AlevelEmpty, AlevelPageShell } from '../../features/alevel/components/AlevelPageShell';
import { SubjectCard } from '../../features/alevel/components/SubjectCard';
import { FeatureEntryCard } from '../../features/alevel/components/FeatureEntryCard';
import { useAlevelSubjects } from '../../features/alevel/hooks/useAlevelSubjects';
import { useAlevelRecentActivity } from '../../features/alevel/hooks/useAlevelRecentActivity';
import { useAlevelStore } from '../../features/alevel/stores/alevelStore';
import { formatRelativeTime } from '../../features/alevel/utils/labels';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import { useMembership } from '../../features/ielts/hooks/useMembership';
import type { AlevelSubjectMeta } from '@qhxh/types';
import '../../features/alevel/alevel.css';

function padIndex(i: number) {
  return String(i + 1).padStart(2, '0');
}

function loginPath(returnTo: string) {
  return `/login?return_url=${encodeURIComponent(returnTo)}`;
}

export default function AlevelPage() {
  const navigate = useNavigate();
  const { isAuthenticated, canPractice, isPaid } = useMembership();
  const { setPreferredSubject } = useAlevelStore();
  const { data: subjects = [], isLoading, isError } = useAlevelSubjects();
  const { data: recent = [] } = useAlevelRecentActivity();
  const [unlockOpen, setUnlockOpen] = useState(false);

  const requirePaid = (path: string) => {
    if (!isAuthenticated) {
      navigate(loginPath(path));
      return;
    }
    if (!canPractice) {
      setUnlockOpen(true);
      return;
    }
    navigate(path);
  };

  const handleSubject = (subject: AlevelSubjectMeta) => {
    setPreferredSubject(subject.id);
    navigate(`/alevel/practice?subject=${subject.id}`);
  };

  const statusLine =
    isAuthenticated && isPaid ? '会员已开通' : isAuthenticated ? '免费可预览部分套卷' : null;

  return (
    <AlevelPageShell>
      <div className="alevel-page-head">
        <div>
          <div className="shell-kicker">
            <i /> 真题练习
          </div>
          <h1 className="shell-display">A-Level 真题练习</h1>
          <p className="alevel-lede">
            把剑桥套卷练成能交卷的答卷：下载、回传、对照评分细则，薄弱点一目了然。
          </p>
        </div>
        {statusLine ? <p className="alevel-status-line">{statusLine}</p> : null}
      </div>

      <section>
        <div className="alevel-section-title">科目入口</div>
        {isLoading ? (
          <Thinking variant="inline" label="加载中…" />
        ) : isError ? (
          <AlevelEmpty kicker="科目" title="科目暂时打不开" description="请稍后重试。" />
        ) : subjects.length === 0 ? (
          <AlevelEmpty
            kicker="科目"
            title="暂无已上架科目"
            description="科目来自实际上传的试卷。题库发布后会出现在这里。"
          />
        ) : (
          <div className="alevel-skill-index">
            {subjects.map((s, i) => (
              <SubjectCard key={s.id} subject={s} index={padIndex(i)} onClick={handleSubject} />
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="alevel-section-title">核心功能</div>
        <div className="alevel-feature-grid">
          <FeatureEntryCard
            index="01"
            title="真题任务"
            description="下载试题、整卷回传，对照 Mark Scheme 把每一分拿到。"
            onClick={() => navigate('/alevel/practice')}
          />
          <FeatureEntryCard
            index="02"
            title="拍照批改"
            description="拍下手写答案，立刻看到分数与解析。"
            locked={!canPractice}
            onClick={() => requirePaid('/alevel/photo-upload')}
          />
          <FeatureEntryCard
            index="03"
            title="练习报告"
            description="按知识点看掌握度，下一步往哪提一清二楚。"
            locked={!canPractice}
            onClick={() => requirePaid('/alevel/reports')}
          />
          <FeatureEntryCard
            index="04"
            title="错题集"
            description="丢分题自动收录，客观题可重做，解答题对照细则复盘。"
            locked={!canPractice}
            onClick={() => requirePaid('/alevel/wrong-questions')}
          />
          <FeatureEntryCard
            index="05"
            title="知识点导航"
            description="按考纲树浏览，从薄弱点直接跳进对应真题。"
            onClick={() => navigate('/alevel/knowledge-points')}
          />
        </div>
      </section>

      {isAuthenticated && recent.length > 0 ? (
        <section>
          <Stack direction="horizontal" hAlign="between" vAlign="center">
            <div className="alevel-section-title" style={{ marginBottom: 0 }}>
              最近动态
            </div>
            <button
              type="button"
              className="shell-cta shell-cta-sm shell-cta-ghost"
              onClick={() => requirePaid('/alevel/reports')}
            >
              查看全部报告
            </button>
          </Stack>
          <div className="alevel-activity-list" style={{ marginTop: 10 }}>
            {recent.map((item) => (
              <button
                key={item.id}
                type="button"
                className="alevel-activity-item"
                onClick={() => navigate(item.href)}
              >
                <span className="dot" aria-hidden />
                <span className="body">
                  <div className="title">{item.title}</div>
                  {item.subtitle && <div className="sub">{item.subtitle}</div>}
                </span>
                <span className="time">{formatRelativeTime(item.createdAt)}</span>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {(!isAuthenticated || !isPaid) && (
        <div className="alevel-invite">
          <div>
            <div className="shell-kicker">
              <i /> 会员
            </div>
            <div className="title">开通完整练习</div>
            <div className="desc">
              开通后可练习全部真题、使用拍照批改、查看知识点报告与错题复盘。
            </div>
          </div>
          <button type="button" className="shell-cta" onClick={() => setUnlockOpen(true)}>
            开通完整练习
          </button>
        </div>
      )}

      <UnlockDialog
        open={unlockOpen}
        onOpenChange={setUnlockOpen}
        title="开通完整练习"
        description="开通会员后可使用全部真题、拍照批改、AI 评分与练习报告。"
      />
    </AlevelPageShell>
  );
}
