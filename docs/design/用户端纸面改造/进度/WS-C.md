# 进度 · WS-C 题库列表打磨

| 字段     | 值                                         |
| -------- | ------------------------------------------ |
| 状态     | 已实现待验收                               |
| 分支     | `paper/ws-c-ielts-list`                    |
| 基线 sha | `00d3b687abe158a4d61a7fd4b05b219168055342` |
| 开工     | 2026-09-13                                 |
| 收工     | 2026-09-13                                 |

## 改动文件

- `apps/user-portal/src/pages/ielts/PracticeListPage.tsx`
- `apps/user-portal/src/features/ielts/components/SetCard.tsx`
- `apps/user-portal/src/features/ielts/ielts.css`
- `apps/user-portal/src/features/ielts/components/IeltsPageShell.tsx`
- `apps/user-portal/src/features/ielts/components/PracticeStatusBadge.tsx`
- `apps/user-portal/src/features/ielts/components/DifficultyStars.tsx`
- `docs/design/用户端纸面改造/进度/WS-C.md`

## 验收命令结果

```bash
rg -n "table|ViewMode|--color-gray|geist-blue|考满分" \
  apps/user-portal/src/pages/ielts/PracticeListPage.tsx \
  apps/user-portal/src/features/ielts/components/SetCard.tsx \
  apps/user-portal/src/features/ielts/ielts.css
```

无匹配（exit 1）。

对照清单（本机 Playwright，`http://127.0.0.1:5181/ielts/practice`）：

- [x] 1440 / 390 纸色壳、墨色 `.shell-cta` 仍在（底栏条目仍是 A 的旧 IA，C 未改 nav）
- [x] 无「表格」切换；桌面仅「列表 | 封面」；手机隐藏切换
- [x] 未登录点免费套题 → `/login?return_url=%2Fielts%2Fpractice%2F{setId}`
- [x] 未登录点会员套题 → 调用 `UnlockDialog`（不进登录、不对免费弹墙）
- [x] 无进度不显示四个破折号
- [x] 列表 CSS 无 Geist 蓝 / `--color-gray`

`pnpm --filter user-portal typecheck` 通过。

## 缺变量 / 偏差

缺变量（A 尚未写入 `product-shell.css`，本 WS 用宪法值做 fallback，未改该热文件）：

- `--shell-surface` / `--shell-paper` / `--shell-max` / `--shell-radius` / `--shell-focus`
- 工具类 `.shell-page` / `.shell-empty`（列表页已引用；空状态样式暂挂在 `.ielts-page .shell-empty`）

偏差：

- `/ielts/papers/:module` 仍渲染同一页；原实现就不读 `:module`，C 未改 `routes/index.tsx`。
- 公网脏套题名未过滤（记运营，不在前端写死）。
- `UnlockDialog` 文案 / 「立即开通」仍跳 `/profile`：B 的组件，C 只调用。
- 登录页仍展示 `demo / demo`：B 范围。
- 未改 `exam.css`、`UnlockDialog.tsx`、`product-shell.css`、`navConfig.ts`、`Header.tsx`、`MobileNav.tsx`。
