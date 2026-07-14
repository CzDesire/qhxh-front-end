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
