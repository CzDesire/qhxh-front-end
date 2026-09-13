import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Thinking, ProgressBar, Stack, Text, Heading } from '@qhxh/ui';
import { UnauthorizedError, BusinessError } from '@qhxh/api';
import { useStudySession } from '../../features/vocabulary/hooks/useStudySession';
import { FlashCard } from '../../features/vocabulary/components/FlashCard';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';

function EmptyShell({
  kicker,
  title,
  description,
  children,
}: {
  kicker: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <IeltsPageShell>
      <div className="shell-empty">
        <p className="shell-kicker">
          <i />
          {kicker}
        </p>
        <h1 className="shell-display">{title}</h1>
        <p>{description}</p>
        {children}
      </div>
    </IeltsPageShell>
  );
}

export default function StudyPage() {
  const { bookId: bookIdParam } = useParams<{ bookId: string }>();
  const [searchParams] = useSearchParams();
  const bookId = Number(bookIdParam || searchParams.get('bookId') || 0);
  const mode = (searchParams.get('mode') === 'review' ? 'review' : 'new') as 'new' | 'review';

  const {
    currentWord,
    isLoading,
    handleRate,
    progress,
    errorKind,
    finished,
    total,
    index,
    isRating,
    rateError,
    refetch,
  } = useStudySession(bookId, mode);

  if (!Number.isFinite(bookId) || bookId <= 0) {
    return (
      <EmptyShell
        kicker="词书"
        title="未选择词书"
        description="请从背单词首页选择一本词书后再开始。"
      >
        <Link to="/ielts/vocabulary" className="shell-cta shell-cta-sm">
          返回词书列表
        </Link>
      </EmptyShell>
    );
  }

  if (isLoading) return <Thinking variant="page" label="加载中…" />;

  if (errorKind === 'auth') {
    return (
      <EmptyShell kicker="登录" title="需要登录" description="登录后即可开始背单词并同步学习进度。">
        <Link
          to={`/login?return_url=${encodeURIComponent(`/ielts/vocabulary/learn?bookId=${bookId}&mode=${mode}`)}`}
          className="shell-cta"
        >
          去登录
        </Link>
      </EmptyShell>
    );
  }

  if (errorKind === 'forbidden') {
    return (
      <EmptyShell
        kicker="会员"
        title="需要开通完整练习"
        description="当前账号暂无词汇学习权限，请联系顾问开通。"
      >
        <Link to="/ielts/vocabulary" className="shell-cta shell-cta-sm shell-cta-ghost">
          返回
        </Link>
      </EmptyShell>
    );
  }

  if (errorKind === 'network') {
    return (
      <EmptyShell kicker="网络" title="加载失败" description="无法获取单词列表，请检查网络后重试。">
        <button type="button" className="shell-cta shell-cta-sm" onClick={() => refetch()}>
          重试
        </button>
      </EmptyShell>
    );
  }

  if (errorKind === 'empty' || (!currentWord && !finished)) {
    return (
      <EmptyShell
        kicker="词书"
        title="词书暂无单词"
        description="该词书还没有录入单词。请在管理后台「单词书」中添加词条，或换一本词书。"
      >
        <Link to="/ielts/vocabulary" className="shell-cta shell-cta-sm shell-cta-ghost">
          返回词书
        </Link>
        <button type="button" className="shell-cta shell-cta-sm" onClick={() => refetch()}>
          重新加载
        </button>
      </EmptyShell>
    );
  }

  if (finished || !currentWord) {
    return (
      <EmptyShell
        kicker="完成"
        title="本轮学习完成"
        description={total > 0 ? `已完成 ${total} 个词，去做复习巩固记忆吧。` : '继续保持。'}
      >
        <Link to="/ielts/vocabulary" className="shell-cta shell-cta-sm shell-cta-ghost">
          返回词书
        </Link>
        <Link
          to={`/ielts/vocabulary/learn?bookId=${bookId}&mode=review`}
          className="shell-cta shell-cta-sm"
        >
          开始复习
        </Link>
      </EmptyShell>
    );
  }

  const rateErrMsg =
    rateError instanceof UnauthorizedError
      ? '登录已失效，请重新登录后再标记掌握度'
      : rateError instanceof BusinessError
        ? rateError.message
        : rateError
          ? '提交失败，请重试'
          : null;

  return (
    <IeltsPageShell>
      <Stack gap={2} style={{ marginBottom: 8 }}>
        <p className="shell-kicker">
          <i />
          {mode === 'review' ? '复习' : '新词'}
        </p>
        <Heading level={2} className="shell-display">
          {mode === 'review' ? '单词复习' : '开始学习'}
        </Heading>
        <Text type="supporting">
          第 {index + 1} / {total} 词 · 点击卡片查看释义
        </Text>
      </Stack>
      <ProgressBar value={progress} />
      <div style={{ marginTop: 24 }}>
        <FlashCard key={currentWord.id} word={currentWord} onRate={handleRate} />
      </div>
      {isRating ? (
        <Text type="supporting" style={{ textAlign: 'center', marginTop: 12 }}>
          正在保存…
        </Text>
      ) : null}
      {rateErrMsg ? (
        <Text
          type="supporting"
          style={{ textAlign: 'center', marginTop: 12, color: 'var(--shell-danger, #8b1e1e)' }}
        >
          {rateErrMsg}
        </Text>
      ) : null}
    </IeltsPageShell>
  );
}
