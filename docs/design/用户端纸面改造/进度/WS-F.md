# 进度 · WS-F A-Level

| 字段     | 值                                         |
| -------- | ------------------------------------------ |
| 状态     | 已实现待验收                               |
| 分支     | `paper/ws-f-alevel`                        |
| 基线 sha | `e84ffa180229f15121fa6cc38204c8654aab2e3f` |
| 开工     | 2026-09-13                                 |
| 收工     | 2026-09-13                                 |

## 改动文件

- `apps/user-portal/src/features/alevel/alevel.css`
- `apps/user-portal/src/features/alevel/components/AlevelPageShell.tsx`
- `apps/user-portal/src/features/alevel/components/SubjectCard.tsx`
- `apps/user-portal/src/features/alevel/components/FeatureEntryCard.tsx`
- `apps/user-portal/src/features/alevel/components/PracticeSetCard.tsx`
- `apps/user-portal/src/features/alevel/components/AIReportCard.tsx`
- `apps/user-portal/src/features/alevel/components/ImageUploader.tsx`
- `apps/user-portal/src/features/alevel/components/QuestionJudgeResult.tsx`
- `apps/user-portal/src/pages/alevel/AlevelPage.tsx`
- `apps/user-portal/src/pages/alevel/PracticeListPage.tsx`
- `apps/user-portal/src/pages/alevel/PracticePage.tsx`
- `apps/user-portal/src/pages/alevel/PaperTaskPage.tsx`
- `apps/user-portal/src/pages/alevel/PaperTaskReviewPage.tsx`
- `apps/user-portal/src/pages/alevel/PhotoUploadPage.tsx`
- `apps/user-portal/src/pages/alevel/PhotoResultPage.tsx`
- `apps/user-portal/src/pages/alevel/ReportsPage.tsx`
- `apps/user-portal/src/pages/alevel/ReportPage.tsx`
- `apps/user-portal/src/pages/alevel/KnowledgePointsPage.tsx`
- `apps/user-portal/src/pages/alevel/WrongQuestionsPage.tsx`
- `apps/user-portal/src/pages/alevel/WrongQuestionReviewPage.tsx`
- `docs/design/用户端纸面改造/进度/WS-F.md`

## 验收命令结果

```
$ rg -n "alevel-blue|#006bff|geist-blue|variant=\"primary\"" \
  apps/user-portal/src/features/alevel \
  apps/user-portal/src/pages/alevel
（无命中，exit 1）

$ pnpm --filter user-portal typecheck
user-portal@0.0.1 typecheck: tsc --noEmit
（通过）
```

对照清单（本机 Vite `http://127.0.0.1:5183`，Playwright 1440 / 390）：

- [x] `/alevel` 顶栏纸面；页内无蓝 kicker（中文「真题练习」+ 衬线 H1；主 CTA `rgb(20,20,20)`）
- [x] 手机从底栏 A-Level 能进（`/ielts/practice` 底栏 → `/alevel`；tabbar 仍是 A 的 5 项，本 WS 未改 nav）
- [x] 真题列表主按钮墨色（「开始」`rgb(20,20,20)` / `rgb(249,248,246)`）
- [x] 未改上传/拍照逻辑（`PaperTaskPage` / `PhotoUploadPage` 只换皮肤与按钮 class）

浏览器核验：

- `/alevel`：无「免费体验模式」胶囊；科目目录格 01；核心功能 01–05 纸面编号；底部「开通完整练习」墨色按钮
- `/alevel/practice`：T1 kicker / 衬线 H1 / 发丝 Tab / 年份胶囊 / 册面列表行；免费行内小标记；上锁行点「开通完整练习」弹出 UnlockDialog
- 未登录点上锁功能（拍照批改）→ `/login?return_url=%2Falevel%2Fphoto-upload`
- `/alevel/knowledge-points`：T5 纸面空状态「暂无知识点」
- 报告 / 拍照 / 错题 路由本身需登录，未登录落到登录页（既有门控，未改路由）

## 缺变量 / 偏差

缺变量：无（A 已合入 `--shell-*` 与 `.shell-page` / `.shell-empty` / `.shell-cta`）。业务 CSS 仍写 `var(--shell-*, 回退值)`。

偏差：

- 未改 `layouts/`、`routes/index.tsx`、`UnlockDialog.tsx`、雅思 `ielts.css` / `exam.css`。
- 试卷任务 / 在线练习页仍走登录墙；免费套题点「开始」会进 `/login?return_url=.../task`（原路由保护，未改协议）。
- 科目数据只有数学一门时，目录格只有一格（未写死假科目）。
- UnlockDialog 文案与主按钮目的地属 B，本 WS 只调用。
