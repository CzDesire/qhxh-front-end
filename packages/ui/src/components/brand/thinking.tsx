import { Stack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';

type ThinkingVariant = 'page' | 'button' | 'inline';

interface ThinkingProps {
  variant?: ThinkingVariant;
  style?: React.CSSProperties;
  /**
   * 展示文案。默认「Thinking · 深度思考中」仅适合 AI 流式场景；
   * 路由懒加载 / 列表请求请传「加载中…」，避免用户误以为模型在推理。
   */
  label?: string;
}

export function Thinking({
  variant = 'inline',
  style,
  label = 'Thinking · 深度思考中',
}: ThinkingProps) {
  const isPage = variant === 'page';

  return (
    <Stack
      direction={isPage ? 'vertical' : 'horizontal'}
      gap={2}
      vAlign="center"
      hAlign={isPage ? 'center' : undefined}
      style={{
        ...(isPage ? { minHeight: 200, width: '100%' } : { display: 'inline-flex' }),
        ...style,
      }}
      role="status"
      aria-live="polite"
    >
      <span
        style={{
          position: 'relative',
          display: 'inline-flex',
          width: 12,
          height: 12,
        }}
      >
        <span
          style={{
            position: 'absolute',
            inset: 0,
            display: 'inline-flex',
            width: '100%',
            height: '100%',
            borderRadius: '9999px',
            backgroundColor: 'var(--color-accent)',
            opacity: 0.75,
            animation: 'astryx-ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite',
          }}
        />
        <span
          style={{
            position: 'relative',
            display: 'inline-flex',
            width: 12,
            height: 12,
            borderRadius: '9999px',
            backgroundColor: 'var(--color-accent)',
          }}
        />
      </span>
      <Text type={isPage ? 'large' : 'label'} color="secondary">
        {label}
      </Text>
    </Stack>
  );
}
