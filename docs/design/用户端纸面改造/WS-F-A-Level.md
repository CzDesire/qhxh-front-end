# WS-F · A-Level 纸面

> 波次 **2**。把 A-Level 从 Geist 仪表盘改到与雅思同一家公司。

必读：宪法 T1/T2 · 雅思列表（C 完成后的结构，或过稿 HTML）· `features/alevel/alevel.css`（文件头仍写「对齐 Geist」，且 `--alevel-blue: #006bff`）

---

## 目标

1. `/alevel` 入口：纸面封面/科目格，无蓝 kicker、无 Geist `Heading` 当品牌、无「免费体验模式」大胶囊（改成行内弱标记或状态句）。
2. `/alevel/practice` 套用 **T1**（kicker、衬线 H1、说明、筛选、列表行、墨色开始）。科目可当目录格。
3. 全模块 CSS 删除 `--alevel-blue` / `#006bff` / 蓝下划线 tab。
4. 主按钮墨色；锁走 `UnlockDialog`（只调用）。
5. 练习会话 / 试卷任务 / 拍照 / 报告：**T3/T5 轻皮肤**，不改上传与 AI 流程。

手机从底栏「A-Level」一跳到达 `/alevel`（底栏由 A 改，本 WS 验一下通不通，不要改 navConfig）。

---

## 非目标

- 不改试卷任务上传、Mark Scheme 解锁 API、拍照识别
- 不改科目数据源
- 不把 A-Level 做进雅思 Tab
- 不改 `UnlockDialog`

---

## 文件所有权（独占）

| 路径                                                                | 做什么                                    |
| ------------------------------------------------------------------- | ----------------------------------------- |
| `features/alevel/alevel.css`                                        | 删模块内蓝变量，改 `--shell-*`            |
| `features/alevel/components/*`                                      | SubjectCard / FeatureEntryCard 去蓝图标底 |
| `pages/alevel/AlevelPage.tsx`                                       | T2 入口                                   |
| `pages/alevel/PracticeListPage.tsx`                                 | T1                                        |
| `pages/alevel/PracticePage.tsx`                                     | T3 皮肤                                   |
| `pages/alevel/PaperTaskPage.tsx` `PaperTaskReviewPage.tsx`          | 皮肤                                      |
| `pages/alevel/PhotoUploadPage.tsx` `PhotoResultPage.tsx`            | 皮肤                                      |
| `pages/alevel/ReportsPage.tsx` `ReportPage.tsx`                     | 皮肤                                      |
| `pages/alevel/KnowledgePointsPage.tsx`                              | 皮肤                                      |
| `pages/alevel/WrongQuestionsPage.tsx` `WrongQuestionReviewPage.tsx` | 皮肤                                      |

不要动：`layouts/`、`routes/index.tsx`、`UnlockDialog.tsx`、雅思 `ielts.css` / `exam.css`。

---

## 步骤

1. 01 → `进行中`。
2. `alevel.css` 顶部变量块删掉，页面放在 `.product-shell` 里用全局 Token。kicker 不要蓝色大写英文字当主色。
3. `AlevelPage`：H1「A-Level 真题练习」用 `.shell-display`；说明一句中文；科目入口用目录格或册面卡；「核心功能」四块改纸面，不要彩色 icon 方块（可用 mono 编号 01–04）。底部虚线「解锁完整功能」改成与 UnlockDialog 一致的邀请，主按钮墨色。
4. `PracticeListPage`：对齐 T1。不要发明第四种视图。
5. 所有 `variant="primary"` 与 `geist-blue` 链接清掉。
6. 空科目 / 加载失败：`.shell-empty`。

---

## 验收

```bash
rg -n "alevel-blue|#006bff|geist-blue|variant=\"primary\"" \
  apps/user-portal/src/features/alevel \
  apps/user-portal/src/pages/alevel
```

对照清单：

- [ ] `/alevel` 顶栏纸面；页内无蓝 kicker
- [ ] 手机从底栏 A-Level 能进（若底栏还没有，在 01 注明「等 A」，不要自己改 nav）
- [ ] 真题列表主按钮墨色
- [ ] 未改上传/拍照逻辑

---

## 收工

01：F 名下全部 `/alevel*` → `已实现待验收`。
