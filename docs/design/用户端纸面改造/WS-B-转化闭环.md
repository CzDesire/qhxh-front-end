# WS-B · 转化闭环

> 波次 **1**。可与 C、E 并行。独占 Auth 与开通墙。

必读：[00-宪法.md](./00-宪法.md) §8 · [01-进度与路由表.md](./01-进度与路由表.md)

---

## 目标

真人从「想练题」到「登录 / 知道如何开通」不掉进死链或个人资料。

1. `/login` 纸面：无 `demo / demo`、无 `admin123` 字样；主按钮墨色；支持 `?return_url=`。
2. `/register` **真实自助注册页**：手机号 + 短信验证码 + 密码；注册后自动登录。首页 CTA 不再 404。
3. `/membership` 存在：说明开通完整练习；主按钮不是去 `/profile`。
4. `UnlockDialog`：文案中文；主按钮去 `/membership`；未登录情境由调用方走登录（本组件不要再 `navigate('/profile')`）。
5. `AuthLayout` 纸色底，不是 Geist `background-body` 临床白。

---

## 非目标

- 不做微信支付、短信验证码登录 Tab、真实下单（短信注册已实现）
- 不改 `enablePaidGate`
- 不改 `useMembership` 的权限算法（除非发现它把免费套题也墙了，只修 **UnlockDialog 的跳转**；免费套题未登录走登录是 C 的 `guard*`）
- 不改营销首页除「链接不再 404」以外的视觉

---

## 文件所有权（独占）

| 路径                                                              | 做什么                                                      |
| ----------------------------------------------------------------- | ----------------------------------------------------------- |
| `apps/user-portal/src/layouts/AuthLayout.tsx`                     | 纸色底、可选 Daisy 小标                                     |
| `apps/user-portal/src/pages/LoginPage.tsx`                        | 去演示账号；纸面表单；墨色提交                              |
| `apps/user-portal/src/pages/RegisterPage.tsx`                     | 手机号+短信验证码+密码自助注册页                            |
| `apps/user-portal/src/pages/membership/MembershipPage.tsx`        | **新建** 说明页                                             |
| `apps/user-portal/src/features/ielts/components/UnlockDialog.tsx` | 跳转与文案                                                  |
| `apps/user-portal/src/routes/index.tsx`                           | **只增加** `/register`、`/membership` 两行。禁止改其它 path |

可只读：`useAuth`、`UserNavActions`。

若登录页仍用 `@qhxh/ui` 的 `Card`/`TextInput`：允许，但外层必须纸色，提交按钮 `.shell-cta`，去掉 Geist 主蓝。Auth 页没有 `.product-shell` 父级时，在 `AuthLayout` 根节点加 `className="product-shell"`（可只包一层，不必真的出现产品顶栏）。**不要**为了登录再复制一份 Token。

---

## 步骤

1. 01 中 WS-B → `进行中`。
2. `LoginPage`：删除演示账号文案。错误信息保留中文。`return_url` 已有则保持；没有则从 searchParams 读，默认 `/`。验证码逻辑不要拆。
3. `RegisterPage`：手机号 + 短信验证码 + 密码 + 协议；注册成功自动登录；保留 `/login` 和微信入口。需要 `return_url` 就原样带上。
4. 路由：`/register` 用 `AuthLayout`；`/membership` 用 `MainLayout`（让用户看到产品壳）。
5. `MembershipPage`（T4）：
   - kicker + 衬线 H1「开通完整练习」
   - 三条约：全部真题、AI 评分、错题与报告
   - 说明：请联系班主任或课程顾问开通（**不要编造电话/微信号**）
   - 次按钮「返回」；已登录可只留说明；未登录加「登录」`.shell-cta` → `/login?return_url=/membership`
6. `UnlockDialog`：
   - 去掉英文主 kicker「Membership」，改为「完整练习」或直接上中文标题
   - 「立即开通」→ `/membership`
   - 「稍后再说」关弹窗
   - 不要跳 `/profile`
7. `AuthLayout`：`min-height: 100vh; background: var(--shell-bg, #f9f8f6)`，居中 children。

---

## 验收

```bash
rg -n "demo / demo|admin / admin123" apps/user-portal/src
rg -n "path: '/register'|path: '/membership'" apps/user-portal/src/routes/index.tsx
rg -n "navigate\\('/profile'\\)|to=\"/profile\"" apps/user-portal/src/features/ielts/components/UnlockDialog.tsx
```

对照清单：

- [ ] 登录页看不到任何演示密码
- [ ] 浏览器打开 `/register` 不是白屏/404
- [ ] 开通弹窗主按钮进入 `/membership`
- [ ] `/membership` 有产品顶栏（MainLayout）
- [ ] 未改其它路由的 element/path

---

## 收工

01：WS-B 及 `/login` `/register` `/membership` → `已实现待验收`。变更记录注明 `routes/index.tsx` 只加了哪两段。
