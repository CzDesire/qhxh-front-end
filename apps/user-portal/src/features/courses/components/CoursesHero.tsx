import { Search, X } from 'lucide-react';
import { Heading, Stack, Text } from '@qhxh/ui';

interface CoursesHeroProps {
  search: string;
  onSearchChange: (value: string) => void;
  total: number;
}

export function CoursesHero({ search, onSearchChange, total }: CoursesHeroProps) {
  return (
    <section
      style={{
        position: 'relative',
        overflow: 'hidden',
        background:
          'linear-gradient(135deg, #0a0a0a 0%, #171717 45%, #1a2332 100%)',
        color: '#fff',
        paddingBlock: 'clamp(48px, 8vw, 88px)',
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
          width: 420,
          height: 420,
          right: '-80px',
          top: '-120px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0,107,255,0.28) 0%, transparent 70%)',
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
            style={{ color: 'rgba(255,255,255,0.62)', letterSpacing: '0.08em' }}
          >
            COURSE CENTER
          </Text>
          <Heading
            level={1}
            style={{
              color: '#fff',
              fontSize: 'clamp(32px, 5vw, 52px)',
              letterSpacing: '-0.03em',
              lineHeight: 1.12,
            }}
          >
            探索适合你的学习路径
          </Heading>
          <Text
            type="body"
            size="lg"
            style={{ color: 'rgba(255,255,255,0.72)', lineHeight: 1.6, maxWidth: 560 }}
          >
            公开课、录播课、真题练习与教辅资料一站聚合。从入门到冲刺，找到下一步该学什么。
          </Text>

          <div
            style={{
              marginTop: 'var(--spacing-4)',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              maxWidth: 560,
              height: 52,
              paddingInline: 16,
              borderRadius: 12,
              backgroundColor: '#fff',
              border: '1px solid rgba(255,255,255,0.12)',
              boxShadow:
                '0 1px 1px rgba(0, 0, 0, 0.02), 0 8px 16px -4px rgba(0, 0, 0, 0.12)',
            }}
          >
            <Search size={18} color="var(--geist-gray-700)" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="搜索课程名称、教师或学科..."
              aria-label="搜索课程"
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
            当前可浏览 {total} 门课程与学习资源
          </Text>
        </Stack>
      </div>
    </section>
  );
}
