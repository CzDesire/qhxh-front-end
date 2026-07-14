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
