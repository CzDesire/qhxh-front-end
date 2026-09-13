# QHXH 前端开发约定（Claude 上下文）

> 本文件面向在前端仓库 `qhxh-front-end/` 中工作的 AI / 开发者，用于统一三端（用户端、教师端、管理员端）React 前端的组件、样式与交互约定。
>
> 参考文档：
>
> - **系统地图（业务域 + 三端落点 + 后端对照，现网为准）**：`qhxh-document/橙皮书-程序架构.md`；
> - 产品行为与权限以 `qhxh-document/PRD_v1.md` 为准（未落地处以橙皮书标记为准）；
> - 颜色、字体、间距、组件 Token 以本目录下的 `design.md`（Geist 设计系统）为准；
> - **用户端产品页（`MainLayout` / `AuthLayout`）皮肤与改造计划以 `docs/design/用户端纸面改造/` 为准**（先读其中 `00-宪法.md`）。过稿附录：`docs/design/产品壳-R1-英伦纸面系统.md`。不要再按 Geist 仪表盘 / Linear / 考满分做功能页；教师端与管理端仍用 Geist；
> - 整体技术架构、Monorepo 结构、共享包与阶段计划以本目录下的 `curried-spinning-pony.md` 为准。

---

## 1. 项目结构速览

按 `curried-spinning-pony.md` 的推荐架构，仓库采用 **pnpm workspace + Turbo**：

```text
qhxh-front-end/
├── apps/
│   ├── user-portal/          # 用户端 (www.qihuixihe.com)
│   ├── teacher-portal/       # 教师端 (teacher.qihuixihe.com)
│   └── admin-portal/         # 管理员端 (admin.qihuixihe.com)
└── packages/
    ├── config/               # @qhxh/config
    ├── types/                # @qhxh/types
    ├── utils/                # @qhxh/utils
    ├── ui/                   # @qhxh/ui — Geist 皮肤 shadcn/ui 组件库
    ├── api/                  # @qhxh/api — Axios 封装
    ├── auth/                 # @qhxh/auth — 认证、权限、路由守卫
    └── ai/                   # @qhxh/ai — AI SSE 与降级
```

**约定**：

- 所有基础组件必须从 `@qhxh/ui` 引入，禁止在 App 内直接引用 shadcn/ui 原始包或引入 Ant Design 等替代 UI 库。
- 业务组件可组合 `@qhxh/ui` 组件，但不得复制/改写底层样式绕过设计系统。

---

## 2. 设计系统 Token 使用约定

### 2.1 颜色

`design.md` 已完整定义 Geist Token。前端代码中所有颜色必须通过 **CSS 变量** 引用，禁止硬编码十六进制值。

```css
:root {
  --geist-gray-1000: #171717; /* 主按钮、主文本 */
  --geist-blue-700: #006bff; /* 链接、成功态、焦点环 */
  --geist-red-700: #fc0035; /* 错误 */
  --geist-amber-700: #ffae00; /* 警告 */
  --geist-green-700: #28a948; /* 成功文本/图标 */
  --geist-focus-ring: 0 0 0 2px #ffffff, 0 0 0 4px #006bff;
}
```

**强制规范**：

- **Primary UI 颜色是 `#171717`（gray-1000）**，不是蓝色。主按钮、主标题、图标默认色均使用 gray-1000。
- **用户端产品页**（`MainLayout` / `AuthLayout`）主色按 `docs/design/用户端纸面改造/00-宪法.md`：纸色底 `#f9f8f6`、墨色 `#141414`、强调红 `#ff0000` 只做圆点；页级 H1 用衬线。产品页文字链用墨色，不要 Geist 蓝。
- **教师端 / 管理端**：蓝色 `#006bff` 仅用于链接、成功状态、焦点环（focus ring）。
- 错误态用 red 系列，警告用 amber，成功反馈可用 green/blue，但不得用蓝色按钮表达主要操作。
- 边框、hover 背景优先使用 `gray-alpha-*`（半透明），文字/填充优先使用实色 `gray-*`。

### 2.2 字体

`design.md` 已定义 `heading-*`、`label-*`、`copy-*`、`button-*` 四类排版 Token。

- UI 标题、按钮、表单标签、正文应优先使用 Tailwind 映射后的类名（如 `text-heading-24`、`text-copy-14`、`text-button-14`），避免手写 `font-size` / `line-height`。
- 数字、代码、表格数据优先使用 Geist Mono（`-mono` Token）。

### 2.3 间距与圆角

- 间距基准 `4px`，常用值：`4 / 8 / 12 / 16 / 24 / 32 / 40 / 64 / 96px`。
- 组件圆角：日常控件 `6px`，菜单/弹窗 `12px`，全屏面板 `16px`，胶囊/头像 `9999px`。
- 同一视图内不要混用圆角家族（例如不要同时大量出现 6px 与 16px 控件）。

### 2.4 阴影与层级

按 `design.md` 的阴影规范：

```css
/* 卡片 */
box-shadow: 0 2px 2px rgba(0, 0, 0, 0.04);

/* 下拉/气泡 */
box-shadow:
  0 1px 1px rgba(0, 0, 0, 0.02),
  0 4px 8px -4px rgba(0, 0, 0, 0.04),
  0 16px 24px -8px rgba(0, 0, 0, 0.06);

/* 弹窗/对话框 */
box-shadow:
  0 1px 1px rgba(0, 0, 0, 0.02),
  0 8px 16px -4px rgba(0, 0, 0, 0.04),
  0 24px 32px -8px rgba(0, 0, 0, 0.06);
```

---

## 3. 基础组件规范

所有基础组件基于 **shadcn/ui + Radix UI** 二次封装到 `@qhxh/ui`，并按 Geist Token 重新皮肤。

### 3.1 Button

| 变体        | 场景                | 说明                                                                      |
| ----------- | ------------------- | ------------------------------------------------------------------------- |
| `primary`   | 页面唯一主操作      | 背景 `gray-1000`，文字 `#ffffff`，与 `design.md` 的 `button-primary` 对齐 |
| `secondary` | 次要操作            | 背景 `background-100`，边框 `gray-alpha-400`                              |
| `tertiary`  | 低强调操作/文字按钮 | 透明背景，文字 `gray-1000`                                                |
| `error`     | 删除/危险操作       | 背景 `red-800`，文字 `#ffffff`                                            |

- 尺寸：`small(32px)` / `default(40px)` / `large(48px)`，分别对应 `button-small` / `button-14` / `button-16` 字体。
- Loading 状态显示 spinner 并禁用点击；提交类操作不可取消。
- 文案遵循 `design.md` 的 Voice：使用「动词 + 名词」，例如 `去练习`、`保存修改`、`删除题目`；不用 `确认`、`OK`。

### 3.2 Input / Textarea / Select

- 默认高度 `40px`，大 `48px`，小 `32px`。
- 边框 `gray-alpha-400`，hover `gray-alpha-500`，focus 显示双层焦点环。
- 错误态：边框 `red-700`，下方文案 `red-900`，并带错误图标。
- Textarea 需设置 `min-h` / `max-h`，默认 `resize: vertical` 受控，必要时关闭 resize。
- Select 面板使用与 Popover 一致的阴影和选中高亮。

### 3.3 Dialog / Modal

- 宽度规格：`sm(400px)` / `md(560px)` / `lg(720px)`。
- 按钮排列：左侧取消、右侧确认（与 shadcn 默认一致，但按钮变体按 Geist 规范）。
- 遮罩使用 `bg-gray-alpha-800` 半透明黑，配合 `12px` 圆角与模态阴影。
- 关闭方式：点击遮罩、ESC、右上角关闭图标；提交中禁止通过遮罩关闭。

### 3.4 Table / Pagination

- 统一使用 shadcn Table，行高 `48px`，hover 背景 `gray-100`。
- 表头文字 `label-14`，颜色 `gray-900`。
- 空状态走统一 `Empty` 组件；分页使用 `@qhxh/ui` 的 Pagination，支持页码、上下页、每页条数选择。

### 3.5 Form

- 统一使用 `shadcn Form`（React Hook Form + Zod）。
- 标签默认左对齐，必填项带 `*`；错误提示位于字段下方。
- 提交按钮文案避免 `提交`，改为 `保存设置`、`发布作业`、`开始练习` 等动作性文案。

### 3.6 Toast / Alert / Badge / Tag

- Toast 使用 `Sonner`，位置默认右上，自动关闭 3s，最多显示 3 条。
- Toast 文案不写 `Successfully`，例如 `练习已保存`、`图片上传失败，请重试`。
- Alert 分 `info / success / warning / error`，success 可用蓝色或绿色，但避免蓝色 Alert 与主按钮混淆。
- Tag 基于 Badge 扩展，支持可删除、多种颜色变体。

---

## 4. 交互状态统一规范

| 状态         | 规则                                                                    |
| ------------ | ----------------------------------------------------------------------- |
| **Hover**    | 背景 `gray-100 → gray-200`，边框 `gray-alpha-400 → gray-alpha-500`      |
| **Active**   | 背景 `gray-200 → gray-300`，边框 `gray-alpha-500 → gray-alpha-600`      |
| **Disabled** | 背景 `gray-100`，文字 `gray-700`，`cursor: not-allowed`                 |
| **Focus**    | `:focus-visible` 显示双层焦点环：`0 0 0 2px #ffffff, 0 0 0 4px #006bff` |
| **Loading**  | 按钮级 spinner；局部 Skeleton；页面级 Thinking                          |
| **Error**    | 边框 `red-700` + 文案 `red-900` + 图标                                  |
| **Success**  | Toast（绿色对勾/蓝色对勾）+ 可选跳转                                    |

**关键原则**：

- 任何交互元素在 `:focus-visible` 都必须有可见焦点环；禁止无替代方案地移除 `outline`。
- 不要单独用颜色表达状态，必须配合图标或文本。

---

## 5. 品牌加载 — Thinking

按 `PRD_v1.md` 要求，所有 Loading 统一替换为 **Thinking · 深度思考中**。

| 属性      | 规范                                                                   |
| --------- | ---------------------------------------------------------------------- |
| 文案      | 主文案：`Thinking · 深度思考中`；可选副文案：`正在为您准备最佳内容...` |
| 动画      | 脑神经网络脉冲或三个圆点呼吸 + 文字渐变（Framer Motion）               |
| 出现场景  | 页面初始化、数据加载、AI 请求、文件上传、表单提交等所有异步操作        |
| 全屏/局部 | 页面级用全屏遮罩居中；模块/按钮用局部 spinner                          |
| 超时处理  | 10s 未响应显示 `仍在思考中，请稍候...`；30s 提示刷新或重试             |
| 可取消性  | 非提交类允许 ESC / 点击遮罩取消；提交类不允许                          |

---

## 6. 空状态 Empty

| 场景       | 内容                                          |
| ---------- | --------------------------------------------- |
| 无数据     | 插画 + `暂无内容` + 引导操作（如 `去练习`）   |
| 搜索无结果 | `未找到相关内容，换个关键词试试？` + 热门推荐 |
| 网络错误   | `网络开小差了` + 重试按钮                     |
| 权限不足   | `该功能需要付费解锁` + 引导开通按钮           |

---

## 7. 图标与动画

- 图标统一使用 **Lucide React**，风格与 Geist 一致。
- 动画统一使用 **Framer Motion**，遵循 `design.md` 的运动规范：
  - 状态变化 150ms；
  - 弹窗/提示 200ms；
  - 遮罩/模态 300ms；
  - 缓动 `cubic-bezier(0.175, 0.885, 0.32, 1.1)`；
  - 尊重 `prefers-reduced-motion`，非必要动画在减少动画模式下关闭。

---

## 8. 业务组件清单

以下组件需基于 `@qhxh/ui` 基础组件单独开发，三端按需引用：

| 组件             | 业务场景                   | 技术基础                         |
| ---------------- | -------------------------- | -------------------------------- |
| `Thinking`       | 全局品牌加载               | Framer Motion + 自定义 SVG       |
| `AudioPlayer`    | 雅思听力真题               | Howler.js + 自定义控制 UI        |
| `VideoPlayer`    | 录播课播放                 | HTML5 Video API + 自定义控制条   |
| `PDFViewer`      | 教辅资料 / PPT 展示        | React-PDF + 缩放/翻页/全屏       |
| `ChatWindow`     | 飘窗 Agent 咨询            | Dialog + ScrollArea + 自定义气泡 |
| `DataChart`      | 首页统计图、数据看板       | Recharts + Tremor，Geist 配色    |
| `ImageUploader`  | A-Level 拍照上传、头像更换 | Upload 组件 + 预览/裁剪/压缩     |
| `Calendar`       | 课表、直播课时间           | shadcn Calendar 扩展             |
| `QuestionCard`   | 真题练习题目展示           | Card + 富文本/音频/图片          |
| `WordCard`       | 背单词卡片                 | Card + 翻转动画                  |
| `ReportCard`     | 练习报告生成               | Card + Recharts + 截图/分享      |
| `ScoreBoardCard` | 提分榜案例卡片             | Card + 图片懒加载 + 校徽         |

---

## 9. 权限与路由拦截

- 权限字符串格式：`module:function:action`，支持末尾通配 `module:function:*`。
- 路由守卫、按钮显隐均通过 `@qhxh/auth` 的 `usePermission()` 判断。
- 第一阶段后端默认放行，但前端代码必须按权限字符串编写，保证第二阶段开关生效即可收敛。
- 未登录点击需登录功能：弹出登录框，不跳转页面。
- 无权限按钮：置灰或显示 `🔒 解锁功能`，点击弹出引导。

---

## 10. AI 调用约定

所有 AI 功能（A-Level 批改、难度判断、辅助录入）统一通过 `@qhxh/ai` 调用。

- 统一入口：`POST /api/v1/ai/chat`，SSE 流式。
- 返回格式强制 JSON，前端用 Zod 校验。
- 超时 60 秒，超时后降级为 `manual_review`（人工处理中）状态。
- 失败时记录 `request_id`，便于后端排查与迭代。
- 前端做请求防抖，避免重复提交。

---

## 11. 音频 / PDF / PWA 约定

### 11.1 音频

- 格式：MP3 主 + WebM 备用。
- 播放控制：播放/暂停、进度拖拽、倍速（0.5x / 0.75x / 1.0x / 1.25x / 1.5x）。
- 进入听力题目前预加载音频；同一套题记录上次播放位置（断点续播）。

### 11.2 PDF

- 使用 `React-PDF`，封装统一 `PDFViewer`。
- 支持缩放、翻页、页码输入、全屏。

### 11.3 PWA（用户端）

- 使用 `vite-plugin-pwa` + Workbox。
- 静态资源 CacheFirst；音频/PDF StaleWhileRevalidate；API NetworkFirst。
- 提供离线 fallback 页面，音频播放器检测离线并提示。

---

## 12. 编码风格与命名

- **框架**：React 18 + TypeScript 5.x，函数组件 + Hooks。
- **样式**：Tailwind CSS，所有颜色通过 CSS 变量/扩展 Token 使用，禁止硬编码。
- **导入顺序**：React → 第三方库 → `@qhxh/*` 共享包 → 相对路径组件/工具 → 样式。
- **文件命名**：
  - 组件：PascalCase，如 `QuestionCard.tsx`；
  - Hooks：camelCase 并以 `use` 开头，如 `usePermission.ts`；
  - 工具/常量：camelCase / kebab-case；
  - 类型定义：与领域对象同名，必要时加 `.types.ts`。
- **类型**：优先使用 `@qhxh/types` 共享类型；本地 Props 用 `interface` 并在文件顶部或同目录 `.types.ts` 定义。
- **注释**：复杂业务逻辑、权限判断、AI 降级路径必须写清楚；UI 样式尽量用 Token 自解释，避免过度注释。

---

## 13. 开发工作流（待补充）

当前 `qhxh-front-end/` 为骨架阶段，尚未初始化 `package.json` 与构建工具。待脚手架完成后补充：

- `pnpm dev:user` / `pnpm dev:teacher` / `pnpm dev:admin`
- `pnpm build`
- `pnpm lint` / `pnpm format`
- `pnpm test` / `pnpm storybook`

---

## 14. 重要提醒

1. **PRD 优先**：当实现与 `qhxh-document/PRD_v1.md` 冲突时，应提出疑问并按 PRD 调整，而不是静默覆盖。
2. **设计系统优先**：所有视觉决策回到 `design.md` 的 Geist Token；不引入 Ant Design 等替代 UI 库。
3. **共享包优先**：通用逻辑、组件、类型、请求、认证、AI 都应下沉到 `packages/*`，避免三端各自复制。
4. **可访问性**：保持 WCAG AA 对比度，焦点环可见，尊重 `prefers-reduced-motion`。
