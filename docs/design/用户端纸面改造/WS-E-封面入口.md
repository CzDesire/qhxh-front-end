# WS-E · 封面入口

> 波次 **1**。可与 B、C 并行。把工具箱从 Linear 光斑改成纸面封面。

必读：宪法 T2 · 现页 `ToolsPage.tsx`（仍写着「对齐 Linear」）· `tools.css`

---

## 目标

1. `/tools` 看起来像书房目录，不像 Linear Customers。
2. 去掉所有 `radial-gradient` 封面、紫/青/粉光斑、深色赛博底。
3. 衬线 H1、发丝分组（核心练习 / 智能提升 / 复盘）、纸面封面（册面或单色印刷纹理即可）。
4. 锁：小锁 + 点击走 `UnlockDialog`（只调用，不改组件）。
5. `/ielts/vocabulary`、`/courses` 同样走 T2：纸色、墨色 CTA、无蓝主按钮。录播课详情 `/courses/recorded/:id` 仅换壳 + 去蓝。
6. 代码注释禁止再写 Linear / Command Center / story card。

---

## 非目标

- 不改工具的路径与权限（AI 仍 paid 等）
- 不把机经列表做成 T1（那是 H）
- 不改单词学习会话（D）
- 不改首页课程营销区块

---

## 文件所有权（独占）

| 路径                                    | 做什么                            |
| --------------------------------------- | --------------------------------- |
| `pages/ielts/ToolsPage.tsx`             | 去掉 coverGlow；纸面结构          |
| `features/ielts/tools.css`              | 重写成纸面；文件头注释改掉 Linear |
| `pages/ielts/VocabularyHomePage.tsx`    | T2                                |
| `pages/ielts/VocabularyStatsPage.tsx`   | T5 皮肤                           |
| `pages/vocabulary/WordBookListPage.tsx` | 仅换壳或并入词汇首页气质          |
| `pages/courses/CoursesPage.tsx`         | T2                                |
| `pages/courses/RecordedCoursePage.tsx`  | 去蓝主按钮、纸面                  |
| `features/courses/courses.css`          | `--shell-*`                       |
| `features/courses/components/*`         | 卡片封面禁止渐变光斑；主按钮墨色  |

不要动：`UnlockDialog`、`routes`、`navConfig`、`ielts.css`、`exam.css`。

---

## 封面怎么做（避免 Agent 发明第三套）

每张工具卡：

```
[ 册面色块  56–72px 高或左侧 72×96 书脊 ]
标题（sans 16–18 / 或小衬线）
一句 story（muted）
文字链或小墨色按钮
```

书脊色只用印刷色，例如过稿已有：`#1c2430` `#3a2a22` `#2c332c` `#3f4638`，再加一两个橄榄绿/海军。  
**禁止** `rgba(168,85,247…)` 这类荧光。

分组 Tab 用雅思列表同款发丝下划线，不要胶囊彩虹。

---

## 步骤

1. 01 → `进行中`。
2. `TOOLS` 数据去掉 `coverGlow` / `coverBg` 霓虹字段，改成 `tone: 'c18' | 'olive' | 'stone' | 'navy'`。
3. `tools.css` 删除 `.tools-cover` 渐变；对齐 T2。
4. 课程页：Hero 若是大图可留，但按钮墨色、不要 `#006bff` 块。筛选用年份那种胶囊（描边 hairline，激活 ink 底）。
5. 词汇首页：艾宾浩斯说明保留；入口卡走纸面；锁走 UnlockDialog。
6. 全文件 grep `radial-gradient`、`geist-blue`、`#006bff`、`variant="primary"`。

---

## 验收

```bash
rg -n "radial-gradient|Linear|coverGlow|geist-blue|#006bff" \
  apps/user-portal/src/pages/ielts/ToolsPage.tsx \
  apps/user-portal/src/features/ielts/tools.css \
  apps/user-portal/src/pages/courses \
  apps/user-portal/src/features/courses
```

对照清单：

- [ ] `/tools` 1440/390 是纸面目录，无紫光斑
- [ ] 点上锁工具仍弹出开通墙（B 的对话框）
- [ ] `/courses` 主按钮不是蓝
- [ ] 未改工具 path 字符串

---

## 收工

01：`/tools` `/ielts/vocabulary` `/courses` `/courses/recorded/:id` 等 E 名下行 → `已实现待验收`。
