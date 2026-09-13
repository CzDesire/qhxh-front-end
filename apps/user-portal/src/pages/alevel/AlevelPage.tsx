import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, BookmarkX, Camera, FileText, GraduationCap, Lock, Map } from 'lucide-react';
import { Button, EmptyState, Stack, Thinking } from '@qhxh/ui';
import { Heading } from '@astryxdesign/core/Heading';
import { AlevelPageShell } from '../../features/alevel/components/AlevelPageShell';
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

export default function AlevelPage() {
  const navigate = useNavigate();
  const { isAuthenticated, canPractice, isPaid } = useMembership();
  const { setPreferredSubject } = useAlevelStore();
  const { data: subjects = [], isLoading, isError } = useAlevelSubjects();
  const { data: recent = [] } = useAlevelRecentActivity();
  const [unlockOpen, setUnlockOpen] = useState(false);

  const requirePaid = (action: () => void) => {
    if (!isAuthenticated || !canPractice) {
      setUnlockOpen(true);
      return;
    }
    action();
  };

  const handleSubject = (subject: AlevelSubjectMeta) => {
    setPreferredSubject(subject.id);
    navigate(`/alevel/practice?subject=${subject.id}`);
  };

  return (
    <AlevelPageShell>
      <div className="alevel-hero">
        <div>
          <div className="alevel-kicker">A-Level Exam Library</div>
          <Heading level={1}>A-Level 真题练习</Heading>
          <p className="alevel-hero-desc">
            下载真题套卷、回传答卷、解锁评分细则；拍照批改与知识点报告同步支持。
          </p>
        </div>
        <span className={`alevel-badge ${isPaid && isAuthenticated ? 'paid' : 'free'}`}>
          {isPaid && isAuthenticated ? '付费权益已解锁' : '免费体验模式'}
        </span>
      </div>

      <section>
        <div className="alevel-section-title">科目入口</div>
        {isLoading ? (
          <Thinking variant="inline" label="加载科目…" />
        ) : isError ? (
          <EmptyState title="科目加载失败" description="无法读取已上架试卷，请稍后重试" />
        ) : subjects.length === 0 ? (
          <EmptyState
            title="暂无已上架科目"
            description="科目入口来自管理端实际上传的试卷。当前题库尚未发布任何科目。"
          />
        ) : (
          <div className="alevel-subject-grid">
            {subjects.map((s) => (
              <SubjectCard key={s.id} subject={s} onClick={handleSubject} />
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="alevel-section-title">核心功能</div>
        <div className="alevel-feature-grid">
          <FeatureEntryCard
            title="真题任务"
            description="下载试题 · 整卷回传 · 解锁 Mark Scheme 与任务记录"
            icon={<BookOpen size={18} />}
            onClick={() => navigate('/alevel/practice')}
          />
          <FeatureEntryCard
            title="拍照批改"
            description="上传手写答案，AI 自动识别评分并给出解析"
            icon={<Camera size={18} />}
            locked={!canPractice}
            onClick={() => requirePaid(() => navigate('/alevel/photo-upload'))}
          />
          <FeatureEntryCard
            title="练习报告"
            description="按知识点统计得分与掌握度，定位薄弱项"
            icon={<FileText size={18} />}
            locked={!canPractice}
            onClick={() => requirePaid(() => navigate('/alevel/reports'))}
          />
          <FeatureEntryCard
            title="错题集"
            description="研判丢分后自动收录，客观题可重做，解答题对照细则复盘"
            icon={<BookmarkX size={18} />}
            locked={!canPractice}
            onClick={() => requirePaid(() => navigate('/alevel/wrong-questions'))}
          />
          <FeatureEntryCard
            title="知识点导航"
            description="树形浏览考纲知识点，关联题目快速跳转练习"
            icon={<Map size={18} />}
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
            <Button
              variant="ghost"
              size="sm"
              label="查看全部报告"
              onClick={() => requirePaid(() => navigate('/alevel/reports'))}
            />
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
        <div className="alevel-unlock-card">
          <div>
            <div className="title">
              <Lock size={16} />
              解锁完整 A-Level 功能
            </div>
            <div className="desc">
              开通后可练习全部真题、使用拍照 AI 批改、查看知识点报告与历史记录。
            </div>
          </div>
          <Button
            label="立即解锁"
            icon={<GraduationCap size={16} />}
            onClick={() => setUnlockOpen(true)}
          />
        </div>
      )}

      <UnlockDialog
        open={unlockOpen}
        onOpenChange={setUnlockOpen}
        title="解锁 A-Level 完整功能"
        description="开通会员后可使用全部真题、拍照批改、AI 评分与练习报告。"
      />
    </AlevelPageShell>
  );
}
