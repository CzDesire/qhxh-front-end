# 04 - M1: 共享 UI 组件库 @qhxh/ui

## 目标

在 `packages/ui` 中初始化 shadcn/ui，覆盖为 Geist 皮肤，完成基础 Primitive 组件、品牌组件 `Thinking` 和少量业务组件，并配置 Storybook 用于视觉回归与文档。

## 前置依赖

- 已完成 `02-M1-Geist设计系统与Tailwind基础.md`。
- 已完成 `03-M1-共享配置与类型工具包.md`（或至少 `cn` 函数可用）。
- 已安装 pnpm workspace 依赖。

## 输出产物清单

```text
packages/ui/
├── components.json
├── src/
│   ├── components/
│   │   ├── ui/                # shadcn primitive components
│   │   │   ├── button.tsx
│   │   │   ├── input.tsx
│   │   │   ├── card.tsx
│   │   │   ├── select.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── toast.tsx
│   │   │   ├── dropdown-menu.tsx
│   │   │   ├── tabs.tsx
│   │   │   └── table.tsx
│   │   ├── brand/             # QHXH 品牌组件
│   │   │   └── thinking.tsx
│   │   └── domain/            # 业务通用组件（初版）
│   │       ├── empty-state.tsx
│   │       └── data-chart.tsx
│   ├── hooks/
│   │   └── use-toast.ts
│   ├── lib/
│   │   └── utils.ts
│   ├── index.ts
│   └── styles/
│       ├── globals.css
│       └── geist-fonts.css
├── .storybook/
│   ├── main.ts
│   ├── preview.ts
│   └── preview-body.html
└── package.json（已创建）
```

## 关键约束

- 所有 shadcn/ui 组件必须替换为 Geist Token：颜色、圆角、阴影、聚焦环。
- 禁止在组件中硬编码十六进制颜色，必须通过 Tailwind 工具类或 CSS 变量。
- `Thinking` 组件必须支持 `page`、`button`、`inline` 三种变体，文案为 **Thinking · 深度思考中**。
- 组件使用 `class-variance-authority` (CVA) 管理变体。
- Storybook 必须引入 `@qhxh/ui/styles` 并展示 Geist 皮肤效果。

## 实现步骤

### 1. 初始化 shadcn/ui

在 `packages/ui` 目录下执行：

```bash
npx shadcn-ui@latest init --base-color neutral --yes
```

生成的 `components.json` 应类似：

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "default",
  "rsc": false,
  "tsx": true,
  "tailwind": {
    "config": "tailwind.config.ts",
    "css": "src/styles/globals.css",
    "baseColor": "neutral",
    "cssVariables": true,
    "prefix": ""
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils"
  }
}
```

### 2. 安装 Primitive 组件

```bash
cd packages/ui
npx shadcn-ui@latest add button input card select dialog toast dropdown-menu tabs table
```

### 3. 改造 Button 为 Geist 皮肤

`src/components/ui/button.tsx` 核心变体：

```tsx
import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center whitespace-nowrap rounded-sm font-button-14 transition-colors duration-150 ease-geist focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent disabled:pointer-events-none disabled:bg-gray-100 disabled:text-gray-700',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-background-100 hover:bg-gray-900 active:bg-gray-800',
        secondary:
          'bg-background-100 text-primary border border-gray-alpha-400 hover:bg-gray-100 active:bg-gray-200',
        tertiary: 'bg-transparent text-primary hover:bg-gray-alpha-100 active:bg-gray-alpha-200',
        error: 'bg-destructive text-white hover:bg-red-900 active:bg-red-1000',
        ghost: 'hover:bg-gray-alpha-100 active:bg-gray-alpha-200',
        link: 'text-accent underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-3',
        sm: 'h-8 px-2 text-button-14',
        lg: 'h-12 px-4 text-button-16',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = 'Button';

export { Button, buttonVariants };
```

### 4. 改造 Input

`src/components/ui/input.tsx`：

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'border-gray-alpha-400 bg-background-100 text-label-14 text-primary ease-geist flex h-10 w-full rounded-sm border px-3 transition-colors duration-150 placeholder:text-gray-700',
          'focus-visible:border-accent focus-visible:shadow-focus-ring focus-visible:outline-none',
          'disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-700',
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = 'Input';

export { Input };
```

### 5. 品牌组件 Thinking

`src/components/brand/thinking.tsx`：

```tsx
import { cn } from '@/lib/utils';

type ThinkingVariant = 'page' | 'button' | 'inline';

interface ThinkingProps {
  variant?: ThinkingVariant;
  className?: string;
}

export function Thinking({ variant = 'inline', className }: ThinkingProps) {
  const base = 'inline-flex items-center gap-2 text-gray-700';
  const variants: Record<ThinkingVariant, string> = {
    page: 'flex h-full min-h-[200px] w-full flex-col items-center justify-center text-copy-18',
    button: 'h-10 px-3 text-button-14',
    inline: 'text-label-14',
  };

  return (
    <div className={cn(base, variants[variant], className)} role="status" aria-live="polite">
      <span className="relative flex h-3 w-3">
        <span className="bg-accent absolute inline-flex h-full w-full animate-ping rounded-full opacity-75" />
        <span className="bg-accent relative inline-flex h-3 w-3 rounded-full" />
      </span>
      <span>Thinking · 深度思考中</span>
    </div>
  );
}
```

### 6. Empty State 与 DataChart（初版）

`src/components/domain/empty-state.tsx`：

```tsx
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn('flex flex-col items-center justify-center gap-3 py-12 text-center', className)}
    >
      <p className="text-heading-20 text-primary">{title}</p>
      {description && <p className="text-copy-14 text-secondary max-w-sm">{description}</p>}
      {action}
    </div>
  );
}
```

`src/components/domain/data-chart.tsx`（占位实现，后续扩展）：

```tsx
import { cn } from '@/lib/utils';

interface DataChartProps {
  title?: string;
  className?: string;
  children?: React.ReactNode;
}

export function DataChart({ title, className, children }: DataChartProps) {
  return (
    <div
      className={cn(
        'border-gray-alpha-400 bg-background-100 shadow-raised rounded-md border p-4',
        className,
      )}
    >
      {title && <h3 className="text-heading-16 mb-4">{title}</h3>}
      <div className="min-h-[200px]">{children}</div>
    </div>
  );
}
```

### 7. 导出入口

`src/index.ts`：

```ts
import './styles/globals.css';
import './styles/geist-fonts.css';

export * from './lib/utils';
export * from './components/ui/button';
export * from './components/ui/input';
export * from './components/ui/card';
export * from './components/ui/select';
export * from './components/ui/dialog';
export * from './components/ui/toast';
export * from './components/ui/dropdown-menu';
export * from './components/ui/tabs';
export * from './components/ui/table';
export * from './components/brand/thinking';
export * from './components/domain/empty-state';
export * from './components/domain/data-chart';
export * from './hooks/use-toast';
```

### 8. Storybook 配置

`packages/ui/.storybook/main.ts`：

```ts
import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-essentials', '@storybook/addon-interactions', '@storybook/addon-a11y'],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
};

export default config;
```

`packages/ui/.storybook/preview.ts`：

```ts
import type { Preview } from '@storybook/react';
import '../src/styles/globals.css';
import '../src/styles/geist-fonts.css';

const preview: Preview = {
  parameters: {
    backgrounds: {
      default: 'light',
      values: [{ name: 'light', value: '#ffffff' }],
    },
    actions: { argTypesRegex: '^on[A-Z].*' },
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/ } },
  },
};

export default preview;
```

`packages/ui/package.json` 中补充 Storybook 依赖：

```json
"devDependencies": {
  "@storybook/addon-a11y": "^8.0.0",
  "@storybook/addon-essentials": "^8.0.0",
  "@storybook/addon-interactions": "^8.0.0",
  "@storybook/react": "^8.0.0",
  "@storybook/react-vite": "^8.0.0",
  "storybook": "^8.0.0"
}
```

编写示例 Story：`src/components/ui/button.stories.tsx`：

```tsx
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from './button';

const meta: Meta<typeof Button> = {
  component: Button,
  title: 'UI/Button',
};

export default meta;
type Story = StoryObj<typeof Button>;

export const Primary: Story = { args: { variant: 'primary', children: 'Primary' } };
export const Secondary: Story = { args: { variant: 'secondary', children: 'Secondary' } };
export const Tertiary: Story = { args: { variant: 'tertiary', children: 'Tertiary' } };
export const Error: Story = { args: { variant: 'error', children: 'Delete' } };
export const Loading: Story = {
  args: { disabled: true, children: 'Loading' },
};
```

## 验收标准

1. `npx shadcn-ui@latest init` 成功，且 `components.json` 指向 `packages/ui` 的 Tailwind/CSS 配置。
2. `Button`、`Input`、`Thinking` 组件渲染正确，颜色/圆角/聚焦环符合 Geist 规范。
3. `Thinking` 三种变体均可用，文案为 **Thinking · 深度思考中**。
4. Storybook 可通过 `pnpm storybook` 启动，Button 等组件 story 可正常展示。
5. `packages/ui` 内 `pnpm typecheck` 通过。
6. 无硬编码十六进制颜色出现在组件 className 中（CSS 变量定义除外）。
7. 所有组件支持 `className` 扩展；基础交互组件显示可见聚焦环。

## 关联文档

- `00-全局约定与前置说明.md`
- `02-M1-Geist设计系统与Tailwind基础.md`
- `03-M1-共享配置与类型工具包.md`
- `07-M1-三端登录与基础骨架.md`
