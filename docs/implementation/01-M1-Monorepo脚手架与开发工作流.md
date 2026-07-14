# 01 - M1: Monorepo 脚手架与开发工作流

## 目标

初始化 `qhxh-front-end/` 的 Monorepo 基础设施，建立 pnpm workspace、Turbo 任务编排、TypeScript 基础配置、ESLint/Prettier/Husky 开发工作流，使三端应用和共享包能够并行开发、统一构建。

## 前置依赖

- 已阅读 `00-全局约定与前置说明.md`。
- Node.js 20+ 与 pnpm 9.x 已安装。
- 当前目录为 `/data/qhxh/qhxh-front-end/`，且为空仓库（仅含 `README.md`、`design.md`、`claude.md`）。

## 输出产物清单

```text
qhxh-front-end/
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
├── tsconfig.base.json
├── eslint.config.mjs
├── .prettierrc
├── .husky/
│   ├── _/
│   └── pre-commit
├── .gitignore
└── README.md（更新工作流说明）
```

## 关键约束

- 使用 pnpm workspace，包范围 `packages/*` 和 `apps/*`。
- root `package.json` 中通过 `pnpm.devDependencies` 安装全局共享的 devDependencies。
- 使用 ESLint Flat Config，包含 `@typescript-eslint`、`eslint-plugin-react`、`eslint-plugin-react-hooks`、`eslint-plugin-jsx-a11y`、`eslint-config-prettier`。
- Prettier 配置：`singleQuote: true`、`semi: true`、`trailingComma: all`、`printWidth: 100`。
- Husky + lint-staged：提交前对暂存文件执行 `eslint --fix` 和 `prettier --write`。
- 所有脚本必须能通过 `pnpm <script>` 在 root 运行。

## 实现步骤

### 1. 初始化 root package.json

创建 `package.json`：

```json
{
  "name": "qhxh-front-end",
  "private": true,
  "version": "0.0.1",
  "description": "启汇曦和前端 Monorepo",
  "packageManager": "pnpm@9.x.x",
  "engines": {
    "node": ">=20.0.0",
    "pnpm": ">=9.0.0"
  },
  "scripts": {
    "dev:user": "turbo run dev --filter=user-portal",
    "dev:teacher": "turbo run dev --filter=teacher-portal",
    "dev:admin": "turbo run dev --filter=admin-portal",
    "dev:ui": "turbo run dev --filter=@qhxh/ui",
    "build": "turbo run build",
    "typecheck": "turbo run typecheck",
    "lint": "turbo run lint",
    "lint:fix": "turbo run lint:fix",
    "format:check": "prettier --check \"**/*.{ts,tsx,js,jsx,json,md}\"",
    "format": "prettier --write \"**/*.{ts,tsx,js,jsx,json,md}\"",
    "test": "turbo run test",
    "storybook": "turbo run storybook --filter=@qhxh/ui",
    "prepare": "husky"
  },
  "devDependencies": {
    "@types/node": "^20.12.0",
    "eslint": "^8.57.0",
    "eslint-config-prettier": "^9.1.0",
    "eslint-plugin-jsx-a11y": "^6.8.0",
    "eslint-plugin-react": "^7.34.0",
    "eslint-plugin-react-hooks": "^4.6.0",
    "eslint-plugin-react-refresh": "^0.4.0",
    "husky": "^9.0.0",
    "lint-staged": "^15.2.0",
    "prettier": "^3.2.0",
    "prettier-plugin-tailwindcss": "^0.5.0",
    "turbo": "^2.0.0",
    "typescript": "^5.4.5"
  }
}
```

> 注意：将 `pnpm@9.x.x` 替换为当前安装的具体版本号。

### 2. 创建 workspace 与 Turbo 配置

`pnpm-workspace.yaml`：

```yaml
packages:
  - 'packages/*'
  - 'apps/*'
```

`turbo.json`：

```json
{
  "$schema": "https://turbo.build/schema.json",
  "globalDependencies": ["**/.env.*local"],
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", "storybook-static/**"]
    },
    "typecheck": {
      "dependsOn": ["^build"]
    },
    "lint": {},
    "lint:fix": {},
    "test": {},
    "dev": {
      "cache": false,
      "persistent": true
    },
    "storybook": {
      "cache": false,
      "persistent": true
    }
  }
}
```

### 3. TypeScript 基础配置

`tsconfig.base.json`：

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "paths": {
      "@qhxh/config": ["./packages/config/src/index.ts"],
      "@qhxh/types": ["./packages/types/src/index.ts"],
      "@qhxh/utils": ["./packages/utils/src/index.ts"],
      "@qhxh/ui": ["./packages/ui/src/index.ts"],
      "@qhxh/api": ["./packages/api/src/index.ts"],
      "@qhxh/auth": ["./packages/auth/src/index.ts"],
      "@qhxh/ai": ["./packages/ai/src/index.ts"]
    }
  }
}
```

### 4. ESLint Flat Config

`eslint.config.mjs`：

```js
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactRefresh from 'eslint-plugin-react-refresh';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  { ignores: ['**/dist', '**/node_modules', '**/.turbo', '**/.husky'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: {
      react,
      'react-hooks': reactHooks,
      'jsx-a11y': jsxA11y,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...react.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.configs.recommended.rules,
      'react/react-in-jsx-scope': 'off',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
    settings: {
      react: { version: 'detect' },
    },
  },
  prettier,
);
```

### 5. Prettier 配置

`.prettierrc`：

```json
{
  "singleQuote": true,
  "semi": true,
  "trailingComma": "all",
  "printWidth": 100,
  "plugins": ["prettier-plugin-tailwindcss"]
}
```

### 6. Husky + lint-staged

`.husky/pre-commit`：

```bash
#!/bin/sh
pnpm exec lint-staged
```

在 `package.json` 中添加：

```json
"lint-staged": {
  "*.{ts,tsx,js,jsx}": ["eslint --fix", "prettier --write"],
  "*.{json,md}": ["prettier --write"]
}
```

`.gitignore`：

```gitignore
node_modules
.pnpm-store
dist
.turbo
*.log
.env
.env.local
.env.*.local
.DS_Store
coverage
storybook-static
```

### 7. README 工作流说明更新

在 `README.md` 顶部或独立位置补充：

```markdown
## 开发命令

- `pnpm install` — 安装依赖
- `pnpm dev:user` / `pnpm dev:teacher` / `pnpm dev:admin` — 启动三端
- `pnpm dev:ui` — 启动 Storybook
- `pnpm build` — 构建全部
- `pnpm typecheck` — 全量类型检查
- `pnpm lint` / `pnpm lint:fix` — 代码检查与修复
- `pnpm format:check` / `pnpm format` — 格式化检查与修复
- `pnpm test` — 运行测试
```

## 验收标准

1. `pnpm install` 在 root 成功完成，无依赖冲突。
2. `pnpm build`（此时只有 root 基础设施，无实际包）不报错或提示无任务。
3. `pnpm lint`、`pnpm format:check` 在 root 成功执行。
4. `.husky/pre-commit` 存在且可执行；提交任意文件时触发 lint-staged。
5. `turbo.json`、`pnpm-workspace.yaml` 配置能被 Turbo 正确解析。
6. 类型配置 `tsconfig.base.json` 覆盖 `target: ES2022`、`moduleResolution: Bundler`、`jsx: react-jsx`。

## 关联文档

- `00-全局约定与前置说明.md`
- 后续所有包/应用的实施文档
