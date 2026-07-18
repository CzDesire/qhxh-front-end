import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Thinking } from '@qhxh/ui';

/** 复用既有 vocabulary 学习页路由逻辑，按 PRD 路径参数跳转 */
export default function VocabularyLearnPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const bookId = searchParams.get('bookId');
  const mode = searchParams.get('mode') || 'new';

  useEffect(() => {
    if (!bookId) {
      navigate('/ielts/vocabulary', { replace: true });
      return;
    }
    if (mode === 'review') {
      navigate('/vocabulary/review', { replace: true });
      return;
    }
    navigate(`/vocabulary/study/${bookId}`, { replace: true });
  }, [bookId, mode, navigate]);

  return <Thinking variant="page" />;
}
