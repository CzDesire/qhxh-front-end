# WS-C · 题库列表打磨

> 波次 **1**。样板页收口。R1 已过稿结构，本 WS 把它变成可给真人用的列表，而不是设计师家具。

必读：宪法 T1 · 过稿 HTML · 现页 `PracticeListPage.tsx`

---

## 目标

`/ielts/practice`：

1. 仍保持 T1 九段结构（kicker、衬线 H1、一句说明、状态句、Tab、四科格、年份+搜索、册面行、行内免费标记）。
2. **删除表格视图**；默认列表。封面视图若已有可留，但不要当默认，手机不必露出三切换。
3. 页级说明改成收益句，不要 IA 说明书。
4. 行内无进度则省略，不要四个「—」。
5. 列表/表格样式不再引用 `--color-gray-*` / `--geist-blue-*`。
6. 未登录点**免费**套题：去登录（带 `return_url`），不要弹开通墙。
7. 未登录或无权益点**付费**套题：`UnlockDialog`（B 的组件，只调用）。
8. 有 `in_progress` 时「继续上次」留在筛选上方（已有则保持并走纸面按钮）。

---

## 非目标

- 不改套题 API、分页协议、`useIeltsSets`
- 不删管理端数据（`asdf` 脏名记 01 运营栏）
- 不改 `UnlockDialog` 内部
- 不改作答页（D）
- 不要把 A-Level 列表在本 WS 做了（那是 F）

---

## 文件所有权（独占）

| 路径                                                | 做什么                                                                 |
| --------------------------------------------------- | ---------------------------------------------------------------------- |
| `pages/ielts/PracticeListPage.tsx`                  | 结构、文案、视图、guard                                                |
| `features/ielts/components/SetCard.tsx`             | 行/封面；去考满分注释与蓝链                                            |
| `features/ielts/ielts.css`                          | 只服务列表；删表格 Geist；注释去掉「考满分」「ieltsonlinetests」       |
| `features/ielts/components/IeltsPageShell.tsx`      | 可改为 `.shell-page` 宽度，避免双重 padding                            |
| `features/ielts/components/PracticeStatusBadge.tsx` | 用 `--shell-*`，不要绿底大 Banner                                      |
| `features/ielts/components/DifficultyStars.tsx`     | 可留；颜色改 ink/muted，不要黄彩虹大星若过于「题库站」。不要删难度数据 |

不要动：`exam.css`、`tools.css`、`UnlockDialog.tsx`、`routes/index.tsx`。

`SubjectEntryCard.tsx` 若列表已改用目录格、不再引用它，可留着但产品页不要再展示彩虹科目色。本 WS 若仍引用，把科目色改成 ink。

---

## 步骤

1. 01 → `进行中`。
2. 文案：H1 保持「雅思真题练习」；lede 用宪法推荐句。kicker 可用「真题库」或保留 `Exam library`（H1 必须中文）。
3. 去掉 `ViewMode` 的 `table` 及整段 `<table>`。`localStorage` 旧值 `table` 回落到 `list`。
4. 手机 CSS 隐藏封面/列表切换（过稿已隐藏 view-toggle）；桌面若留「列表 | 封面」最多两项。
5. 月份筛选：有明确产品需要才留；否则并进年份或删掉孤行，避免手机两行 Chip 堆砌。
6. `SetCard`：技能无数据不渲染 `听力 —`；主按钮必须 `.shell-cta`，不要 Geist `Button` 蓝。注释禁止再写「考满分式」。
7. `guardSet` / `handleStart`：
   - 免费 + 未登录 → `navigate(/login?return_url=/ielts/practice/{setId})`（或当前要去的作答路径）
   - 付费 + 无 `canPractice` → `setUnlockOpen(true)`
   - 不要对免费套题弹开通
8. 状态句：用接口 `total`，不要用当前页 `rows.filter(isFree)` 冒充全库免费数。当前页统计会骗人。
9. 空 / 失败：用 `.shell-empty`，不要默认 `EmptyState` 白页一行。
10. grep 本文件与 `ielts.css` 的 `--geist` / `#006bff` / `--color-gray` 并清掉。

---

## 验收

```bash
rg -n "table|ViewMode|--color-gray|geist-blue|考满分" \
  apps/user-portal/src/pages/ielts/PracticeListPage.tsx \
  apps/user-portal/src/features/ielts/components/SetCard.tsx \
  apps/user-portal/src/features/ielts/ielts.css
```

对照清单：

- [ ] 1440 / 390 壳仍对过稿（顶栏底栏纸色墨色）
- [ ] 无「表格」切换
- [ ] 未登录点免费套题进登录而非开通墙
- [ ] 无进度不显示四个破折号
- [ ] 列表 CSS 无 Geist 蓝 / gray token

---

## 收工

01：C 与 `/ielts/practice`、`/ielts/papers/:module` → `已实现待验收`。脏数据只写运营栏，不要假装代码已洗库。
