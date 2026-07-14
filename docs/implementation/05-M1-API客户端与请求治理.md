# 05 - M1: API 客户端与请求治理

## 目标

实现 `@qhxh/api` 共享包，提供单一 Axios 实例、请求/响应拦截器、`ApiResponse<T>` 解包、业务错误处理、401 刷新锁与请求重放机制，为三端提供统一的网络层。

## 前置依赖

- 已完成 `01-M1-Monorepo脚手架与开发工作流.md`。
- 已完成 `03-M1-共享配置与类型工具包.md`（`@qhxh/config`、`@qhxh/types`、`@qhxh/utils`）。
- 已确定 RuoYi 后端 `ApiResponse<T>` 的字段结构（code/msg/data）。

## 输出产物清单

```text
packages/api/
├── package.json
├── tsconfig.json
└── src/
    ├── index.ts
    ├── client.ts
    ├── interceptors/
    │   ├── request.ts
    │   └── response.ts
    ├── errors.ts
    └── retry.ts
```

## 关键约束

- 单一 Axios 实例：`apiClient`。
- 请求拦截：注入 `Authorization: Bearer <token>` 与 `X-Request-ID`。
- 响应拦截：解包 `ApiResponse<T>`，按四位业务码抛出业务错误。
- 401 处理：刷新锁避免并发刷新；刷新成功重放原请求；刷新失败跳转 `/login?return_url=...`。
- 不依赖 React Router；跳转使用 `window.location.assign`，便于 `@qhxh/auth` 层包装后替换。
- 超时默认 30 秒（AI 请求单独在 `@qhxh/ai` 中控制 60 秒）。

## 实现步骤

### 1. 包配置

`packages/api/package.json`：

```json
{
  "name": "@qhxh/api",
  "version": "0.0.1",
  "private": true,
  "type": "module",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": {
    "typecheck": "tsc --noEmit",
    "lint": "eslint .",
    "lint:fix": "eslint . --fix",
    "test": "vitest run"
  },
  "dependencies": {
    "@qhxh/config": "workspace:*",
    "@qhxh/types": "workspace:*",
    "@qhxh/utils": "workspace:*",
    "axios": "^1.7.0"
  },
  "devDependencies": {
    "typescript": "^5.4.5",
    "vitest": "^1.5.0"
  }
}
```

### 2. 业务错误类型

`packages/api/src/errors.ts`：

```ts
export class BusinessError extends Error {
  constructor(
    public code: number,
    message: string,
    public data?: unknown,
  ) {
    super(message);
    this.name = 'BusinessError';
  }
}

export class NetworkError extends Error {
  constructor(message = '网络异常，请检查网络连接') {
    super(message);
    this.name = 'NetworkError';
  }
}

export class UnauthorizedError extends Error {
  constructor(message = '登录已过期，请重新登录') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}
```

### 3. Token 读取与刷新锁

`packages/api/src/retry.ts`：

```ts
let isRefreshing = false;
let refreshSubscribers: Array<(token: string) => void> = [];

export function subscribeTokenRefresh(cb: (token: string) => void) {
  refreshSubscribers.push(cb);
}

export function onTokenRefreshed(token: string) {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
}

export function getIsRefreshing() {
  return isRefreshing;
}

export function setIsRefreshing(value: boolean) {
  isRefreshing = value;
}
```

### 4. 请求拦截器

`packages/api/src/interceptors/request.ts`：

```ts
import { InternalAxiosRequestConfig } from 'axios';
import { appConfig } from '@qhxh/config';
import { generateRequestId } from '@qhxh/utils';

export interface TokenProvider {
  getToken: () => string | null;
}

let tokenProvider: TokenProvider = { getToken: () => null };

export function setTokenProvider(provider: TokenProvider) {
  tokenProvider = provider;
}

export function requestInterceptor(config: InternalAxiosRequestConfig) {
  config.baseURL = appConfig.apiBaseUrl;
  config.headers.set('X-Request-ID', generateRequestId());

  const token = tokenProvider.getToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }

  return config;
}
```

### 5. 响应拦截器

`packages/api/src/interceptors/response.ts`：

```ts
import { AxiosError, AxiosInstance, AxiosResponse } from 'axios';
import { ApiResponse } from '@qhxh/types';
import { BusinessError, NetworkError, UnauthorizedError } from '../errors';
import {
  getIsRefreshing,
  onTokenRefreshed,
  setIsRefreshing,
  subscribeTokenRefresh,
} from '../retry';

export interface RefreshHandler {
  refresh: () => Promise<string>;
  onFailure: () => void;
}

let refreshHandler: RefreshHandler | null = null;

export function setRefreshHandler(handler: RefreshHandler) {
  refreshHandler = handler;
}

export function responseSuccessInterceptor(response: AxiosResponse<ApiResponse<unknown>>) {
  const { data } = response;
  if (data.code !== 200) {
    throw new BusinessError(data.code, data.msg, data.data);
  }
  return data.data;
}

export function makeResponseErrorInterceptor(client: AxiosInstance) {
  return async (error: AxiosError<ApiResponse<unknown>>) => {
    if (!error.response) {
      return Promise.reject(new NetworkError());
    }

    const { status, config } = error.response;

    if (status === 401 && config && refreshHandler) {
      if (!getIsRefreshing()) {
        setIsRefreshing(true);
        try {
          const newToken = await refreshHandler.refresh();
          setIsRefreshing(false);
          onTokenRefreshed(newToken);
        } catch (err) {
          setIsRefreshing(false);
          refreshHandler.onFailure();
          return Promise.reject(new UnauthorizedError());
        }
      }

      return new Promise((resolve, reject) => {
        subscribeTokenRefresh((token) => {
          if (!config.headers) config.headers = new AxiosHeaders();
          config.headers.set('Authorization', `Bearer ${token}`);
          client.request(config).then(resolve).catch(reject);
        });
      });
    }

    if (status === 401) {
      return Promise.reject(new UnauthorizedError());
    }

    const data = error.response.data;
    if (data && typeof data.code === 'number') {
      return Promise.reject(new BusinessError(data.code, data.msg, data.data));
    }

    return Promise.reject(new NetworkError());
  };
}
```

> 需要修正 `AxiosHeaders` 导入：`import { AxiosError, AxiosInstance, AxiosResponse, AxiosHeaders } from 'axios';`

### 6. 客户端实例

`packages/api/src/client.ts`：

```ts
import axios from 'axios';
import { requestInterceptor } from './interceptors/request';
import { responseSuccessInterceptor, makeResponseErrorInterceptor } from './interceptors/response';

export const apiClient = axios.create({
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(requestInterceptor);
apiClient.interceptors.response.use(
  (response) => responseSuccessInterceptor(response) as unknown as typeof response,
  makeResponseErrorInterceptor(apiClient),
);
```

> 类型转换需要更严谨：响应拦截器的返回值类型会被 Axios 推导为 unknown，实际业务中使用时再断言。可导出泛型封装：

```ts
export async function apiGet<T>(url: string, config?: AxiosRequestConfig) {
  const result = await apiClient.get<ApiResponse<T>, unknown>(url, config);
  return result as T;
}

export async function apiPost<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
  const result = await apiClient.post<ApiResponse<T>, unknown>(url, data, config);
  return result as T;
}

export async function apiPut<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
  const result = await apiClient.put<ApiResponse<T>, unknown>(url, data, config);
  return result as T;
}

export async function apiDelete<T>(url: string, config?: AxiosRequestConfig) {
  const result = await apiClient.delete<ApiResponse<T>, unknown>(url, config);
  return result as T;
}
```

### 7. 导出入口

`packages/api/src/index.ts`：

```ts
export { apiClient, apiGet, apiPost, apiPut, apiDelete } from './client';
export { BusinessError, NetworkError, UnauthorizedError } from './errors';
export { setTokenProvider, type TokenProvider } from './interceptors/request';
export { setRefreshHandler, type RefreshHandler } from './interceptors/response';
export * from './retry';
```

### 8. 单元测试

`packages/api/src/client.test.ts`：

```ts
import { describe, it, expect, vi } from 'vitest';
import { apiClient, setTokenProvider } from './client';
import { BusinessError } from './errors';

describe('apiClient', () => {
  it('injects Authorization header when token exists', async () => {
    setTokenProvider({ getToken: () => 'test-token' });
    // 使用 MSW 或 mock adapter 验证请求头
  });
});
```

## 验收标准

1. `pnpm typecheck` 通过。
2. 单元测试覆盖：token 注入、request-id 注入、`ApiResponse` 解包、业务错误码抛出。
3. 401 刷新锁机制通过并发请求测试（至少 2 个并发 401 请求只触发 1 次刷新）。
4. 刷新失败后调用 `onFailure` 回调并跳转登录（测试通过 mock 验证回调被调用）。
5. 不直接依赖 React Router 或 window location 硬编码跳转逻辑；跳转由外部 handler 提供。
6. `apiGet` / `apiPost` / `apiPut` / `apiDelete` 泛型方法类型推断正确。

## 关联文档

- `00-全局约定与前置说明.md`
- `03-M1-共享配置与类型工具包.md`
- `06-M1-认证与权限体系.md`
- `07-M1-三端登录与基础骨架.md`
