# 进度 · WS-D 学习会话轻皮肤

| 字段     | 值                                         |
| -------- | ------------------------------------------ |
| 状态     | 已实现待验收                               |
| 分支     | `paper/ws-d-session`                       |
| 基线 sha | `e84ffa180229f15121fa6cc38204c8654aab2e3f` |
| 开工     | 2026-09-13                                 |
| 收工     | 2026-09-13                                 |

## 改动文件

- `apps/user-portal/src/features/ielts/exam.css`
- `apps/user-portal/src/features/ielts/components/PracticeTopBar.tsx`
- `apps/user-portal/src/features/ielts/components/PracticeLoadError.tsx`
- `apps/user-portal/src/features/ielts/components/AnswerSheet.tsx`
- `apps/user-portal/src/features/ielts/components/Timer.tsx`
- `apps/user-portal/src/features/ielts/components/SubjectEntryCard.tsx`
- `apps/user-portal/src/features/ielts/components/PartTabs.tsx`
- `apps/user-portal/src/features/ielts/components/ListeningPaper.tsx`
- `apps/user-portal/src/pages/ielts/SetPracticePage.tsx`
- `apps/user-portal/src/pages/ielts/ListeningPracticePage.tsx`
- `apps/user-portal/src/pages/ielts/ReadingPracticePage.tsx`
- `apps/user-portal/src/pages/ielts/WritingPracticePage.tsx`
- `apps/user-portal/src/pages/ielts/SpeakingPracticePage.tsx`
- `apps/user-portal/src/pages/ielts/PracticeReportPage.tsx`
- `apps/user-portal/src/pages/ielts/AIPracticePage.tsx`
- `apps/user-portal/src/pages/ielts/AIPracticeHistoryPage.tsx`
- `apps/user-portal/src/pages/ielts/AIReviewPage.tsx`
- `apps/user-portal/src/pages/ielts/WrongQuestionsPage.tsx`
- `apps/user-portal/src/pages/ielts/WrongQuestionRetryPage.tsx`
- `apps/user-portal/src/pages/ielts/LearningReportPage.tsx`
- `apps/user-portal/src/pages/ielts/VocabularyLearnPage.tsx`（未改：只转调 StudyPage）
- `apps/user-portal/src/pages/vocabulary/StudyPage.tsx`
- `apps/user-portal/src/pages/vocabulary/ReviewPage.tsx`
- `docs/design/用户端纸面改造/进度/WS-D.md`

未改（按所有权）：`ExamFooterNav.tsx` / `ExamSplitPane.tsx` 只吃 `exam.css` 颜色，组件逻辑未动。

## 验收命令结果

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

无匹配（exit 1）。

`pnpm --filter user-portal typecheck` 通过。

对照清单（本机 Playwright，`http://127.0.0.1:5181`，demo 会话）：

- [x] `/ielts/practice/2025-01-13` 枢纽：纸色壳、墨色「开始练习 / 开始完整模考」，面包屑不是 Geist 蓝
- [x] 听力作答顶栏白/纸面，Submit 为 `rgb(20, 20, 20)`，不是蓝填充
- [x] 交卷弹窗「确认提交」仍可用且为墨色；「继续作答」为 ghost
- [x] 报告页 `.exam-score` 颜色 `rgb(20, 20, 20)`，不是蓝 48px
- [x] 390 宽：站点底栏 `display:none`，作答 `.exam-footer` 仍在，可点 Part / 下一题
- [x] 未改 `ielts.css`、`UnlockDialog`、`routes/index.tsx`、layouts、hooks/store 协议

## 缺变量 / 偏差

缺变量：无。

偏差 / 未改：

- `pages/ielts/IeltsPage.tsx` 无路由引用，未复活、未改。
- `features/vocabulary/components/FlashCard.tsx` / `ReviewScheduler.tsx` 不在文件所有权，卡片内掌握度按钮仍可能是 Geist `primary`；Study/Review 页壳与空状态已换纸面。
- `@qhxh/ui` `AudioPlayer` 音量条仍带控件默认色（WS 不重做播放器）。
- 四科作答手机隐藏站点底栏：`.product-shell:has(.exam-session) .shell-tabbar { display:none }`，未改 `MobileNav.tsx`。
- 套题枢纽：未登录点免费套题 → `/login?return_url=`；付费/无权益走已有 `UnlockDialog`（规则同 C）。
- 图表系列色仍用图表库默认（非主按钮）。
