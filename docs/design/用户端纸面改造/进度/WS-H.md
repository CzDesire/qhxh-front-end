# 进度 · WS-H 其余产品页收口

| 字段     | 值                                         |
| -------- | ------------------------------------------ |
| 状态     | 已实现待验收                               |
| 分支     | `paper/ws-h-rest`                          |
| 基线 sha | `e84ffa180229f15121fa6cc38204c8654aab2e3f` |
| 开工     | 2026-09-13                                 |
| 收工     | 2026-09-13                                 |

## 改动文件

- `apps/user-portal/src/features/classroom/classroom.css`
- `apps/user-portal/src/features/classroom/ClassroomLayout.tsx`
- `apps/user-portal/src/pages/classroom/SchedulePage.tsx`
- `apps/user-portal/src/pages/classroom/LessonPlanListPage.tsx`
- `apps/user-portal/src/pages/classroom/MaterialListPage.tsx`
- `apps/user-portal/src/pages/classroom/HomeworkListPage.tsx`
- `apps/user-portal/src/pages/classroom/HomeworkDetailPage.tsx`
- `apps/user-portal/src/pages/classroom/ResourceDetailPage.tsx`
- `apps/user-portal/src/features/ielts/jijing-library.css`
- `apps/user-portal/src/pages/ielts/JijingListPage.tsx`
- `apps/user-portal/src/pages/ielts/JijingDetailPage.tsx`
- `apps/user-portal/src/pages/materials/MaterialsPage.tsx`
- `apps/user-portal/src/pages/materials/MaterialPreviewPage.tsx`
- `apps/user-portal/src/features/sprint/sprint.css`
- `apps/user-portal/src/features/sprint/components/SprintHero.tsx`
- `apps/user-portal/src/features/sprint/components/SprintEmpty.tsx`
- `apps/user-portal/src/features/sprint/components/SprintTeacherPicker.tsx`
- `apps/user-portal/src/pages/sprint/SprintListPage.tsx`
- `apps/user-portal/src/pages/sprint/SprintCreatePage.tsx`
- `apps/user-portal/src/pages/sprint/SprintDetailPage.tsx`
- `apps/user-portal/src/pages/profile/ProfilePage.tsx`
- `apps/user-portal/src/pages/profile/InfoPage.tsx`
- `apps/user-portal/src/pages/profile/SecurityPage.tsx`
- `apps/user-portal/src/pages/profile/WrongQuestionsPage.tsx`
- `apps/user-portal/src/features/profile/components/ProfileSidebar.tsx`

未改：`layouts/`、`UnlockDialog`、`routes/index.tsx`、课堂业务 API。

## 验收命令结果

```
rg -n "geist-blue|#006bff|variant=\"primary\"|#0a0a0a" \
  apps/user-portal/src/features/classroom \
  apps/user-portal/src/pages/classroom \
  apps/user-portal/src/pages/materials \
  apps/user-portal/src/pages/profile \
  apps/user-portal/src/pages/sprint \
  apps/user-portal/src/features/sprint \
  apps/user-portal/src/features/ielts/jijing-library.css \
  apps/user-portal/src/pages/ielts/JijingListPage.tsx
```

无命中（exit 1 = 无匹配）。

对照清单：

- [x] `/classroom/schedule` 没有黑英雄（纸面 kicker + 衬线 H1 + 发丝 Tab）
- [x] `/profile/info` 纸色，保存按钮墨色 `rgb(20,20,20)`
- [x] `/ielts/jijing` 主操作不是蓝（打开为 ghost 墨色，下载为 `.shell-cta`）
- [x] `/materials` 下载为墨色胶囊，无蓝 badge
- [x] 未改课堂业务 API

`pnpm --filter user-portal typecheck` 通过。

浏览器（本 worktree Vite `:8090`，桌面 1440 / 手机 390）：课堂课表/教案/资料/作业、机经列表与文件夹、教辅列表、冲刺列表与创建、个人设置信息/安全/错题集。纸色底、衬线 H1、墨色主按钮、无 `#0a0a0a` 英雄区。

## 缺变量 / 偏差

- 机经：T1 偏列表（kicker + 衬线 H1 + 文件夹行），未上 01–04 目录格。允许（WS-H：机经 T5，未上目录格）。
- `IeltsPage.tsx` 无路由，未展开改。
- 无缺 `--shell-*` 变量。
