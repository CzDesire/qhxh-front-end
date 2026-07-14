# QHXH 前端技术架构设计计划

## 开发命令

- `pnpm install` — 安装依赖
- `pnpm dev:user` / `pnpm dev:teacher` / `pnpm dev:admin` — 启动三端
- `pnpm dev:ui` — 启动 Storybook
- `pnpm build` — 构建全部
- `pnpm typecheck` — 全量类型检查
- `pnpm lint` / `pnpm lint:fix` — 代码检查与修复
- `pnpm format:check` / `pnpm format` — 格式化检查与修复
- `pnpm test` — 运行测试

## Context

启汇曦和（QHXH）需要在 `qhxh-front-end` 目录下建设三个 Web 前端门户：用户端（IELTS/A-Level 练习、课程、资料）、教师端（课堂、批改、课表、学生管理）、管理员端（内容、用户、课表、系统配置）。后端已确定采用 RuoYi-Vue-Plus 5.x 作为纯权限中台，前端必须自研 React + Geist 设计系统，不使用 RuoYi 自带 Vue 前端。

当前 `qhxh-front-end/` 仅包含 `design.md`，无构建工具、无代码骨架。本计划旨在设计一套可落地的技术架构，使开发团队能按统一规范快速启动三端开发。

## 已确认的关键决策

经与用户确认：

1. **部署拓扑**：三端使用**独立子域名**部署（如 `www.` / `teacher.` / `admin.`），每端为独立 Vite SPA，通过共享父域 Cookie 实现单点登录感知。
2. **管理员端起点**：从 **shadcn-admin 模板**起步，仅复用布局骨架（侧边栏、顶部栏、面包屑、路由菜单），所有基础组件替换为 Geist 皮肤的 `@qhxh/ui`。
3. **移动端策略**：用户端按 **PWA** 目标建设，使用 Service Worker 缓存核心资源、音频片段、PDF 和学习资料，提升弱网/离线练习体验。

## 推荐架构总览

- **构建工具**：Vite 5.x + React 18 + TypeScript 5.x，三端均为 SPA。
- **包管理**：pnpm 9.x workspace + Turbo 2.x 任务编排。
- **Monorepo**：`packages/*` 存放共享能力，`apps/*` 存放三个门户。
- **UI 体系**：shadcn/ui + Tailwind CSS，严格映射 `design.md` 的 Geist Token。
- **状态管理**：Zustand（客户端状态）+ TanStack Query v5（服务端状态）。
- **路由**：React Router v6，代码配置式路由，按模块懒加载。
- **认证**：对接 RuoYi Sa-Token 端点（`/captchaImage`、`/login`、`/getInfo`、`/getRouters`），accessToken 内存主导，refreshToken 后端 httpOnly Cookie。
- **AI**：统一 `POST /api/v1/ai/chat`，SSE 流式，60s 超时，Zod 校验，降级到 `manual_review`。

## 目录结构

```text
qhxh-front-end/
├── package.json                 # root workspace manifest
├── pnpm-workspace.yaml
├── turbo.json
├── tsconfig.base.json
├── eslint.config.mjs
├── .prettierrc
├── .husky/
├── packages/
│   ├── config/                  # @qhxh/config — env、常量、功能开关
│   ├── types/                   # @qhxh/types — DTO、domain types
│   ├── utils/                   # @qhxh/utils — 纯工具函数
│   ├── ui/                      # @qhxh/ui — Geist shadcn/ui 组件库
│   ├── api/                     # @qhxh/api — Axios + interceptors
│   ├── auth/                    # @qhxh/auth — Sa-Token 登录、JWT、RBAC、路由守卫
│   └── ai/                      # @qhxh/ai — SSE、校验、降级
└── apps/
    ├── user-portal/             # 用户端 (www.qihuixihe.com)
    ├── teacher-portal/          # 教师端 (teacher.qihuixihe.com)
    └── admin-portal/            # 管理员端 (admin.qihuixihe.com)
```

## 共享包设计

### `@qhxh/config`

- 封装 Vite 环境变量类型安全读取、API base URL、AI 超时、分页默认值、功能开关（`enableAI`、`enablePaidGate`）。
- 关键输出：`API_BASE_URL`、`AI_TIMEOUT_MS`、`ACCESS_TOKEN_TTL_MS`、`APP_NAME`、`CDN_BASE_URL`。

### `@qhxh/types`

- 共享 TypeScript 类型：
  - `ApiResponse<T>`、`Pagination`、统一错误码。
  - Domain types：`UserDto`、`QuestionDto`、`CourseDto`、`ScheduleDto` 等。
- 用户角色：`guest | user | paid_user | teacher | admin`。

### `@qhxh/utils`

- `cn`（`clsx` + `tailwind-merge`）、请求 ID 生成、日期/数字格式化、手机号/密码校验、权限通配符匹配。

### `@qhxh/api`

- 单一 Axios 实例 `apiClient`。
- 请求拦截：注入 `Authorization: Bearer <token>` 与 `X-Request-ID`。
- 响应拦截：解包 `ApiResponse<T>`，按 4 位错误码抛出业务错误。
- 401 处理：刷新锁避免并发刷新，刷新成功重放原请求，失败跳转 `/login?return_url=...`。

### `@qhxh/auth`

- **Services**：`authService.getCaptcha()`、`login()`、`getInfo()`、`getRouters()`、`refreshToken()`、`logout()`。
- **Zustand stores**：`authStore`（token、登录态）、`permissionStore`（permissions 数组、菜单树）。
- **Hooks**：`useAuth()`、`usePermission()`（支持 `module:function:*` 通配符）、`useRouteGuard()`。
- **Components**：`ProtectedRoute`、`RoleRoute`、`PermissionRoute`。
- **JWT 工具**：decode、过期预判（token 剩余时间 < 5min 时 proactive refresh）。
- `/getRouters` 返回 Vue 格式菜单，需在包内转换为 React 路由树。

### `@qhxh/ai`

- `aiService.chatStream(payload, signal)`：统一 `POST /api/v1/ai/chat`，返回 async generator。
- `useAIChatStream()` React Hook：维护 messages / `isThinking` / status（`idle | streaming | timeout | error | manual_review`）。
- Zod schemas：聊天、批改、评分、知识点解析。
- 60s `AbortController` 超时；JSON 校验失败进入 `manual_review`；记录 `request_id` 便于后端迭代。

### `@qhxh/ui`

- shadcn/ui 初始化到 `packages/ui/src/components/ui/`，立即覆盖 CSS variables 为 Geist Token。
- 组件目录：
  - Primitives：Button、Input、Select、Dialog、Toast、Dropdown、Tabs、Table、Form。
  - Brand：Thinking（page/button/inline 三种变体）、ChatWindow、DataChart、Empty、Skeleton。
  - Domain：AudioPlayer、PDFViewer、ImageUploader、QuestionCard、ReportCard、ScoreBoardCard。
- Storybook 8 配置在 `@qhxh/ui` 中，用于视觉回归与组件文档。
- 颜色必须通过 CSS 变量引用，禁止硬编码。

## Portal App 结构（以 user-portal 为例）

```text
apps/user-portal/
├── index.html
├── vite.config.ts
├── tsconfig.json
├── package.json
├── .env / .env.development / .env.production
├── public/
│   └── manifest.json            # PWA manifest
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── routes/
│   │   ├── index.tsx            # BrowserRouter + 路由表
│   │   ├── modules/             # 按业务模块拆分的子路由
│   │   │   ├── home.tsx
│   │   │   ├── ielts.tsx
│   │   │   ├── alevel.tsx
│   │   │   ├── courses.tsx
│   │   │   ├── materials.tsx
│   │   │   ├── scoreBoard.tsx
│   │   │   └── profile.tsx
│   │   └── auth.tsx
│   ├── layouts/
│   │   ├── MainLayout.tsx
│   │   ├── AuthLayout.tsx
│   │   └── PracticeLayout.tsx
│   ├── pages/                   # 页面组件
│   ├── features/                # 业务 feature slices
│   ├── hooks/
│   ├── stores/
│   ├── lib/
│   └── sw.ts                    # PWA service worker（Workbox 注入）
```

### 路由策略

- React Router v6 代码配置式路由。
- 按模块 `React.lazy` + `<Suspense fallback={<Thinking />}>`。
- `Vite manualChunks` 将 `@qhxh/ui`、vendor、PDF/音频/图表等重依赖拆包。

### PWA 策略（用户端）

- 使用 `vite-plugin-pwa` + Workbox。
- 缓存策略：
  - 静态资源：CacheFirst，长期缓存。
  - 音频/PDF 片段：StaleWhileRevalidate，按 URL 缓存。
  - API 请求：NetworkFirst，仅缓存可离线使用的学习资料元数据。
- 提供离线 fallback 页面；音频播放器检测离线状态并提示。

## 认证与 RBAC 流程

1. `/login` 页面调用 `/captchaImage` 获取验证码。
2. 提交 `authService.login({ username, password, captcha })`。
3. 后端返回 accessToken，refreshToken 写入 httpOnly Secure SameSite=Strict Cookie。
4. 前端将 accessToken 存入 `authStore`（内存 + sessionStorage 可选，用于刷新恢复）。
5. 并发调用 `/getInfo`（用户、角色、permissions）和 `/getRouters`（菜单树）。
6. 跳转 `return_url` 或首页。
7. Axios 拦截 401，触发刷新锁；刷新失败清除状态并跳转登录。
8. 路由守卫 + 权限组件按 `module:function:action` 控制访问；第一阶段后端默认放行，前端代码按权限字符串编写。

## 设计系统实现

- CSS Variables 承载颜色、圆角、阴影、聚焦环：
  - `--geist-gray-1000: #171717`
  - `--geist-blue-700: #006bff`
  - `--geist-focus-ring: 0 0 0 2px #ffffff, 0 0 0 4px #006bff`
- Tailwind 扩展 `colors` / `fontFamily` / `fontSize` / `boxShadow` 映射 design.md。
- shadcn/ui init：`npx shadcn-ui@latest init --base-color neutral`。
- 所有交互组件使用 `focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent` 或自定义 focus-ring shadow。
- Dark Mode 暂不实现，但所有颜色必须经 CSS 变量引用，预留 `data-theme="dark"` 切换能力。

## 状态管理

| Store             | 用途                              | 持久化                                    |
| ----------------- | --------------------------------- | ----------------------------------------- |
| `authStore`       | accessToken、登录态               | 内存（remember me 标记可存 localStorage） |
| `userStore`       | 当前用户详情、角色                | 无                                        |
| `permissionStore` | permissions 数组、菜单树          | 无                                        |
| `uiStore`         | 主题、侧边栏、全局 loading、toast | 主题偏好 localStorage                     |
| `chatStore`       | 浮窗 AI 会话历史、未读数          | localStorage / IndexedDB                  |

服务端状态统一使用 TanStack Query v5，默认 `staleTime: 5min`，`refetchOnWindowFocus: false`。

## 开发工作流

- **TypeScript**：root `tsconfig.base.json` + 各包 extends，使用 project references。
- **ESLint**：Flat Config，含 `@typescript-eslint`、`react`、`react-hooks`、`jsx-a11y`、`prettier`。
- **Prettier**：`singleQuote: true`、`semi: true`、`trailingComma: all`、`printWidth: 100`。
- **Husky + lint-staged**：提交前自动 lint/format。
- **测试**：
  - 单元/Hook/Store：Vitest + React Testing Library。
  - 组件：Storybook interaction tests。
  - API/集成：MSW 2.x。
  - E2E（可选）：Playwright，覆盖登录 -> 练习 -> 提交 -> 报告。

## 部署与构建

- 三端均为静态 SPA，`vite build` 输出到 `apps/*/dist/`。
- 每个 portal 独立 Dockerfile（node builder + nginx alpine）。
- nginx 配置 SPA fallback + `/api/` 反向代理到后端。
- 环境变量前缀 `VITE_`：
  - `VITE_API_BASE_URL`
  - `VITE_AI_BASE_URL`
  - `VITE_CDN_BASE_URL`
  - `VITE_APP_NAME`
- 独立子域名部署，Cookie 共享父域 `.qihuixihe.com`。

## 核心依赖版本建议

| 依赖                        | 版本     |
| --------------------------- | -------- |
| react / react-dom           | ^18.3.1  |
| typescript                  | ^5.4.5   |
| vite                        | ^5.2.0   |
| tailwindcss                 | ^3.4.3   |
| shadcn-ui CLI               | latest   |
| react-router-dom            | ^6.23.0  |
| @tanstack/react-query       | ^5.32.0  |
| zustand                     | ^4.5.2   |
| axios                       | ^1.7.0   |
| zod                         | ^3.23.0  |
| lucide-react                | ^0.378.0 |
| framer-motion               | ^11.0.0  |
| recharts                    | ^2.12.0  |
| howler                      | ^2.2.4   |
| react-pdf                   | ^8.0.0   |
| @tiptap/react / starter-kit | ^2.3.0   |
| vitest                      | ^1.5.0   |
| msw                         | ^2.2.0   |
| storybook                   | ^8.0.0   |
| vite-plugin-pwa             | ^0.20.0  |

## 分阶段实施路线图

### 阶段 0：基础脚手架（第 1-3 天）

- 初始化 pnpm workspace、Turbo、ESLint、Prettier、Husky。
- 创建 `@qhxh/config`、`@qhxh/types`、`@qhxh/utils`。
- 配置 Tailwind + Geist CSS variables，初始化 `@qhxh/ui` 的 shadcn/ui。
- 实现 `Thinking` 组件与基础 Button/Input/Card 皮肤。

### 阶段 1：认证与共享层（第 4-7 天）

- 实现 `@qhxh/api` Axios 实例与拦截器。
- 实现 `@qhxh/auth`：captcha/login/getInfo/getRouters/refresh、Zustand store、权限 hooks、路由守卫。
- 三个 portal 接入 auth，跑通 RuoYi 登录页。
- 管理员端引入 shadcn-admin 模板骨架并重新皮肤。

### 阶段 2：核心内容管理（第 8-14 天）

- 管理员端：轮播图、名师、课程、教辅资料、提分榜 CRUD。
- 用户端首页：轮播图、数据看板、名师展示、提分榜预览。
- 公共组件：DataChart、Empty/Skeleton、ImageUploader。

### 阶段 3：练习与学习功能（第 15-28 天）

- 雅思真题列表与练习页（听/说/读/写）。
- AudioPlayer、QuestionCard、PDFViewer。
- 背单词与艾宾浩斯复习。
- A-Level 练习与拍照上传。
- `@qhxh/ai` SSE 接入与 AI 批改/评分。

### 阶段 4：教师端与数据看板（第 29-35 天）

- 教师端 PPT 展示、批改、评语、课表、作业发布、学生进度。
- 三端课表同步组件。
- 管理员端数据看板与统计图表。

### 阶段 5：PWA、性能、权限、测试（第 36-42 天）

- 用户端 PWA：manifest、service worker、离线 fallback。
- 权限字符串正式生效；代码分割、懒加载、图片/音频优化。
- Storybook、Vitest、MSW 覆盖；安全审计（XSS/CSRF/CSP）。

### 前 4 个里程碑

| 里程碑                  | 交付内容                                                                     | 验收标准                             |
| ----------------------- | ---------------------------------------------------------------------------- | ------------------------------------ |
| **M1：登录跑通**        | 三端均可访问 `/login`，完成 captcha + login + getInfo + getRouters，进入首页 | 端到端登录成功，JWT 刷新正常         |
| **M2：首页 + 管理内容** | 用户端首页完整，管理员端可增删改轮播图/名师/课程                             | 首页数据展示、轮播图可配置           |
| **M3：雅思练习闭环**    | 用户端可完成一套雅思听力/阅读练习并查看报告                                  | 答题 -> 提交 -> 报告页可访问         |
| **M4：AI 批改可用**     | A-Level 拍照上传 + DeepSeek AI 批改返回分数与解析                            | 上传图片 -> AI 返回 JSON -> 报告展示 |

## 关键风险与缓解

| 风险                             | 缓解策略                                                            |
| -------------------------------- | ------------------------------------------------------------------- |
| RuoYi API 字段/格式与 PRD 不一致 | `@qhxh/auth`、`@qhxh/api` 做适配层；M1 专门联调 4 个核心接口        |
| shadcn-admin 模板样式锁定        | 只复用布局骨架；所有组件替换为 `@qhxh/ui`；Storybook 视觉回归       |
| 三端设计系统漂移                 | 颜色全部走 CSS 变量；禁止硬编码；`@qhxh/ui` 为唯一组件来源          |
| AI 返回 JSON 不稳定              | Zod 严格校验；失败进入 `manual_review`；记录 request_id             |
| 音频/PDF 大依赖包体积            | 路由级懒加载；Vite manualChunks；音频/PDF 走 CDN；PWA 按需缓存      |
| PWA 缓存策略复杂                 | 用 vite-plugin-pwa + Workbox 预设，分资源类型配置；上线前做离线回归 |

## Verification

- **本地启动**：`pnpm dev:user`、`pnpm dev:teacher`、`pnpm dev:admin` 三端同时运行。
- **登录联调**：访问任意端 `/login`，完成 RuoYi captcha + login，确认 token 刷新与 401 重放。
- **权限校验**：使用 `usePermission('admin:carousel:list')` 在管理员端隐藏/显示按钮，切换后端权限后观察变化。
- **AI 降级**：模拟 60s 延迟或非法 JSON，确认进入 `manual_review` 状态。
- **PWA 验证**：用户端 build 后通过 Lighthouse PWA audit；断网后核心页面可访问。
- **构建验证**：`pnpm build` 成功生成三个 `dist/`；Docker build 并通过 nginx 访问。

## 下一步行动

1. 评审并批准本架构计划。
2. 初始化 `qhxh-front-end` 的 pnpm workspace 与基础配置。
3. 开始阶段 0：脚手架 + `@qhxh/ui` Geist 皮肤 + `Thinking` 组件。
