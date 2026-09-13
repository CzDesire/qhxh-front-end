# WS-A · 全站壳合同 + 手机 IA

> 波次 **0**。一个 Agent。未合并前其它 WS 不要改 `layouts/`。

必读：[00-宪法.md](./00-宪法.md) · [01-进度与路由表.md](./01-进度与路由表.md) · 过稿 `r1-shell-ielts.html`

---

## 目标

`MainLayout` 下任意产品页打开时：

1. 纸色顶栏、红 Daisy、墨色登录胶囊，不再出现黑底 / 狮子。
2. 手机底栏 5 项为：**雅思 / A-Level / 工具 / 课程 / 我的**。没有「首页」。点品牌回 `/`。
3. `product-shell.css` 补齐宪法 §3 全部 Token 与工具类（含 `.shell-empty` `.shell-page` `.shell-cta-ghost` 焦点环）。
4. 底栏当前项：红点 **加上** 字色变为 ink（不能只靠 5px 点）。
5. `860px` 以下顶栏只留品牌 + 汉堡/头像；登录胶囊可藏（过稿如此），汉堡里必须有登录和 A-Level。

成功 = 打开 `/tools`、`/alevel`、`/courses`、`/profile/info` 也是这套壳（即使页内容还是旧的）。

---

## 非目标

- 不改编页内容（工具封面、A-Level 卡片、登录表单）
- 不改 `AuthLayout`（B 的）
- 不改 `orionix-landing/`、`HeroNav`、狮子
- 不改路由表
- 不改 `@qhxh/ui` 包源码（本专项不在 packages/ui 做 paper theme，用 CSS 工具类覆盖）

---

## 文件所有权（独占）

| 路径                                             | 做什么                                              |
| ------------------------------------------------ | --------------------------------------------------- |
| `apps/user-portal/src/layouts/product-shell.css` | 补 Token 与工具类；底栏激活态                       |
| `apps/user-portal/src/layouts/MainLayout.tsx`    | 保持 `.product-shell`；不要引入 Geist 背景          |
| `apps/user-portal/src/layouts/Header.tsx`        | 纸色顶栏；汉堡含完整导航                            |
| `apps/user-portal/src/layouts/MobileNav.tsx`     | 新 5 项                                             |
| `apps/user-portal/src/layouts/navConfig.ts`      | `MOBILE_TAB_LINKS` 按宪法 §6；桌面 `NAV_LINKS` 保持 |

只读：`features/profile/components/UserNavActions.tsx`（已有 `variant="paper"`）。若登录按钮不是 `.shell-cta`，可在 **本 WS** 改这一处的 paper 分支，不要改 dark/light 营销分支。

---

## 步骤

1. 把 01 里 WS-A 改为 `进行中`。
2. 对照宪法 §3，在 `.product-shell` 上补缺失变量：`--shell-surface` `--shell-paper` `--shell-link` `--shell-overlay` `--shell-danger` `--shell-focus` `--shell-max` `--shell-radius` `--shell-radius-pill`。已有的不要改色值（过稿已定）。
3. 补工具类：
   - `.shell-page`：`width: min(100% - 48px, var(--shell-max)); margin-inline: auto; padding: 40px 0 120px;` 手机 `100% - 32px` / `24px 0 96px`
   - `.shell-empty`：居中偏上，衬线标题 28–32，说明 muted，下方可选 `.shell-cta`
   - `a.shell-link`：墨色，hover opacity 1
   - `:focus-visible` 用 `--shell-focus`
   - `.shell-tabbar a.is-on`：字色 ink + 红点（已有红点则保留）
4. `navConfig.ts`：
   - `MOBILE_TAB_LINKS` = 雅思 `/ielts/practice`（沿用 `isExamLibraryPath`）、A-Level `/alevel`（`isAlevelPath`）、工具 `/tools`（`isPrepToolsPath`）、课程 `/courses`
   - 第五项仍由 `MobileNav` 补「我的/登录」
   - **不要**把课堂/冲刺塞进底栏
   - 桌面 `NAV_LINKS` 不要删「首页」
5. `MobileNav.tsx` 按新 `MOBILE_TAB_LINKS` 渲染。A-Level 的 `isActive` 必须覆盖 `/alevel/*`。
6. Header 汉堡：登录后含课堂/冲刺；未登录含「登录」墨色按钮。Esc / 路由变化关抽屉（已有则保持）。
7. 给 tabbar 高度算上 `env(safe-area-inset-bottom)`；`MainLayout` 的 `--shell-tab-h` 在 ≤860px 含这块，避免最后一行被挡。
8. 不在本 WS 扫业务页蓝按钮（那是各内容 WS）。

---

## 验收

```bash
rg -n "MOBILE_TAB_LINKS" apps/user-portal/src/layouts/navConfig.ts
rg -n "to: '/alevel'" apps/user-portal/src/layouts/navConfig.ts
rg -n "--shell-surface|--shell-empty|--shell-page|--shell-focus" apps/user-portal/src/layouts/product-shell.css
```

对照清单：

- [ ] 390 宽：底栏可见 雅思 / A-Level / 工具 / 课程 / 我的（或登录），没有「首页」
- [ ] 1440 宽：顶栏仍有「首页」链接；无底栏
- [ ] `/alevel`、`/tools` 顶栏已是纸色 Daisy，不是黑底狮子
- [ ] 汉堡能到 A-Level 与首页
- [ ] 未引入新的 Geist 蓝

桌面 1440 / 手机 390 对照过稿的 **壳**（不必对照列表内容）。

---

## 收工

01：WS-A → `已实现待验收`。变更记录写文件列表与上述命令输出。不要开始 WS-B。
