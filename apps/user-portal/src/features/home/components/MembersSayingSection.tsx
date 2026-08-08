import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { TestimonialDto } from '@qhxh/types';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface MembersSayingSectionProps {
  testimonials: TestimonialDto[];
}

const PORTRAIT_POOL = [
  '/students/student-01.jpg',
  '/students/student-02.jpg',
  '/students/student-03.jpg',
  '/students/student-04.jpg',
  '/students/student-05.jpg',
  '/students/student-06.jpg',
  '/students/student-07.jpg',
  '/students/student-08.jpg',
];

/**
 * 学员评价：对齐 MasterClass comment 布局
 * 右侧人像 + 左侧深灰语录卡悬浮叠在照片上，带阴影
 */
export function MembersSayingSection({ testimonials }: MembersSayingSectionProps) {
  const items = testimonials.length > 0 ? testimonials : [];
  const [index, setIndex] = useState(0);
  const reducedMotion = useReducedMotion();

  const count = items.length;
  const current = count > 0 ? items[index % count]! : null;

  const go = useCallback(
    (dir: -1 | 1) => {
      if (count === 0) return;
      setIndex((i) => (i + dir + count) % count);
    },
    [count],
  );

  useEffect(() => {
    if (count <= 1 || reducedMotion) return;
    const t = window.setInterval(() => setIndex((i) => (i + 1) % count), 7000);
    return () => window.clearInterval(t);
  }, [count, reducedMotion]);

  if (!current) return null;

  const portrait = current.avatar || PORTRAIT_POOL[index % PORTRAIT_POOL.length]!;

  return (
    <section
      style={{
        backgroundColor: '#fff',
        paddingBlock: 'clamp(72px, 9vw, 112px)',
        overflow: 'hidden',
      }}
    >
      <h2
        style={{
          margin: 0,
          textAlign: 'center',
          color: '#0f172a',
          fontSize: 'clamp(30px, 4.5vw, 48px)',
          fontWeight: 600,
          letterSpacing: '-0.03em',
          lineHeight: 1.15,
          paddingInline: 'var(--spacing-6)',
        }}
      >
        听听学员怎么说。
      </h2>

      <div
        style={{
          position: 'relative',
          maxWidth: 1200,
          margin: 'clamp(52px, 6.5vw, 72px) auto 0',
          paddingInline: 'clamp(56px, 6vw, 80px)',
        }}
      >
        <button
          type="button"
          aria-label="上一条"
          onClick={() => go(-1)}
          style={arrowBtnStyle('left')}
        >
          <ChevronLeft size={22} />
        </button>
        <button
          type="button"
          aria-label="下一条"
          onClick={() => go(1)}
          style={arrowBtnStyle('right')}
        >
          <ChevronRight size={22} />
        </button>

        <div
          key={current.id}
          className="mc-members-stage"
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            minHeight: 560,
            animation: reducedMotion ? undefined : 'mc-fade 480ms ease',
          }}
        >
          {/* 人像：靠右，语录卡会叠在其左侧约 1/3 */}
          <div className="mc-members-portrait">
            <img
              src={portrait}
              alt=""
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center top',
                display: 'block',
              }}
            />
          </div>

          {/* 语录卡：深灰底 + 悬浮阴影，叠在照片上方 */}
          <div className="mc-members-quote">
            <p className="mc-members-quote-text">“{current.content}”</p>
            <div className="mc-members-quote-meta">
              <span className="mc-members-quote-name">{current.nickname}</span>
              {current.courseName ? (
                <span className="mc-members-quote-course">{current.courseName}</span>
              ) : null}
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 8,
            marginTop: 40,
          }}
        >
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              aria-label={`第 ${i + 1} 条评价`}
              aria-current={i === index}
              onClick={() => setIndex(i)}
              style={{
                width: i === index ? 26 : 8,
                height: 8,
                borderRadius: 999,
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                backgroundColor: i === index ? '#0f172a' : '#cbd5e1',
                transition: 'width 200ms ease, background-color 200ms ease',
              }}
            />
          ))}
        </div>
      </div>

      <style>{`
        @keyframes mc-fade {
          from { opacity: 0.55; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }

        /* 右侧人像 */
        .mc-members-portrait {
          width: min(480px, 48%);
          border-radius: 16px;
          overflow: hidden;
          aspect-ratio: 4 / 5;
          height: auto;
          max-height: 580px;
          background: #e8eaed;
          box-shadow:
            0 24px 48px rgba(15, 23, 42, 0.14),
            0 8px 16px rgba(15, 23, 42, 0.08);
          margin-right: 2%;
          position: relative;
          z-index: 1;
        }

        /* 左侧深灰语录：悬浮叠在照片上 */
        .mc-members-quote {
          position: absolute;
          left: 0;
          top: 50%;
          transform: translateY(-50%);
          width: min(620px, 58%);
          min-height: 320px;
          z-index: 2;
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 28px;
          background: #3a3f47;
          border-radius: 18px;
          padding: clamp(40px, 4.5vw, 56px) clamp(36px, 4vw, 52px);
          box-shadow:
            0 28px 64px rgba(15, 23, 42, 0.28),
            0 12px 28px rgba(15, 23, 42, 0.18),
            0 2px 8px rgba(15, 23, 42, 0.12);
          border: none;
        }

        .mc-members-quote-text {
          margin: 0;
          color: rgba(255, 255, 255, 0.94);
          font-size: clamp(18px, 1.85vw, 22px);
          line-height: 1.7;
          font-weight: 400;
          letter-spacing: -0.01em;
        }

        .mc-members-quote-meta {
          display: flex;
          flex-wrap: wrap;
          align-items: baseline;
          gap: 10px;
        }

        .mc-members-quote-name {
          color: #fff;
          font-weight: 600;
          font-size: 16px;
        }

        .mc-members-quote-course {
          color: rgba(255, 255, 255, 0.55);
          font-size: 15px;
        }

        @media (max-width: 900px) {
          .mc-members-stage {
            flex-direction: column !important;
            justify-content: flex-start !important;
            min-height: auto !important;
          }
          .mc-members-portrait {
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            max-height: 420px !important;
            aspect-ratio: 16 / 11 !important;
          }
          .mc-members-quote {
            position: relative !important;
            left: auto !important;
            top: auto !important;
            transform: none !important;
            width: 100% !important;
            min-height: 240px !important;
            margin-top: -56px;
            margin-inline: 0;
          }
        }
      `}</style>
    </section>
  );
}

function arrowBtnStyle(side: 'left' | 'right'): React.CSSProperties {
  return {
    position: 'absolute',
    top: '50%',
    [side]: 4,
    transform: 'translateY(-50%)',
    zIndex: 5,
    width: 48,
    height: 48,
    borderRadius: '50%',
    border: 'none',
    backgroundColor: '#3a3f47',
    color: '#fff',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.2)',
  };
}
