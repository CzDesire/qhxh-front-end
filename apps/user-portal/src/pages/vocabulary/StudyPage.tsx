import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Thinking, ProgressBar, EmptyState, Button, Stack, Text, Heading } from '@qhxh/ui';
import { UnauthorizedError, BusinessError } from '@qhxh/api';
import { useStudySession } from '../../features/vocabulary/hooks/useStudySession';
import { FlashCard } from '../../features/vocabulary/components/FlashCard';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';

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
      <IeltsPageShell>
        <EmptyState
          title="未选择词书"
          description="请从背单词首页选择一本词书后再开始"
          actions={
            <Link to="/ielts/vocabulary" style={{ textDecoration: 'none' }}>
              <Button label="返回词书列表" />
            </Link>
          }
        />
      </IeltsPageShell>
    );
  }

  if (isLoading) return <Thinking variant="page" label="加载单词…" />;

  if (errorKind === 'auth') {
    return (
      <IeltsPageShell>
        <EmptyState
          title="需要登录"
          description="登录后即可开始背单词并同步学习进度"
          actions={
            <Link
              to={`/login?return_url=${encodeURIComponent(`/ielts/vocabulary/learn?bookId=${bookId}&mode=${mode}`)}`}
              style={{ textDecoration: 'none' }}
            >
              <Button label="去登录" />
            </Link>
          }
        />
      </IeltsPageShell>
    );
  }

  if (errorKind === 'forbidden') {
    return (
      <IeltsPageShell>
        <EmptyState
          title="需要开通会员"
          description="当前账号暂无词汇学习权限，请联系管理员开通"
          actions={
            <Link to="/ielts/vocabulary" style={{ textDecoration: 'none' }}>
              <Button label="返回" variant="secondary" />
            </Link>
          }
        />
      </IeltsPageShell>
    );
  }

  if (errorKind === 'network') {
    return (
      <IeltsPageShell>
        <EmptyState
          title="加载失败"
          description="无法获取单词列表，请检查网络后重试"
          actions={<Button label="重试" onClick={() => refetch()} />}
        />
      </IeltsPageShell>
    );
  }

  if (errorKind === 'empty' || (!currentWord && !finished)) {
    return (
      <IeltsPageShell>
        <EmptyState
          title="词书暂无单词"
          description="该词书还没有录入单词。请在管理后台「单词书」中添加词条，或换一本词书。"
          actions={
            <Stack direction="horizontal" gap={2}>
              <Link to="/ielts/vocabulary" style={{ textDecoration: 'none' }}>
                <Button label="返回词书" variant="secondary" />
              </Link>
              <Button label="重新加载" onClick={() => refetch()} />
            </Stack>
          }
        />
      </IeltsPageShell>
    );
  }

  if (finished || !currentWord) {
    return (
      <IeltsPageShell>
        <EmptyState
          title="本轮学习完成"
          description={total > 0 ? `已完成 ${total} 个词，去做复习巩固记忆吧` : '继续保持'}
          actions={
            <Stack direction="horizontal" gap={2}>
              <Link to="/ielts/vocabulary" style={{ textDecoration: 'none' }}>
                <Button label="返回词书" variant="secondary" />
              </Link>
              <Link
                to={`/ielts/vocabulary/learn?bookId=${bookId}&mode=review`}
                style={{ textDecoration: 'none' }}
              >
                <Button label="开始复习" />
              </Link>
            </Stack>
          }
        />
      </IeltsPageShell>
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
        <Heading level={2}>{mode === 'review' ? '单词复习' : '开始学习'}</Heading>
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
          style={{ textAlign: 'center', marginTop: 12, color: 'var(--color-red-700, #b91c1c)' }}
        >
          {rateErrMsg}
        </Text>
      ) : null}
    </IeltsPageShell>
  );
}
