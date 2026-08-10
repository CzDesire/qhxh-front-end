import { AxiosError, AxiosHeaders, AxiosInstance, AxiosResponse } from 'axios';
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

/**
 * Success-body interceptor: unwrap `data` when code===200.
 * Business code 403 with 付费会员 message is preserved for UnlockDialog at pages
 * (do not rewrite msg to a generic error).
 */
export function responseSuccessInterceptor(response: AxiosResponse<ApiResponse<unknown>>) {
  const { data } = response;
  if (data.code !== 200) {
    // 部分接口 HTTP 200 但 body.code=401（如 Sa-Token 未登录 / demo token 无效）
    if (data.code === 401) {
      if (refreshHandler) {
        try {
          refreshHandler.onFailure();
        } catch {
          // ignore redirect side-effects in non-browser
        }
      }
      throw new UnauthorizedError(data.msg || '认证失败，无法访问系统资源');
    }
    const msg = preservePaidMembershipMessage(data.code, data.msg);
    throw new BusinessError(data.code, msg, data.data);
  }
  return data.data;
}

/** Keep server copy when 403 mentions 付费会员; otherwise pass through. */
function preservePaidMembershipMessage(code: number, msg: string | undefined): string {
  if (code === 403 && msg && msg.includes('付费会员')) {
    return msg;
  }
  return msg ?? '请求失败';
}

export function makeResponseErrorInterceptor(client: AxiosInstance) {
  return async (error: AxiosError<ApiResponse<unknown>>) => {
    if (!error.response) {
      // 区分超时 / 取消 / 真断网，避免一律显示「网络异常」
      const code = error.code;
      const msg = (error.message || '').toLowerCase();
      if (code === 'ECONNABORTED' || msg.includes('timeout')) {
        return Promise.reject(
          new NetworkError('请求超时，请稍后重试或改用较小文件 / 粘贴文本解析'),
        );
      }
      if (code === 'ERR_CANCELED' || msg.includes('canceled') || msg.includes('cancelled')) {
        return Promise.reject(new NetworkError('请求已取消'));
      }
      if (code === 'ERR_NETWORK') {
        return Promise.reject(
          new NetworkError('网络异常（无法连接服务器）。请确认后端已启动、API 地址与跨域配置正确'),
        );
      }
      return Promise.reject(new NetworkError(error.message || '网络异常，请检查网络连接'));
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
      const msg = preservePaidMembershipMessage(data.code, data.msg);
      return Promise.reject(new BusinessError(data.code, msg, data.data));
    }

    // HTTP 403 without R body: still surface paid-gate style message if present
    if (status === 403) {
      const rawMsg =
        data && typeof data === 'object' && 'msg' in data
          ? String((data as { msg?: string }).msg ?? '')
          : '';
      const msg =
        rawMsg && rawMsg.includes('付费会员') ? rawMsg : rawMsg || '需要付费会员解锁该功能';
      return Promise.reject(new BusinessError(403, msg, data));
    }

    return Promise.reject(new NetworkError());
  };
}
