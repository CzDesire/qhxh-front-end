# WS-D · 学习会话轻皮肤

> 波次 **2**。依赖 A 的 Token。**不改作答流程。**

必读：宪法 T3 · `features/ielts/exam.css` · `PracticeTopBar.tsx`

这是用户停留最长的表面。R1 若只改列表、这里仍蓝，真人会认为换了一家公司。

---

## 目标

雅思四科作答、套题枢纽、练习报告、AI 练习/复习、错题重做、单词学习会话：

- 纸色底、墨色主按钮、发丝线、ink 文字链
- 顶栏不是黑底，交卷/下一题不是 Geist 蓝填充
- 焦点/当前题指示用 ink 或发丝，不用 `#006bff` 光圈当品牌色
- 加载失败用纸面空状态 + 重试，不要蓝 Button

交互、分栏、计时、草稿 key、交卷 API、题目渲染逻辑 **保持不动**。

---

## 非目标

- 不重做听力播放器、阅读分栏、口语录音协议
- 不改分数计算、`practiceStore` 字段
- 不改 `ielts.css`（C 的列表）
- 不改 `UnlockDialog`
- 单词 **首页/书墙** 归 E；本 WS 只管 `learn` / `study` / `review` 会话

---

## 文件所有权（独占）

| 路径                                                                            | 做什么                            |
| ------------------------------------------------------------------------------- | --------------------------------- |
| `features/ielts/exam.css`                                                       | 机考顶栏/分栏/底栏换 `--shell-*`  |
| `features/ielts/components/PracticeTopBar.tsx`                                  | 去 `variant="primary"`            |
| `features/ielts/components/ExamFooterNav.tsx`                                   | 当前 Part 用 ink 底边，不要蓝     |
| `features/ielts/components/ExamSplitPane.tsx`                                   | 只改边线颜色                      |
| `features/ielts/components/PracticeLoadError.tsx`                               | 纸面错误 + `.shell-cta`           |
| `features/ielts/components/AnswerSheet.tsx`                                     | 选中态 ink，去蓝                  |
| `pages/ielts/SetPracticePage.tsx`                                               | 枢纽页 T3：墨色开始、去蓝链       |
| `pages/ielts/ListeningPracticePage.tsx`                                         | 皮肤                              |
| `pages/ielts/ReadingPracticePage.tsx`                                           | 皮肤                              |
| `pages/ielts/WritingPracticePage.tsx`                                           | 皮肤                              |
| `pages/ielts/SpeakingPracticePage.tsx`                                          | 皮肤                              |
| `pages/ielts/PracticeReportPage.tsx`                                            | 分数不要 Geist 蓝大字；主按钮墨色 |
| `pages/ielts/AIPracticePage.tsx` `AIPracticeHistoryPage.tsx` `AIReviewPage.tsx` | 皮肤                              |
| `pages/ielts/WrongQuestionsPage.tsx` `WrongQuestionRetryPage.tsx`               | 皮肤                              |
| `pages/ielts/LearningReportPage.tsx`                                            | 皮肤                              |
| `pages/ielts/VocabularyLearnPage.tsx`                                           | 皮肤                              |
| `pages/vocabulary/StudyPage.tsx` `ReviewPage.tsx`                               | 皮肤                              |

作答页里其它 `features/ielts/components/*`（ListeningPaper、ReadingQuestionGroups、PartTabs、Timer）若含蓝/灰 Geist token，本 WS 可改 **className/style 颜色**，禁止改事件与数据流。

`pages/ielts/IeltsPage.tsx` 若已无路由引用，不要复活；有引用则换壳或重定向到 `/ielts/practice`（**不要**为此改 `routes/index.tsx`，现状已是 Navigate）。

---

## 步骤

1. 01 → `进行中`。
2. `exam.css` 把所有 `#006bff` / `--geist-blue-*` / 白底临床大阴影换成 `--shell-*`。当前题、拖拽条、底栏用 ink 或 hairline。
3. 所有 `Button variant="primary"` 改为 `.shell-cta` / `.shell-cta-sm`。次操作 `.shell-cta-ghost`。
4. 文字链去掉 `var(--geist-blue-700, #006bff)`。
5. `SetPracticePage`：开始模考墨色；锁内容走已有 UnlockDialog；免费未登录应能进到登录（若该页自己 guard，规则同 C）。
6. 报告页：分数用 ink 衬线或 sans 大号，不要蓝 48px。
7. 不要为「好看」加紫渐变 AI 光斑（AI 页尤其容易犯）。
8. 每页 390 宽：底栏 + 作答底栏不要重叠到无法点「下一题」。若冲突，作答底栏贴在 `shell-tabbar` 之上（padding-bottom 用 `--shell-tab-h`），**不要藏产品底栏**（除非全屏作答明确更好——若做全屏，顶栏必须仍有明确「退出」回列表，并在 01 写偏差）。

推荐：作答页保持产品顶栏，或用 `PracticeTopBar` 替换视觉但仍纸面；手机可隐藏站点底栏以免挡答题键。若隐藏站点底栏，仅在四科作答路由隐藏，用 class 挂在 main 上，不要改 `MobileNav.tsx`（A 的文件）。可以在作答页根节点加 class，在 **exam.css** 写 `@media (max-width:860px){ .exam-session ~ 无法选到 tabbar }` —— 不能选到别人的 DOM 时，用 `document.body class` 也可以，但要在 unmount 清掉。

---

## 验收

```bash
rg -n "geist-blue|#006bff|variant=\"primary\"" \
  apps/user-portal/src/features/ielts/exam.css \
  apps/user-portal/src/features/ielts/components/PracticeTopBar.tsx \
  apps/user-portal/src/features/ielts/components/ExamFooterNav.tsx \
  apps/user-portal/src/pages/ielts/ListeningPracticePage.tsx \
  apps/user-portal/src/pages/ielts/ReadingPracticePage.tsx \
  apps/user-portal/src/pages/ielts/WritingPracticePage.tsx \
  apps/user-portal/src/pages/ielts/SpeakingPracticePage.tsx \
  apps/user-portal/src/pages/ielts/SetPracticePage.tsx \
  apps/user-portal/src/pages/ielts/PracticeReportPage.tsx
```

对照清单：

- [ ] 从列表点「开始模考」进入套题页/听力，顶栏不再黑、主按钮不再蓝
- [ ] 交卷/下一题仍可用（流程没被改坏）
- [ ] 报告页分数不是蓝色
- [ ] 未改 `ielts.css`、未改 hooks/store 协议

---

## 收工

01：D 名下会话路由全部 `已实现待验收`。若某页未碰到（例如旧 vocabulary study 极窄），在变更记录写「未改 xxx，原因」。
