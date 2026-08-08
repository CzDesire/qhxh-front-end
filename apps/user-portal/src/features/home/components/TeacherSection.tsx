import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import type { TeacherDto } from '@qhxh/types';
import { TeacherAvatar } from './TeacherAvatar';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface TeacherSectionProps {
  teachers: TeacherDto[];
}

const CATEGORY_ALL = '热门';
/** 单卡更宽更高，一屏大约只露出 3 张 */
const CARD_WIDTH = 340;
const CARD_GAP = 28;

/**
 * 名师海报：加宽加长、一屏少露几张、整体更宽
 */
export function TeacherSection({ teachers }: TeacherSectionProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [category, setCategory] = useState(CATEGORY_ALL);

  const categories = useMemo(() => {
    const set = new Set<string>();
    teachers.forEach((t) => t.subjects?.forEach((s) => set.add(s)));
    return [CATEGORY_ALL, ...Array.from(set).slice(0, 12)];
  }, [teachers]);

  const filtered = useMemo(() => {
    if (category === CATEGORY_ALL) return teachers;
    return teachers.filter((t) => t.subjects?.includes(category));
  }, [teachers, category]);

  if (teachers.length === 0) return null;

  const scrollBy = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({
      left: dir * (CARD_WIDTH + CARD_GAP),
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <section
      id="teachers"
      style={{
        backgroundColor: '#fff',
        paddingBlock: 'clamp(72px, 9vw, 110px)',
        overflow: 'hidden',
      }}
    >
      <div style={{ maxWidth: 1440, margin: '0 auto', paddingInline: 'clamp(24px, 4vw, 48px)' }}>
        <h2
          style={{
            margin: 0,
            textAlign: 'center',
            color: '#0f172a',
            fontSize: 'clamp(30px, 4.2vw, 46px)',
            fontWeight: 600,
            letterSpacing: '-0.03em',
            lineHeight: 1.2,
            maxWidth: 720,
            marginInline: 'auto',
          }}
        >
          名师团队，
          <br />
          随时给你一份灵感。
        </h2>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 12,
            marginTop: 40,
            maxWidth: 1100,
            marginInline: 'auto',
          }}
        >
          {categories.map((cat) => {
            const active = cat === category;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  height: 42,
                  paddingInline: 18,
                  borderRadius: 999,
                  border: active ? '1px solid #0f172a' : '1px solid #e2e8f0',
                  backgroundColor: active ? '#0f172a' : '#fff',
                  color: active ? '#fff' : '#334155',
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {cat === CATEGORY_ALL ? (
                  <>
                    <Star size={14} fill={active ? '#fff' : 'none'} />
                    {cat}
                  </>
                ) : (
                  cat
                )}
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 48,
            marginBottom: 20,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
            <span style={{ color: '#0f172a', fontSize: 20, fontWeight: 600 }}>热门名师</span>
            <Link
              to="/courses/open"
              style={{ color: '#64748b', fontSize: 15, textDecoration: 'none' }}
            >
              查看全部
            </Link>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              aria-label="向左"
              onClick={() => scrollBy(-1)}
              style={navBtnStyle}
            >
              <ChevronLeft size={20} />
            </button>
            <button type="button" aria-label="向右" onClick={() => scrollBy(1)} style={navBtnStyle}>
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={trackRef}
        className="teacher-poster-track"
        style={{
          display: 'flex',
          gap: CARD_GAP,
          overflowX: 'auto',
          scrollSnapType: 'x mandatory',
          WebkitOverflowScrolling: 'touch',
          paddingInline:
            'max(clamp(24px, 4vw, 48px), calc((100vw - 1440px) / 2 + clamp(24px, 4vw, 48px)))',
          paddingBottom: 12,
          scrollbarWidth: 'none',
        }}
      >
        {filtered.map((teacher) => (
          <article
            key={teacher.id}
            data-teacher-card
            style={{
              flex: `0 0 ${CARD_WIDTH}px`,
              scrollSnapAlign: 'start',
              borderRadius: 18,
              overflow: 'hidden',
              position: 'relative',
              height: 520,
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              boxShadow: '0 12px 36px rgba(15, 23, 42, 0.08)',
            }}
          >
            <div style={{ position: 'absolute', inset: 0 }}>
              <TeacherAvatar name={teacher.name} src={teacher.avatar || null} alt={teacher.name} />
            </div>

            <div
              style={{
                position: 'absolute',
                inset: 'auto 0 0 0',
                padding: '64px 22px 24px',
                background:
                  'linear-gradient(180deg, transparent 0%, rgba(15,23,42,0.42) 38%, rgba(15,23,42,0.9) 100%)',
                zIndex: 1,
              }}
            >
              <div
                style={{
                  color: '#fff',
                  fontSize: 28,
                  fontWeight: 600,
                  letterSpacing: '-0.02em',
                  lineHeight: 1.15,
                  fontFamily: 'Georgia, "Times New Roman", "Songti SC", serif',
                }}
              >
                {teacher.name}
              </div>
              <div
                style={{
                  marginTop: 10,
                  height: 1,
                  width: 36,
                  backgroundColor: 'rgba(255,255,255,0.5)',
                }}
              />
              <div
                style={{
                  marginTop: 10,
                  color: 'rgba(255,255,255,0.82)',
                  fontSize: 14,
                  lineHeight: 1.45,
                }}
              >
                {teacher.title}
              </div>
            </div>
          </article>
        ))}
      </div>

      <style>{`
        .teacher-poster-track::-webkit-scrollbar { display: none; }
      `}</style>
    </section>
  );
}

const navBtnStyle: React.CSSProperties = {
  width: 42,
  height: 42,
  borderRadius: '50%',
  border: '1px solid #e2e8f0',
  backgroundColor: '#fff',
  color: '#0f172a',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.06)',
};
