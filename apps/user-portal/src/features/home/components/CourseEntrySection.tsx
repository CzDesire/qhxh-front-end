import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

interface CourseEntry {
  id: string;
  eyebrow: string;
  name: string;
  headline: string;
  description: string;
  coverImage: string;
  to: string;
  cta: string;
  panelBg: string;
  /** 图片在左；默认左，true 时图在右 */
  reverse?: boolean;
}

/**
 * 参考 class.png「At Work」卡：
 * 底板展示框 + 更大长方形照片悬浮其上（上下溢出底板），带阴影
 */
const ENTRIES: CourseEntry[] = [
  {
    id: 'open',
    eyebrow: 'QHXH OPEN',
    name: '公开课',
    headline: '零门槛打开高效备考',
    description: '免费精品直播，名师在线互动，随时回看复习，为零基础学员打开大门。',
    coverImage: '/paths/path-open.jpg',
    to: '/courses?exam=ielts&form=open',
    cta: '进入公开课',
    panelBg: '#f7f5f0',
  },
  {
    id: 'ielts',
    eyebrow: 'IELTS PRACTICE',
    name: '雅思真题',
    headline: '听说读写，提分有迹可循',
    description: '历年真题覆盖全科，智能练习即时反馈，精准定位薄弱环节。',
    coverImage: '/paths/path-ielts.jpg',
    to: '/ielts/practice',
    cta: '开始练习',
    panelBg: '#eef2f6',
    reverse: true,
  },
  {
    id: 'alevel',
    eyebrow: 'A-LEVEL',
    name: 'A-Level 题库',
    headline: 'AI 批改，错题自动归类',
    description: '全科题库搭配智能批改，帮助理科生构建完整解题思维。',
    coverImage: '/paths/path-alevel.jpg',
    to: '/alevel',
    cta: '进入题库',
    panelBg: '#eef6f2',
  },
  {
    id: 'recorded',
    eyebrow: 'RECORDED SERIES',
    name: '录播课',
    headline: '体系化路径，节奏由你掌控',
    description: '按进度自由学习，支持倍速播放与知识点标记，让学习节奏完全由你决定。',
    coverImage: '/paths/path-recorded.jpg',
    to: '/courses',
    cta: '浏览录播',
    panelBg: '#f3f0f7',
    reverse: true,
  },
];

export function CourseEntrySection() {
  return (
    <section
      style={{
        backgroundColor: '#fff',
        paddingBlock: 'clamp(80px, 10vw, 120px)',
      }}
    >
      <div style={{ maxWidth: 1280, margin: '0 auto', paddingInline: 'clamp(24px, 4vw, 48px)' }}>
        <h2
          style={{
            margin: 0,
            textAlign: 'center',
            color: '#0f172a',
            fontSize: 'clamp(30px, 4.5vw, 48px)',
            fontWeight: 600,
            letterSpacing: '-0.03em',
            lineHeight: 1.15,
          }}
        >
          探索适合你的学习路径
        </h2>
        <p
          style={{
            margin: '16px auto 0',
            textAlign: 'center',
            color: '#64748b',
            fontSize: 17,
            maxWidth: 520,
            lineHeight: 1.55,
          }}
        >
          从公开课到真题冲刺，雅思与 A-Level 全链路覆盖
        </p>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 88,
            marginTop: 'clamp(56px, 7vw, 80px)',
          }}
        >
          {ENTRIES.map((entry) => (
            <FloatCard key={entry.id} entry={entry} />
          ))}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: 24,
            marginTop: 72,
          }}
          className="course-secondary-grid"
        >
          <SecondaryLink
            to="/ielts?tab=jijing"
            eyebrow="PREDICTION"
            title="机经预测"
            desc="高频机经与考前冲刺，教研持续更新"
          />
          <SecondaryLink
            to="/materials"
            eyebrow="MATERIALS"
            title="教辅资料"
            desc="精选讲义与词汇表，一键下载巩固"
          />
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .course-float-card {
            grid-template-columns: 1fr !important;
            padding: 24px 20px !important;
            min-height: auto !important;
            gap: 0 !important;
          }
          .course-float-photo {
            order: 1 !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 0 8px !important;
            transform: none !important;
            aspect-ratio: 16 / 10 !important;
            justify-self: stretch !important;
          }
          .course-float-copy {
            order: 2 !important;
            padding: 20px 8px 12px !important;
          }
          .course-secondary-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}

/**
 * class.png 第二卡：
 * - 浅色/灰色圆角底板 = 展示框（较矮）
 * - 长方形照片比展示框更高，上下溢出，悬浮在底板上
 */
function FloatCard({ entry }: { entry: CourseEntry }) {
  const photoLeft = !entry.reverse;

  return (
    <article
      className="course-float-card"
      style={{
        display: 'grid',
        gridTemplateColumns: photoLeft
          ? 'minmax(0, 1.05fr) minmax(0, 1fr)'
          : 'minmax(0, 1fr) minmax(0, 1.05fr)',
        alignItems: 'center',
        gap: 0,
        borderRadius: 28,
        backgroundColor: entry.panelBg,
        /* 展示框本身较扁，照片会上下溢出 */
        minHeight: 320,
        paddingBlock: 28,
        paddingInline: photoLeft ? '28px 40px' : '40px 28px',
        position: 'relative',
        isolation: 'isolate',
      }}
    >
      <div
        className="course-float-photo"
        style={{
          order: photoLeft ? 1 : 2,
          justifySelf: photoLeft ? 'start' : 'end',
          width: '100%',
          maxWidth: 520,
          /* 照片比展示框高：上下各溢出约 40px */
          marginBlock: -48,
          borderRadius: 18,
          overflow: 'hidden',
          aspectRatio: '5 / 4',
          position: 'relative',
          zIndex: 2,
          boxShadow:
            '0 28px 56px rgba(15, 23, 42, 0.18), 0 12px 24px rgba(15, 23, 42, 0.1), 0 2px 6px rgba(15, 23, 42, 0.06)',
          backgroundColor: '#e2e8f0',
        }}
      >
        <img
          src={entry.coverImage}
          alt={entry.name}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      </div>

      <div
        className="course-float-copy"
        style={{
          order: photoLeft ? 2 : 1,
          paddingInline: photoLeft ? 'clamp(20px, 3vw, 48px) 8px' : '8px clamp(20px, 3vw, 48px)',
          paddingBlock: 12,
          position: 'relative',
          zIndex: 1,
        }}
      >
        <CopyBlock entry={entry} />
      </div>
    </article>
  );
}

function CopyBlock({ entry }: { entry: CourseEntry }) {
  return (
    <>
      <div
        style={{
          fontSize: 12,
          fontWeight: 600,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          color: '#64748b',
          marginBottom: 18,
        }}
      >
        {entry.eyebrow}
      </div>
      <h3
        style={{
          margin: 0,
          fontSize: 'clamp(26px, 3vw, 38px)',
          fontWeight: 500,
          letterSpacing: '-0.025em',
          lineHeight: 1.18,
          fontFamily: 'Georgia, "Times New Roman", "Songti SC", serif',
          color: '#0f172a',
        }}
      >
        {entry.headline}
      </h3>
      <p
        style={{
          margin: '18px 0 0',
          fontSize: 16,
          lineHeight: 1.65,
          color: '#475569',
          maxWidth: 400,
        }}
      >
        {entry.description}
      </p>
      <div style={{ marginTop: 32 }}>
        <Link
          to={entry.to}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            height: 48,
            paddingInline: 22,
            borderRadius: 999,
            backgroundColor: '#006bff',
            color: '#fff',
            fontWeight: 700,
            fontSize: 15,
            textDecoration: 'none',
            boxShadow: '0 10px 28px rgba(0, 107, 255, 0.22)',
          }}
        >
          {entry.cta}
          <ArrowRight size={17} strokeWidth={2.5} />
        </Link>
      </div>
    </>
  );
}

function SecondaryLink({
  to,
  eyebrow,
  title,
  desc,
}: {
  to: string;
  eyebrow: string;
  title: string;
  desc: string;
}) {
  return (
    <Link
      to={to}
      style={{
        display: 'block',
        textDecoration: 'none',
        color: 'inherit',
        padding: '32px 36px',
        borderRadius: 20,
        border: '1px solid #e8e8e8',
        backgroundColor: '#fafafa',
        transition: 'box-shadow 180ms ease, border-color 180ms ease',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = '0 12px 32px rgba(15,23,42,0.07)';
        e.currentTarget.style.borderColor = '#cbd5e1';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = 'none';
        e.currentTarget.style.borderColor = '#e8e8e8';
      }}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: '0.12em',
          color: '#64748b',
          marginBottom: 10,
        }}
      >
        {eyebrow}
      </div>
      <div
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
      >
        <div style={{ fontSize: 22, fontWeight: 600, color: '#0f172a', letterSpacing: '-0.02em' }}>
          {title}
        </div>
        <ArrowRight size={18} color="#64748b" />
      </div>
      <p style={{ margin: '10px 0 0', fontSize: 15, color: '#64748b', lineHeight: 1.55 }}>{desc}</p>
    </Link>
  );
}
