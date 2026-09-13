# 用户端纸面改造 · 总控

> 读者：**后续执行的 AI Agent**，以及分派任务的人。  
> 状态：**专项已开，按工作流施工。**  
> 范围：用户端 **产品页**（`MainLayout` / `AuthLayout`）。  
> 不改：首页营销（`orionix-landing/` / `LandingLayout`）、教师端、管理端、后端接口、题库数据、作答计分逻辑。

视觉过稿仍是 [`../产品壳-R1-英伦纸面系统.md`](../产品壳-R1-英伦纸面系统.md) 与 `apps/user-portal/design-mockups/r1-shell-ielts.html`。  
**执行以本目录为准。** 与 R1 冲突时：本目录 > R1 > 代码现状。

---

## 0. 分多个文档、多 Agent 并行，这个想法对不对？

**对，而且必须这么做。** 但有三条硬条件，不满足就会互相踩、改完仍像演示站。

| 做法                            | 对不对               | 说明                                                                                                                                   |
| ------------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 拆成多份专项文档                | 对                   | 单份「视觉宪法」塞不进一次改造；LLM 上下文也扛不住全站 60 页                                                                           |
| 多 Agent 同时做                 | 对，但要分波次       | 只在**文件所有权互斥**时并行                                                                                                           |
| 用 checkpoint 记进度            | 对                   | 唯一进度源是 [`01-进度与路由表.md`](./01-进度与路由表.md)，不是聊天记录                                                                |
| 每人只读「自己那份」            | **不对**             | 每人必须读 **宪法 + 自己的 WS + 进度表**。不读宪法就会再发明一套蓝按钮                                                                 |
| 按页面数量平均切片              | **不对**             | 按**文件所有权 + 用户旅程**切。`product-shell.css` / `navConfig.ts` / `UnlockDialog.tsx` / `routes/index.tsx` 是热文件，不能两人同时改 |
| R1 没合完就不开下一页           | **部分不对**         | 视觉精修可以排队；**壳合同必须先全站生效**，否则用户从列表点出去仍是另一家公司                                                         |
| 每个 WS 独立 git 分支，最后再合 | **对，代码必须这样** | 见 §7。宪法 / WS 施工单留在 `main`，不要每人 fork 一份文档                                                                             |

本目录就是按上述条件切好的。不要再把「整个用户端 UI」丢给一个 Agent。

---

## 1. 一次改造要达成什么

真人（考生 / 家长）可以：

1. 在纸面产品壳里浏览雅思真题，免费套题能开始练，不看到 `demo / demo`。
2. 手机一跳进入 A-Level（底栏有入口），不再只藏在汉堡里。
3. 登录、开通有去处：登录能回跳；开通**不准**跳到个人资料。
4. 开始模考后，作答页仍是纸面墨色，不再跳回 Geist 蓝 / 黑顶栏。
5. 工具箱不再是 Linear 紫光斑。

未完成不算成功：只把 `/ielts/practice` 做成海报、其它页仍是仪表盘。

---

## 2. 文档地图（Agent 读哪些）

| 文档                                               | 谁读                      | 作用                                   |
| -------------------------------------------------- | ------------------------- | -------------------------------------- |
| [00-宪法.md](./00-宪法.md)                         | **每个 Agent 必读**       | Token、禁止项、组件映射、文案、模板    |
| [01-进度与路由表.md](./01-进度与路由表.md)         | **每个 Agent 必读并回写** | 唯一 checkpoint：路由 × 工作流 × 状态  |
| [WS-A-全站壳合同.md](./WS-A-全站壳合同.md)         | 只做 A 的 Agent           | 布局壳、Token 补全、手机底栏 IA        |
| [WS-B-转化闭环.md](./WS-B-转化闭环.md)             | 只做 B                    | 登录 / 注册 / 开通弹窗 / 会员页        |
| [WS-C-题库列表打磨.md](./WS-C-题库列表打磨.md)     | 只做 C                    | 雅思真题列表样板页收口                 |
| [WS-D-学习会话轻皮肤.md](./WS-D-学习会话轻皮肤.md) | 只做 D                    | 四科作答 + 套题页 + 报告：只换皮肤     |
| [WS-E-封面入口.md](./WS-E-封面入口.md)             | 只做 E                    | 工具箱、背单词入口、课程目录           |
| [WS-F-A-Level.md](./WS-F-A-Level.md)               | 只做 F                    | A-Level 套题库列表 / 封面纸面          |
| [WS-H-其余产品页收口.md](./WS-H-其余产品页收口.md) | 只做 H                    | 机经、教辅、课堂、冲刺、个人设置       |
| [进度/WS-X.md](./进度/)                            | 该 WS 的 Agent 回写       | 分支内 checkpoint；合进 main 后再抄 01 |

过稿 HTML：`apps/user-portal/design-mockups/r1-shell-ielts.html`  
公网对照稿：`http://47.110.140.47/design-mockups/r1-shell-ielts.html`

---

## 3. 波次（并行规则）

```
Wave 0  ── 仅 WS-A（一个 Agent）
           Token 补全 + 顶栏/底栏 + 手机 IA
           未合并前，禁止其它 WS 改 layouts/

Wave 1  ── 可并行：B + C + E
           文件互斥：转化 / 雅思列表 / 工具+课程

Wave 2  ── 可并行：D + F + H
           作答皮肤 / A-Level / 其余页
           依赖：A 已合并（都要用 --shell-*）
           依赖：B 已合并（不要再改 UnlockDialog）
```

**禁止：**

- 两个 Agent 同时改「热文件」（见 01）
- 一个 Agent 做完 A 之后擅自开始别人的 WS
- 以「先做一页看看」为由改热文件却不更新 01
- 为赶进度改后端、改作答计分、改教师端

**允许：**

- Wave 1 三个 Agent 同时开，只要各自守文件所有权
- 某 WS 发现缺 Token：在 01 记一笔「缺 --shell-xxx」，**不要**自己改 `product-shell.css`（那是 A 的）。若 A 已验收，开一个只改 css 变量的小补丁并在 01 注明

---

## 4. Checkpoint 协议（所有 Agent 必须遵守）

两层进度，避免 7 个分支同时改同一份 `01` 打成一团：

| 层     | 文件                                         | 谁写                                                |
| ------ | -------------------------------------------- | --------------------------------------------------- |
| 分支内 | [`进度/WS-X.md`](./进度/)（各 WS 一份）      | **该 WS 的 Agent**，跟代码一起提交                  |
| 总表   | [`01-进度与路由表.md`](./01-进度与路由表.md) | **合码进 main 的人 / 验收 Agent**，不在功能分支上改 |

Agent 在自己分支上：

1. **开工**：写 `进度/WS-X.md`：状态 `进行中`、分支名、基线 sha、日期。
2. **收工**：同一文件改为 `已实现待验收`；列出改动文件与验收命令输出。
3. **禁止**在功能分支上改 `01-进度与路由表.md`、`00-宪法.md`、其它 WS 文档。

合进 `main` 之后，由验收 Agent 把该 WS 的状态抄进 01 路由表。不要用聊天里的「做完了」代替 `进度/WS-X.md`。

状态只准用：`未开始` | `进行中` | `已实现待验收` | `已验收` | `不做（范围外）`。

---

## 5. 给调用方的提示词（复制即用）

把 `{WS}` 换成 `A` / `B` / `C` / `D` / `E` / `F` / `H`。

```text
请只执行用户端纸面改造工作流 WS-{WS}。

必读（按顺序，读完再改代码）：
1. qhxh-front-end/docs/design/用户端纸面改造/00-宪法.md
2. qhxh-front-end/docs/design/用户端纸面改造/01-进度与路由表.md
3. qhxh-front-end/docs/design/用户端纸面改造/WS-{WS}-*.md

要求：
- 只改该 WS「文件所有权」列出的文件。热文件不在你名下就禁止动。
- 遵守宪法的禁止项与组件映射。不要引入 Linear / Geist 蓝主按钮 / 考满分彩虹。
- 默认不改路由、接口、权限位、作答计分、题库数据结构（除非该 WS 明文要求）。
- 在该 WS 的 git 分支 / worktree 里改代码（见 README §7）。不要在别人的分支上改。
- 开工和收工只回写 `进度/WS-{WS}.md`。不要改 `01-进度与路由表.md` 或宪法。
- 收工时跑该 WS 文档里的验收命令，把结果写入 `进度/WS-{WS}.md`。
- 不要开始其它 WS。
```

验收 Agent 提示词：

```text
请只验收，不改业务逻辑。读：
qhxh-front-end/docs/design/用户端纸面改造/00-宪法.md
qhxh-front-end/docs/design/用户端纸面改造/01-进度与路由表.md
以及状态为「已实现待验收」的 WS 文档。

按各 WS 验收命令与清单检查。通过的行改为「已验收」；失败的保持「已实现待验收」并在变更记录写失败项。
```

---

## 6. 与旧文档的关系

| 旧文档                                        | 现在怎么用                                                                 |
| --------------------------------------------- | -------------------------------------------------------------------------- |
| `docs/design/产品壳-R1-英伦纸面系统.md`       | 视觉过稿与决策记录；不再当施工单                                           |
| `docs/implementation/02-Geist…` / `design.md` | **仅教师端 / 管理端 / `@qhxh/ui` 底层**。用户端产品页禁止再按 Geist 蓝施工 |
| `claude.md` §2                                | 用户端产品页以本目录宪法为准                                               |
| 橙皮书                                        | 业务/权限/接口仍以橙皮书为准；本专项不改那些                               |

首页营销继续走 Orionix。本专项不把 Daisy 3D、自定义光标搬进题库；也不把首页改成产品壳（品牌握手见宪法 §6，不在本专项施工）。

---

## 7. Git 分支与 worktree（多 Agent 怎么合代码）

**结论：代码一人一分支；文档（宪法、施工单）留在 `main`。**  
不是「每个文件一个分支」，是 **每个工作流一条分支**。最后按波次合回 `main`。

同一台机器上几个 Agent 同时跑时，**不要共用一份工作目录切来切去**。用 `git worktree`，每个 Agent 一个目录。

### 7.1 什么进分支，什么不进

| 进 WS 分支                  | 留在 `main`                           |
| --------------------------- | ------------------------------------- |
| 该 WS「文件所有权」里的代码 | `00-宪法.md`、各 `WS-*.md`、本 README |
| `进度/WS-X.md`              | `01-进度与路由表.md`（合码后再抄）    |

不要把宪法 fork 成 7 份，否则规则会分叉。

### 7.2 分支命名与从哪长出来

仓库：`qhxh-front-end`。

| 分支                    | 从哪切                             | 何时切      |
| ----------------------- | ---------------------------------- | ----------- |
| `paper/ws-a-shell`      | 当前 `main`                        | Wave 0 立刻 |
| `paper/ws-b-auth`       | **已含 A 的 `main`**               | A 合入之后  |
| `paper/ws-c-ielts-list` | 同上                               | 同上        |
| `paper/ws-e-covers`     | 同上                               | 同上        |
| `paper/ws-d-session`    | 已含 A，最好也含 B（UnlockDialog） | Wave 2      |
| `paper/ws-f-alevel`     | 同上                               | Wave 2      |
| `paper/ws-h-rest`       | 同上                               | Wave 2      |

**禁止**今天从同一条脏 `main` 一次切出 B–H、并行改完再七方大合并。B/C/E 用的 `--shell-*` 和底栏是 A 的产出；从旧 `main` 长出来会把 A 的壳改丢，或在 `product-shell.css` 上打一场无解冲突。

### 7.3 推荐：worktree（同一仓库、多份目录）

在 `qhxh-front-end` 仓库根：

```bash
# Wave 0
git checkout main
git pull
git checkout -b paper/ws-a-shell
# A 的 Agent 就在当前目录做；或：
# git worktree add ../qhxh-paper-ws-a paper/ws-a-shell

# A 合入 main 之后，Wave 1 三个目录并行
git checkout main
git checkout -b paper/ws-b-auth
git worktree add ../qhxh-paper-ws-b paper/ws-b-auth

git checkout main
git checkout -b paper/ws-c-ielts-list
git worktree add ../qhxh-paper-ws-c paper/ws-c-ielts-list

git checkout main
git checkout -b paper/ws-e-covers
git worktree add ../qhxh-paper-ws-e paper/ws-e-covers
```

每个 Agent 的 `cwd` 指到自己的 worktree。提示词里写明工作目录，禁止改到别人的树。

本环境的 Agent 若支持 `isolation: worktree`，效果相同：子 Agent 在隔离 worktree 里改，互不影响。

### 7.4 合并顺序

```
main
  └─ 合入 paper/ws-a-shell          ← 必须先
        ├─ 合入 paper/ws-b-auth     ← Wave 1，顺序任意
        ├─ 合入 paper/ws-c-ielts-list
        └─ 合入 paper/ws-e-covers
              ├─ 合入 paper/ws-d-session   ← Wave 2，先 rebase 到最新 main
              ├─ 合入 paper/ws-f-alevel
              └─ 合入 paper/ws-h-rest
```

Wave 1 / 2 合之前先 rebase（或 merge）最新 `main`：

```bash
git checkout paper/ws-c-ielts-list
git rebase main
# 冲突只应出现在「不该动的热文件」。出现 product-shell.css / navConfig.ts
# 说明该 Agent 越权，不要手搓合进去，退回按文件所有权重做。
```

合入 `main` 后：更新 `01-进度与路由表.md`，删 worktree（`git worktree remove ../qhxh-paper-ws-c`）。

### 7.5 现在还不具备「立刻切 7 条分支」的条件

`qhxh-front-end` 的 `main` 工作区里已有大量未提交改动（管理端排课、用户端课程、纸面初稿、本专项文档等）。  
**先把专项文档提交到 `main`（或一条 `paper/docs` 再合 main）**，再从干净基线切 `paper/ws-a-shell`。不要在未提交的脏树上 `checkout -b` 七次——各分支会把不相干的 diff 带走。

### 7.6 给 Agent 的额外硬约束

- 只提交自己所有权内的代码 + `进度/WS-X.md`。
- 发现缺 Token：写在 `进度/WS-X.md` 的「缺变量」，不要在自己分支改 `product-shell.css`。
- `routes/index.tsx` 只有 B 可以加 `/register`、`/membership`。别人 rebase 到含 B 的 `main` 即可。
- 不要 `git push --force` 到 `main`。
