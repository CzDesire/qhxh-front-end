# WS-H · 其余产品页收口

> 波次 **2**。把漏网的 MainLayout 页拉进同一家公司。默认 **T5 仅换壳**；机经/教辅有余力再套 T1。

必读：宪法 §4 §5 T5 · 课堂 `classroom.css`（现黑英雄区 `#0a0a0a`，必须干掉）

---

## 目标

下列页面打开时：纸色底、衬线或 ink 页标题、墨色主按钮、无黑英雄、无 Geist 蓝主操作、空状态不是白页一行字。

- 机经：`/ielts/jijing*`
- 教辅：`/materials*`
- 课堂：`/classroom*`
- 满绩冲刺：`/sprint*`
- 个人设置：`/profile*`

不重做这些模块的信息架构和业务。

---

## 非目标

- 不改 ClassIn 跳转、作业提交 API、冲刺算法
- 不改头像上传协议（个人设置仍可是填 URL，直到别的专项）
- 不改路由
- 不要把「我的课堂」塞回底栏

---

## 文件所有权（独占）

| 路径                                                                   | 做什么                                                      |
| ---------------------------------------------------------------------- | ----------------------------------------------------------- |
| `features/ielts/jijing-library.css`                                    | 去 `#006bff`                                                |
| `pages/ielts/JijingListPage.tsx` `JijingDetailPage.tsx`                | 纸面；主按钮墨色                                            |
| `pages/materials/MaterialsPage.tsx` `MaterialPreviewPage.tsx`          | 去 `variant="primary"` 与蓝 badge                           |
| `features/classroom/classroom.css`                                     | **删除黑英雄**；纸面                                        |
| `features/classroom/ClassroomLayout.tsx`                               | 标题区改 T5                                                 |
| `pages/classroom/*.tsx`                                                | 按钮皮肤                                                    |
| `features/sprint/*` `pages/sprint/*.tsx`                               | 皮肤                                                        |
| `pages/profile/*.tsx` `features/profile/components/ProfileSidebar.tsx` | 去 `--color-gray-*` 卡片；页标题 `.shell-display` 或 ink H1 |
| `pages/ielts/IeltsPage.tsx`                                            | 若已无路由，不要展开改；死代码可忽略                        |

不要动：A/B/C/D/E/F 的独占文件、`UnlockDialog`、`navConfig`、`routes/index.tsx`。

---

## 步骤

1. 01 → `进行中`。
2. 课堂：`.classroom-hero` 黑底改成纸面页头（kicker + H1 + 一句）。Tab 用发丝下划线，不要深色条。
3. 机经：列表尽量靠 T1（文件夹当行，不要网盘大图标墙）。预览页仅换壳。
4. 教辅：下载/预览主按钮 `.shell-cta`。
5. 冲刺：去掉任何仪表盘蓝条；创建/查看用墨色。
6. 个人设置：这是「我的」落地页，允许朴素，但必须纸面。保存按钮墨色。不要在这里做开通会员（开通是 `/membership`）。
7. 全局在本 WS 文件集合内 grep 蓝与黑英雄。

---

## 验收

```bash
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

对照清单：

- [ ] `/classroom/schedule` 没有黑英雄
- [ ] `/profile/info` 纸色，保存不是蓝
- [ ] `/ielts/jijing` 主操作不是蓝
- [ ] `/materials` 下载不是蓝
- [ ] 未改课堂业务 API

---

## 收工

01：H 名下路由 → `已实现待验收`。若机经未升到完整 T1、只换壳，在变更记录写「机经 T5，未上目录格」。允许。
