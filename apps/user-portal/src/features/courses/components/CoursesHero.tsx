import { Search, X } from 'lucide-react';
import { Heading, Stack, Text } from '@qhxh/ui';

interface CoursesHeroProps {
  search: string;
  onSearchChange: (value: string) => void;
  collectionCount: number;
  videoCount: number;
  inCollection?: boolean;
}

export function CoursesHero({
  search,
  onSearchChange,
  collectionCount,
  videoCount,
  inCollection = false,
}: CoursesHeroProps) {
  return (
    <section
      style={{
        position: 'relative',
        overflow: 'hidden',
        background: 'linear-gradient(135deg, #0a0a0a 0%, #171717 45%, #1c1914 100%)',
        color: '#fff',
        paddingBlock: 'clamp(40px, 7vw, 72px)',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.28,
          backgroundImage: 'url(/noise.svg)',
          backgroundRepeat: 'repeat',
          backgroundSize: '200px 200px',
          pointerEvents: 'none',
        }}
        aria-hidden="true"
      />
      <div
        style={{
          position: 'absolute',
          width: 480,
          height: 480,
          right: '-120px',
          top: '-160px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(201,162,39,0.22) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
        aria-hidden="true"
      />

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          maxWidth: 1120,
          margin: '0 auto',
          paddingInline: 'var(--spacing-6)',
        }}
      >
        <Stack gap={4} style={{ maxWidth: 720 }}>
          <Text
            type="label"
            size="sm"
            weight="semibold"
            style={{ color: 'rgba(255,255,255,0.62)', letterSpacing: '0.12em' }}
          >
            COURSE CENTER
          </Text>
          <Heading
            level={1}
            style={{
              color: '#fff',
              fontSize: 'clamp(32px, 5vw, 48px)',
              letterSpacing: '-0.03em',
              lineHeight: 1.12,
            }}
          >
            课程中心
          </Heading>
          <Text
            type="body"
            size="lg"
            style={{ color: 'rgba(255,255,255,0.72)', lineHeight: 1.6, maxWidth: 560 }}
          >
            名师录播，按考试科目与课型筛选。合集以系列叠图展示，未纳入合集的视频单独列出。
          </Text>

          <div
            style={{
              marginTop: 'var(--spacing-3)',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              maxWidth: 560,
              height: 52,
              paddingInline: 16,
              borderRadius: 12,
              backgroundColor: '#fff',
              boxShadow: '0 8px 24px -8px rgba(0,0,0,0.35)',
            }}
          >
            <Search size={18} color="var(--geist-gray-700)" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="搜索视频标题、教师或简介…"
              aria-label="搜索视频"
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                fontSize: 15,
                color: 'var(--geist-gray-1000)',
                background: 'transparent',
              }}
            />
            {search ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="清除搜索"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 28,
                  height: 28,
                  border: 'none',
                  borderRadius: 9999,
                  background: 'var(--geist-gray-100)',
                  color: 'var(--geist-gray-800)',
                  cursor: 'pointer',
                }}
              >
                <X size={14} />
              </button>
            ) : null}
          </div>

          <Text type="supporting" size="sm" style={{ color: 'rgba(255,255,255,0.55)' }}>
            {inCollection
              ? videoCount > 0
                ? `合集内 ${videoCount} 条视频`
                : '浏览已上架的录播课'
              : collectionCount + videoCount > 0
                ? `共 ${collectionCount} 个合集 · ${videoCount} 条视频`
                : '浏览已上架的录播课'}
          </Text>
        </Stack>
      </div>
    </section>
  );
}
