# QHXH 前端启动与部署指南

> 本文档记录当前环境的启动方式，供后续 Agent 按相同步骤恢复公网访问和本地开发。

## 一、公网访问（Caddy 方式，推荐）

当前服务器（公网 IP `47.110.140.47`）已使用 Caddy 按 **Host** 分流三端静态 SPA。域名 `keywayshimmer.cn`，目前 **HTTP only**（域名 HTTPS 等备案后再开）。

### 1.1 访问地址

| 端     | 主入口（域名）                   | 过渡入口（IP + 端口）      |
| ------ | -------------------------------- | -------------------------- |
| 用户端 | http://www.keywayshimmer.cn/     | http://47.110.140.47/      |
| 教师端 | http://teacher.keywayshimmer.cn/ | http://47.110.140.47:8081/ |
| 管理端 | http://admin.keywayshimmer.cn/   | http://47.110.140.47:8082/ |

apex `http://keywayshimmer.cn/` 308 到 `http://www.keywayshimmer.cn/`。

### 1.2 一键构建并发布

在 `/data/qhxh/qhxh-front-end` 目录执行：

```bash
pnpm build
```

构建产物会输出到：

- `apps/user-portal/dist/`
- `apps/teacher-portal/dist/`
- `apps/admin-portal/dist/`

Caddy 已配置为直接 serve 这三个 `dist` 目录，构建完成后刷新浏览器即可看到最新版本。

### 1.3 Caddy 配置

配置文件：`/etc/caddy/Caddyfile`（备份：`/etc/caddy/Caddyfile.bak.20261012`）

按 Host 分流，snippet 见该文件。要点：

- `http://www.keywayshimmer.cn` → user-portal
- `http://teacher.keywayshimmer.cn` → teacher-portal
- `http://admin.keywayshimmer.cn` → admin-portal
- `:80` / `:8081` / `:8082` 仍按 IP 提供同一套站点（过渡）
- `/api`、`POST /login`、`/resource` 反代 `localhost:8080`
- `auto_https off`；域名 HTTPS 未开

改完后：

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo caddy reload --config /etc/caddy/Caddyfile
```

Caddy 由 systemd/Caddy 自身守护，通常已处于运行状态。若修改了 Caddyfile，需重载：

```bash
sudo systemctl reload caddy
# 或
sudo caddy reload --config /etc/caddy/Caddyfile
```

### 1.4 后端依赖

`/api/*` 请求会被 Caddy 转发到 `localhost:8080`，因此登录、数据查询等功能需要后端服务已启动。

## 二、本地开发服务器

如需本地热更新开发，可在 `/data/qhxh/qhxh-front-end` 启动 Vite 开发服务器。

### 2.1 分别启动三端

```bash
pnpm dev:user     # 用户端，默认 http://localhost:5173/
pnpm dev:teacher  # 教师端，默认 http://localhost:5174/
pnpm dev:admin    # 管理端，默认 http://localhost:5175/
```

### 2.2 端口速查

| 端     | 开发端口 | 公网域名                        | 过渡端口 |
| ------ | -------- | ------------------------------- | -------- |
| 用户端 | 5173     | http://www.keywayshimmer.cn     | 80       |
| 教师端 | 5174     | http://teacher.keywayshimmer.cn | 8081     |
| 管理端 | 5175     | http://admin.keywayshimmer.cn   | 8082     |

### 2.3 绑定到局域网/公网 IP

开发服务器默认只监听 `localhost`。如需在同一局域网内访问，加 `--host`：

```bash
cd apps/user-portal && pnpm exec vite --host
cd apps/teacher-portal && pnpm exec vite --host
cd apps/admin-portal && pnpm exec vite --host
```

> 注意：当前生产服务器使用 Caddy 占用了 80/8081/8082，开发服务器不应再监听这些端口，避免冲突。

## 三、默认登录账号

当前前端包含临时演示账号，绕过了后端登录逻辑（见 `packages/auth/src/services/authService.ts`）。

| 字段   | 值     |
| ------ | ------ |
| 用户名 | `demo` |
| 密码   | `demo` |

该账号同时拥有三端角色：`user`、`teacher`、`admin`，权限为 `*:*:*`。

> ⚠️ 正式上线前必须删除 `packages/auth/src/services/authService.ts` 中的 demo 逻辑，改为真实调用后端 `/login` 接口。

## 四、常用命令

```bash
# 安装依赖
pnpm install

# 构建全部
pnpm build

# 类型检查
pnpm typecheck

# 代码检查
pnpm lint
pnpm lint:fix

# 格式化
pnpm format

# 运行测试
pnpm test

# 启动 Storybook
pnpm storybook
```

## 五、故障排查

| 现象              | 排查                                                                                            |
| ----------------- | ----------------------------------------------------------------------------------------------- |
| 公网访问 404/空白 | 确认 `pnpm build` 已执行且 `dist/index.html` 存在                                               |
| 公网无法访问端口  | 确认 Caddy 在运行：`systemctl status caddy`                                                     |
| 登录失败          | 确认后端服务在 `localhost:8080` 运行                                                            |
| 开发端口被占用    | 检查是否有其他 Vite/Caddy 进程占用： `ss -tlnp \| grep -E "5173\|5174\|5175\|8080\|8081\|8082"` |

## 六、目录约定

- 前端仓库根目录：`/data/qhxh/qhxh-front-end`
- 构建输出：`apps/*/dist/`
- Caddy 配置：`/etc/caddy/Caddyfile`
- 后端 API 地址：`http://localhost:8080`
