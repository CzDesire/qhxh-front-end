# 进度 · WS-B 转化闭环

| 字段     | 值                                         |
| -------- | ------------------------------------------ |
| 状态     | 已实现待验收                               |
| 分支     | `paper/ws-b-auth`                          |
| 基线 sha | `00d3b687abe158a4d61a7fd4b05b219168055342` |
| 开工     | 2026-09-13                                 |
| 收工     | 2026-09-13                                 |

## 改动文件

- `apps/user-portal/src/layouts/AuthLayout.tsx`
- `apps/user-portal/src/pages/LoginPage.tsx`
- `apps/user-portal/src/pages/RegisterPage.tsx`
- `apps/user-portal/src/pages/membership/MembershipPage.tsx`（新建）
- `apps/user-portal/src/features/ielts/components/UnlockDialog.tsx`
- `apps/user-portal/src/routes/index.tsx`（只增加 `/register`、`/membership` 两段）

## 验收命令结果

```
$ rg -n "demo / demo|admin / admin123" apps/user-portal/src
(无输出)

$ rg -n "path: '/register'|path: '/membership'" apps/user-portal/src/routes/index.tsx
109:              path: '/register',
291:                  path: '/membership',

$ rg -n "navigate\\('/profile'\\)|to=\"/profile\"" apps/user-portal/src/features/ielts/components/UnlockDialog.tsx
(无输出)
```

对照清单：

- [x] 登录页看不到任何演示密码
- [x] 浏览器打开 `/register` 不是白屏/404
- [x] 开通弹窗主按钮进入 `/membership`
- [x] `/membership` 有产品顶栏（MainLayout）
- [x] 未改其它路由的 element/path

浏览器（1440 / 390）另验：纸色底、墨色主按钮、`/membership` 顶栏、弹窗「立即开通」→ `/membership`。

## 缺变量 / 偏差

缺变量（未改 `product-shell.css`，业务页带 fallback）：

- `--shell-surface`
- `--shell-radius`
- `--shell-danger`
- `--shell-link`
- `.shell-page`（会员页用 `maxWidth: 1120` + padding 内联代替）

偏差：无。`routes/index.tsx` 只加了 `/register`（AuthLayout）与 `/membership`（MainLayout）两段。
