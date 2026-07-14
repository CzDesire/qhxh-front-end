# 16 - 测试策略与 DevOps 部署

## 目标

建立完整的测试体系（Vitest + RTL + MSW + Storybook）和 DevOps 部署流程（Docker + nginx + CI/CD 脚本），确保代码质量与可重复交付。

## 前置依赖

- 已完成 `01-M1-Monorepo脚手架与开发工作流.md`。
- 已完成 `04-M1-共享UI组件库-qhxh-ui.md`。
- 三端应用均已创建。

## 输出产物清单

```text
qhxh-front-end/
├── vitest.workspace.ts
├── packages/
│   ├── utils/vitest.config.ts
│   ├── api/vitest.config.ts
│   └── ui/vitest.config.ts
├── apps/
│   ├── user-portal/vitest.config.ts
│   ├── teacher-portal/vitest.config.ts
│   └── admin-portal/vitest.config.ts
├── docker/
│   ├── Dockerfile.user
│   ├── Dockerfile.teacher
│   ├── Dockerfile.admin
│   └── nginx.conf
└── .github/
    └── workflows/
        └── ci.yml
```

## 关键约束

- 单元/Hook/Store 测试使用 Vitest + React Testing Library。
- 组件测试使用 Storybook interaction tests。
- API/集成测试使用 MSW 2.x mock 后端。
- E2E（可选）使用 Playwright，覆盖登录 -> 练习 -> 提交 -> 报告。
- 每个 portal 独立 Dockerfile（node builder + nginx alpine）。
- nginx 配置 SPA fallback + `/api/` 反向代理到后端。

## 实现步骤

### 1. 安装测试依赖

在 root：

```bash
pnpm add -D vitest @vitest/ui @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom msw @mswjs/data
```

### 2. Vitest 配置

`vitest.workspace.ts`：

```ts
import { defineWorkspace } from 'vitest/config';

export default defineWorkspace(['packages/*', 'apps/*']);
```

`packages/utils/vitest.config.ts`：

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
  },
});
```

`packages/ui/vitest.config.ts` 和 app 的 vitest config 使用 `environment: 'jsdom'`。

### 3. MSW 配置

`apps/user-portal/src/mocks/browser.ts` 和 `server.ts`：

```ts
import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

export const worker = setupWorker(...handlers);
```

`handlers.ts` 中 mock `/api/login`、`/api/getInfo`、`/api/getRouters`、内容接口等。

在 `main.tsx` 中开发环境启用 worker：

```ts
async function enableMocking() {
  if (process.env.NODE_ENV !== 'development') return;
  const { worker } = await import('./mocks/browser');
  return worker.start();
}

enableMocking().then(() => {
  ReactDOM.createRoot(...).render(...);
});
```

### 4. 测试示例

`packages/utils/src/permission.test.ts` 已在 03 中提供。

`packages/ui/src/components/ui/button.test.tsx`：

```tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { Button } from './button';

describe('Button', () => {
  it('renders and handles click', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Click me</Button>);
    fireEvent.click(screen.getByText('Click me'));
    expect(onClick).toHaveBeenCalled();
  });
});
```

### 5. Storybook Interaction Tests

在 `button.stories.tsx` 中：

```tsx
export const Clickable: Story = {
  args: { children: 'Click' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button'));
  },
};
```

### 6. Dockerfile

`docker/Dockerfile.user`：

```dockerfile
# build stage
FROM node:20-alpine AS builder
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@9.0.0 --activate
COPY pnpm-lock.yaml package.json pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY packages ./packages
COPY apps/user-portal ./apps/user-portal
RUN pnpm install --frozen-lockfile
RUN pnpm --filter=user-portal build

# serve stage
FROM nginx:alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/user-portal/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

`docker/nginx.conf`：

```nginx
server {
  listen 80;
  server_name localhost;
  root /usr/share/nginx/html;
  index index.html;

  location / {
    try_files $uri $uri/ /index.html;
  }

  location /api/ {
    proxy_pass http://backend:8080/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
  }

  location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
  }
}
```

### 7. CI/CD

`.github/workflows/ci.yml`：

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  ci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v3
        with:
          version: 9
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'pnpm'
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm typecheck
      - run: pnpm test
      - run: pnpm build
```

## 验收标准

1. `pnpm test` 在 root 运行，执行所有包和应用的单测。
2. 核心工具函数、API 刷新锁、权限匹配有单元测试覆盖。
3. Storybook interaction tests 可运行。
4. MSW mock 在开发环境可用，登录等流程可不依赖后端。
5. Docker build 三端均成功：`docker build -f docker/Dockerfile.user -t qhxh-user .`
6. nginx 容器启动后，SPA fallback 和 `/api/` 反向代理工作正常。
7. CI 工作流在 push/PR 时自动执行 lint/typecheck/test/build。

## 关联文档

- `00-全局约定与前置说明.md`
- `01-M1-Monorepo脚手架与开发工作流.md`
- `04-M1-共享UI组件库-qhxh-ui.md`
- `05-M1-API客户端与请求治理.md`
