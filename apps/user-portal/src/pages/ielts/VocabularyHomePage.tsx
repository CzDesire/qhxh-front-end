import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { Thinking } from '@qhxh/ui';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import { useMembership } from '../../features/ielts/hooks/useMembership';
import { useWordBooks } from '../../features/vocabulary/hooks/useWordBooks';
import '../../features/ielts/tools.css';

const TONES = ['olive', 'navy', 'c18', 'stone'] as const;

export default function VocabularyHomePage() {
  const navigate = useNavigate();
  const { data: books = [], isLoading } = useWordBooks();
  const { canPractice } = useMembership();
  const [unlockOpen, setUnlockOpen] = useState(false);

  const guard = (next: () => void) => {
    if (!canPractice) {
      setUnlockOpen(true);
      return;
    }
    next();
  };

  if (isLoading) return <Thinking variant="page" label="加载中…" />;

  return (
    <div className="cover-page">
      <header className="cover-head">
        <div className="shell-kicker">
          <i /> 词汇
        </div>
        <h1 className="shell-display">背单词</h1>
        <p className="cover-lede">按艾宾浩斯曲线复习，把生词变成能在考场用上的词。</p>
        {books.length > 0 ? <p className="cover-status">{books.length} 本单词书</p> : null}
      </header>

      {books.length === 0 ? (
        <div className="cover-empty">
          <h2 className="cover-empty-title">还没有单词书</h2>
          <p>词书上架后会出现在这里。也可以先去真题库开一套模考。</p>
          <button
            type="button"
            className="shell-cta shell-cta-sm"
            onClick={() => navigate('/ielts/practice')}
          >
            打开真题库
          </button>
        </div>
      ) : (
        <div className="cover-grid">
          {books.map((book, index) => {
            const tone = TONES[index % TONES.length];
            const locked = !canPractice;
            return (
              <article key={book.id} className="cover-card" style={{ cursor: 'default' }}>
                <span className={`cover-spine tone-${tone}`} aria-hidden>
                  {book.coverUrl ? (
                    <img className="cover-spine-img" src={book.coverUrl} alt="" />
                  ) : (
                    <>
                      <span className="cover-spine-no">{String(index + 1).padStart(2, '0')}</span>
                      <span className="cover-spine-lab">WORD</span>
                    </>
                  )}
                  {locked ? (
                    <span className="cover-lock">
                      <Lock size={12} strokeWidth={1.75} aria-hidden />
                    </span>
                  ) : null}
                </span>
                <span className="cover-body">
                  <span className="cover-title">{book.name}</span>
                  <span className="vocab-meta">{book.wordCount} 词</span>
                  <span className="vocab-actions">
                    <button
                      type="button"
                      className="shell-cta shell-cta-sm"
                      onClick={() =>
                        guard(() => navigate(`/ielts/vocabulary/learn?bookId=${book.id}&mode=new`))
                      }
                    >
                      开始学习
                    </button>
                    <button
                      type="button"
                      className="shell-cta shell-cta-sm shell-cta-ghost"
                      onClick={() =>
                        guard(() =>
                          navigate(`/ielts/vocabulary/learn?bookId=${book.id}&mode=review`),
                        )
                      }
                    >
                      复习
                    </button>
                  </span>
                </span>
              </article>
            );
          })}
        </div>
      )}

      <button
        type="button"
        className="cover-text-link"
        style={{ marginTop: 28 }}
        onClick={() => guard(() => navigate('/ielts/vocabulary/stats'))}
      >
        查看词汇统计 →
      </button>

      <UnlockDialog
        open={unlockOpen}
        onOpenChange={setUnlockOpen}
        title="开通完整练习"
        description="开通后可使用艾宾浩斯复习计划与词汇掌握度统计。"
      />
    </div>
  );
}
