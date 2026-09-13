# 进度 · WS-A 全站壳合同

| 字段 | 值 |
|------|-----|
| 状态 | 已实现待验收 |
| 分支 | `paper/ws-a-shell` |
| 基线 sha | `ca096a7` |
| 开工 | 2026-09-13 |
| 收工 | 2026-09-13 |

## 改动文件

- `apps/user-portal/src/layouts/product-shell.css`
- `apps/user-portal/src/layouts/navConfig.ts`
- `docs/design/用户端纸面改造/进度/WS-A.md`

未改：`MainLayout.tsx`（已是 `.product-shell`）、`Header.tsx`（汉堡已含完整导航与未登录墨色登录）、`MobileNav.tsx`（跟 `MOBILE_TAB_LINKS`）、`UserNavActions` paper 分支（已是 `.shell-cta`）。

## 验收命令结果

```
$ rg -n "MOBILE_TAB_LINKS" apps/user-portal/src/layouts/navConfig.ts
65:export const MOBILE_TAB_LINKS

$ rg -n "to: '/alevel'" apps/user-portal/src/layouts/navConfig.ts
48:  { label: 'A-Level', to: '/alevel', ...
68:  { label: 'A-Level', to: '/alevel', isActive: isAlevelPath },

$ rg -n "--shell-surface|--shell-empty|--shell-page|--shell-focus" apps/user-portal/src/layouts/product-shell.css
（均有命中）
```

对照清单：

- [x] 底栏前 4 项：雅思 / A-Level / 工具 / 课程（无首页）
- [x] 桌面 `NAV_LINKS` 仍含首页
- [x] Token：`--shell-surface` `--shell-paper` `--shell-link` `--shell-overlay` `--shell-danger` `--shell-focus` `--shell-max` `--shell-radius` `--shell-radius-pill`
- [x] 工具类：`.shell-page` `.shell-empty` `a.shell-link` `:focus-visible`
- [x] `--shell-tab-h` 含 `safe-area-inset-bottom`
- [x] 未引入 Geist 蓝

## 缺变量 / 偏差

无缺变量。偏差：无。
