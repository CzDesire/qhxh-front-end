# 进度 · WS-E 封面入口

| 字段     | 值                                         |
| -------- | ------------------------------------------ |
| 状态     | 已实现待验收                               |
| 分支     | `paper/ws-e-covers`                        |
| 基线 sha | `00d3b687abe158a4d61a7fd4b05b219168055342` |
| 开工     | 2026-09-13                                 |
| 收工     | 2026-09-13                                 |

## 改动文件

- `apps/user-portal/src/pages/ielts/ToolsPage.tsx`
- `apps/user-portal/src/features/ielts/tools.css`
- `apps/user-portal/src/pages/ielts/VocabularyHomePage.tsx`
- `apps/user-portal/src/pages/ielts/VocabularyStatsPage.tsx`
- `apps/user-portal/src/pages/vocabulary/WordBookListPage.tsx`
- `apps/user-portal/src/pages/courses/CoursesPage.tsx`
- `apps/user-portal/src/pages/courses/RecordedCoursePage.tsx`
- `apps/user-portal/src/features/courses/courses.css`
- `apps/user-portal/src/features/courses/components/CoursesHero.tsx`
- `apps/user-portal/src/features/courses/components/CatalogFilters.tsx`
- `apps/user-portal/src/features/courses/components/CollectionCard.tsx`
- `apps/user-portal/src/features/courses/components/CourseCard.tsx`
- `apps/user-portal/src/features/courses/components/PopularCourses.tsx`
- `apps/user-portal/src/features/courses/components/CoursesCTA.tsx`
- `apps/user-portal/src/features/courses/components/EpisodeSidebar.tsx`
- `docs/design/用户端纸面改造/进度/WS-E.md`

## 验收命令结果

```
$ rg -n "radial-gradient|Linear|coverGlow|geist-blue|#006bff" \
  apps/user-portal/src/pages/ielts/ToolsPage.tsx \
  apps/user-portal/src/features/ielts/tools.css \
  apps/user-portal/src/pages/courses \
  apps/user-portal/src/features/courses
（无命中）

$ rg -n 'variant="primary"|navigate\('\''/profile'\''\)|to="/profile"' \
  apps/user-portal/src/pages/ielts/ToolsPage.tsx \
  apps/user-portal/src/pages/ielts/VocabularyHomePage.tsx \
  apps/user-portal/src/pages/ielts/VocabularyStatsPage.tsx \
  apps/user-portal/src/pages/vocabulary/WordBookListPage.tsx \
  apps/user-portal/src/pages/courses \
  apps/user-portal/src/features/courses
（无命中）

$ pnpm --filter user-portal typecheck
user-portal@0.0.1 typecheck: tsc --noEmit
（通过）
```

对照清单：

- [x] `/tools` 1440/390 是纸面目录，无紫光斑（Playwright 截图确认；上锁工具弹出 UnlockDialog）
- [x] 点上锁工具仍弹出开通墙（B 的对话框，只调用）
- [x] `/courses` 主按钮不是蓝（年份胶囊筛选 + 墨色 CTA）
- [x] 未改工具 path 字符串（仍是 `/ielts/jijing` `/ielts/vocabulary` `/ielts/ai-practice` `/ielts/ai-review` `/ielts/wrong-questions` `/ielts/report`）

浏览器核验（本机 Vite `http://127.0.0.1:5182`，公网 `http://47.110.140.47:5182`）：

- `/tools`：衬线 H1、发丝分组、印刷色书脊、锁 icon、点击「AI 智能练习」弹出 UnlockDialog
- `/ielts/vocabulary`、`/vocabulary`：纸面书墙；「开始学习」弹出 UnlockDialog
- `/courses`：去掉黑英雄区与金光斑；科目胶囊筛选 `?exam=ielts` 可用
- `/courses/recorded/1`：墨色「登录后观看」，无 `variant="primary"`
- `/ielts/vocabulary/stats`：路由在登录墙后，未登录落到登录页（B）；源码已换 T5 纸面

## 缺变量 / 偏差

缺变量（业务 CSS 用 `var(--shell-*, 回退值)`，未改 `product-shell.css`）：

- `--shell-surface` `--shell-paper` `--shell-link` `--shell-overlay` `--shell-danger` `--shell-focus` `--shell-max` `--shell-radius` `--shell-radius-pill`
- `.shell-page` `.shell-empty`（空状态按宪法结构写在 `tools.css` / `courses.css`）

偏差：

- 录播试看「了解会员」改为 `/membership`。B 的该路由未合入前会 404，未回退到 `/profile`。
- UnlockDialog 仍显示英文 kicker「Membership」和「学籍」文案——组件属 B，只调用。
- 课程合集封面图是运营上传的紫色图，不是 CSS `radial-gradient`。
- 旧书墙 `/vocabulary` 并入词汇首页气质，并加上锁 + UnlockDialog；学习/复习路径未改。
