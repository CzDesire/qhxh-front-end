# 02 - M1: Geist 设计系统与 Tailwind 基础

## 目标

将 `design.md` 中的 Geist Token 映射为工程可消费的 CSS 变量与 Tailwind 配置，建立 `@qhxh/ui` 的基础样式层，确保三端共享同一套颜色、字体、圆角、阴影、聚焦环与动效标准。

## 前置依赖

- 已完成 `01-M1-Monorepo脚手架与开发工作流.md`。
- `packages/ui/` 目录已创建（可在本任务中一并创建）。
- 已阅读 `design.md`。

## 输出产物清单

```text
packages/ui/
├── package.json
├── tailwind.config.ts
├── postcss.config.js
├── tsconfig.json
├── src/
│   ├── styles/
│   │   ├── globals.css          # CSS variables + base styles
│   │   └── geist-fonts.css      # @font-face 或 CDN 引入
│   └── lib/
│       └── utils.ts             # cn 工具（后续 @qhxh/utils 未就绪时可先内联）
```

## 关键约束

- 所有颜色必须通过 CSS 变量引用；Tailwind 配置中 `colors` 只能映射到 CSS 变量，不能硬编码 hex。
- 聚焦环必须使用 `box-shadow: 0 0 0 2px #ffffff, 0 0 0 4px #006bff`。
- 字体使用 Geist Sans（正文/UI）和 Geist Mono（代码/数据）。优先通过 `npm:@fontsource/geist-sans` / `geist-mono` 或 Vercel CDN 加载；二选一后保持一致。
- Dark Mode 暂不实现，但所有颜色必须经 CSS 变量，预留 `data-theme="dark"` 切换能力。
- 默认基础字号为 16px；`body` 使用 `copy-14`（14px/20px）。

## 实现步骤

### 1. 创建 `packages/ui/package.json`

```json
{
  "name": "@qhxh/ui",
  "version": "0.0.1",
  "private": true,
  "type": "module",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "exports": {
    ".": "./src/index.ts",
    "./styles": "./src/styles/globals.css"
  },
  "scripts": {
    "lint": "eslint .",
    "lint:fix": "eslint . --fix",
    "format:check": "prettier --check \"**/*.{ts,tsx,css}\"",
    "format": "prettier --write \"**/*.{ts,tsx,css}\"",
    "typecheck": "tsc --noEmit",
    "storybook": "storybook dev -p 6006",
    "build-storybook": "storybook build"
  },
  "dependencies": {
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.3.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "autoprefixer": "^10.4.19",
    "postcss": "^8.4.38",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "tailwindcss": "^3.4.3",
    "typescript": "^5.4.5"
  },
  "peerDependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  }
}
```

### 2. Tailwind 配置

`packages/ui/tailwind.config.ts`：

```ts
import type { Config } from 'tailwindcss';

export default {
  darkMode: ['class', '[data-theme="dark"]'],
  content: ['./src/**/*.{ts,tsx}', '../../apps/*/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: {
          100: 'var(--geist-background-100)',
          200: 'var(--geist-background-200)',
        },
        foreground: 'var(--geist-gray-1000)',
        primary: 'var(--geist-gray-1000)',
        secondary: 'var(--geist-gray-900)',
        muted: 'var(--geist-gray-700)',
        accent: 'var(--geist-blue-700)',
        destructive: 'var(--geist-red-800)',
        success: 'var(--geist-green-700)',
        warning: 'var(--geist-amber-700)',
        gray: {
          100: 'var(--geist-gray-100)',
          200: 'var(--geist-gray-200)',
          300: 'var(--geist-gray-300)',
          400: 'var(--geist-gray-400)',
          500: 'var(--geist-gray-500)',
          600: 'var(--geist-gray-600)',
          700: 'var(--geist-gray-700)',
          800: 'var(--geist-gray-800)',
          900: 'var(--geist-gray-900)',
          1000: 'var(--geist-gray-1000)',
        },
        'gray-alpha': {
          100: 'var(--geist-gray-alpha-100)',
          200: 'var(--geist-gray-alpha-200)',
          300: 'var(--geist-gray-alpha-300)',
          400: 'var(--geist-gray-alpha-400)',
          500: 'var(--geist-gray-alpha-500)',
          600: 'var(--geist-gray-alpha-600)',
          700: 'var(--geist-gray-alpha-700)',
          800: 'var(--geist-gray-alpha-800)',
          900: 'var(--geist-gray-alpha-900)',
          1000: 'var(--geist-gray-alpha-1000)',
        },
        blue: {
          100: 'var(--geist-blue-100)',
          200: 'var(--geist-blue-200)',
          300: 'var(--geist-blue-300)',
          400: 'var(--geist-blue-400)',
          500: 'var(--geist-blue-500)',
          600: 'var(--geist-blue-600)',
          700: 'var(--geist-blue-700)',
          800: 'var(--geist-blue-800)',
          900: 'var(--geist-blue-900)',
          1000: 'var(--geist-blue-1000)',
        },
        // red / amber / green / teal / purple / pink 同理映射
      },
      fontFamily: {
        sans: ['Geist Sans', 'system-ui', 'sans-serif'],
        mono: ['Geist Mono', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        'heading-72': ['72px', { lineHeight: '72px', letterSpacing: '-4.32px', fontWeight: '600' }],
        'heading-64': ['64px', { lineHeight: '64px', letterSpacing: '-3.84px', fontWeight: '600' }],
        'heading-56': ['56px', { lineHeight: '56px', letterSpacing: '-3.36px', fontWeight: '600' }],
        'heading-48': ['48px', { lineHeight: '56px', letterSpacing: '-2.88px', fontWeight: '600' }],
        'heading-40': ['40px', { lineHeight: '48px', letterSpacing: '-2.4px', fontWeight: '600' }],
        'heading-32': ['32px', { lineHeight: '40px', letterSpacing: '-1.28px', fontWeight: '600' }],
        'heading-24': ['24px', { lineHeight: '32px', letterSpacing: '-0.96px', fontWeight: '600' }],
        'heading-20': ['20px', { lineHeight: '26px', letterSpacing: '-0.4px', fontWeight: '600' }],
        'heading-16': ['16px', { lineHeight: '24px', letterSpacing: '-0.32px', fontWeight: '600' }],
        'heading-14': ['14px', { lineHeight: '20px', letterSpacing: '-0.28px', fontWeight: '600' }],
        'button-16': ['16px', { lineHeight: '20px', fontWeight: '500' }],
        'button-14': ['14px', { lineHeight: '20px', fontWeight: '500' }],
        'button-12': ['12px', { lineHeight: '16px', fontWeight: '500' }],
        'label-20': ['20px', { lineHeight: '32px', fontWeight: '400' }],
        'label-18': ['18px', { lineHeight: '20px', fontWeight: '400' }],
        'label-16': ['16px', { lineHeight: '20px', fontWeight: '400' }],
        'label-14': ['14px', { lineHeight: '20px', fontWeight: '400' }],
        'label-13': ['13px', { lineHeight: '16px', fontWeight: '400' }],
        'label-12': ['12px', { lineHeight: '16px', fontWeight: '400' }],
        'copy-24': ['24px', { lineHeight: '36px', fontWeight: '400' }],
        'copy-20': ['20px', { lineHeight: '36px', fontWeight: '400' }],
        'copy-18': ['18px', { lineHeight: '28px', fontWeight: '400' }],
        'copy-16': ['16px', { lineHeight: '24px', fontWeight: '400' }],
        'copy-14': ['14px', { lineHeight: '20px', fontWeight: '400' }],
        'copy-13': ['13px', { lineHeight: '18px', fontWeight: '400' }],
        'copy-12': ['12px', { lineHeight: '16px', fontWeight: '400' }],
      },
      borderRadius: {
        sm: '6px',
        md: '12px',
        lg: '16px',
        full: '9999px',
      },
      boxShadow: {
        'focus-ring': '0 0 0 2px #ffffff, 0 0 0 4px #006bff',
        raised: '0 2px 2px rgba(0, 0, 0, 0.04)',
        popover:
          '0 1px 1px rgba(0, 0, 0, 0.02), 0 4px 8px -4px rgba(0, 0, 0, 0.04), 0 16px 24px -8px rgba(0, 0, 0, 0.06)',
        modal:
          '0 1px 1px rgba(0, 0, 0, 0.02), 0 8px 16px -4px rgba(0, 0, 0, 0.04), 0 24px 32px -8px rgba(0, 0, 0, 0.06)',
      },
      transitionTimingFunction: {
        geist: 'cubic-bezier(0.175, 0.885, 0.32, 1.1)',
      },
      transitionDuration: {
        '150': '150ms',
        '200': '200ms',
        '300': '300ms',
      },
    },
  },
  plugins: [],
} satisfies Config;
```

> 完整映射 red/amber/green/teal/purple/pink 等颜色变量，按 design.md 补全。

### 3. CSS 变量文件

`packages/ui/src/styles/globals.css`：

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --geist-background-100: #ffffff;
    --geist-background-200: #fafafa;
    --geist-gray-100: #f2f2f2;
    --geist-gray-200: #ebebeb;
    --geist-gray-300: #e6e6e6;
    --geist-gray-400: #eaeaea;
    --geist-gray-500: #c9c9c9;
    --geist-gray-600: #a8a8a8;
    --geist-gray-700: #8f8f8f;
    --geist-gray-800: #7d7d7d;
    --geist-gray-900: #4d4d4d;
    --geist-gray-1000: #171717;
    --geist-gray-alpha-100: #0000000d;
    --geist-gray-alpha-200: #00000015;
    --geist-gray-alpha-300: #0000001a;
    --geist-gray-alpha-400: #00000014;
    --geist-gray-alpha-500: #00000036;
    --geist-gray-alpha-600: #0000003d;
    --geist-gray-alpha-700: #00000070;
    --geist-gray-alpha-800: #00000082;
    --geist-gray-alpha-900: #000000b3;
    --geist-gray-alpha-1000: #000000e8;
    --geist-blue-100: #f0f7ff;
    /* ... 按 design.md 补全全部 blue/red/amber/green/teal/purple/pink */
    --geist-focus-ring: 0 0 0 2px #ffffff, 0 0 0 4px #006bff;
  }

  * {
    @apply border-gray-alpha-400;
  }

  html {
    @apply antialiased;
  }

  body {
    @apply bg-background-100 text-gray-1000 text-copy-14 font-sans;
  }

  /* 聚焦环全局兜底 */
  :focus-visible {
    outline: none;
    box-shadow: var(--geist-focus-ring);
  }

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
  }
}
```

### 4. 字体加载策略

在 `packages/ui/src/styles/geist-fonts.css` 中使用 CDN：

```css
@font-face {
  font-family: 'Geist Sans';
  src: url('https://cdn.jsdelivr.net/npm/geist@1.2.0/dist/fonts/geist-sans/GeistSans-Variable.woff2')
    format('woff2');
  font-weight: 100 900;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: 'Geist Mono';
  src: url('https://cdn.jsdelivr.net/npm/geist@1.2.0/dist/fonts/geist-mono/GeistMono-Variable.woff2')
    format('woff2');
  font-weight: 100 900;
  font-style: normal;
  font-display: swap;
}
```

> 也可改用 `@fontsource/geist-sans` / `@fontsource/geist-mono` 本地包，任选其一。

### 5. PostCSS 配置

`packages/ui/postcss.config.js`：

```js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

### 6. `cn` 工具

`packages/ui/src/lib/utils.ts`：

```ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

### 7. `packages/ui/src/index.ts`

```ts
export * from './lib/utils';
import './styles/globals.css';
import './styles/geist-fonts.css';
```

### 8. 子包 tsconfig

`packages/ui/tsconfig.json`：

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src",
    "baseUrl": "."
  },
  "include": ["src/**/*"]
}
```

## 验收标准

1. `pnpm install` 后 `@qhxh/ui` 的依赖安装成功。
2. `packages/ui` 内 `pnpm typecheck` 通过。
3. Tailwind 配置中所有颜色均引用 CSS 变量；无硬编码 hex（除 `--geist-*` 变量定义外）。
4. 任意测试组件使用 `className="bg-primary text-background-100 shadow-focus-ring"` 可正确渲染。
5. 聚焦环在 `<button>`、`<input>` 上可见，样式为白 2px + 蓝 2px。
6. 页面默认字体为 Geist Sans，无闪烁或 400ms 以上白屏。
7. `prefers-reduced-motion: reduce` 下所有过渡动效被禁用。

## 关联文档

- `00-全局约定与前置说明.md`
- `01-M1-Monorepo脚手架与开发工作流.md`
- `04-M1-共享UI组件库-qhxh-ui.md`
