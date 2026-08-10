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

  // FormData 必须由运行时自动带 multipart boundary；
  // 若保留默认 application/json，Spring 会报 Content-Type 'application/json' is not supported
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    const headers = config.headers;
    // Axios 1.x：setContentType(false) 阻止默认 application/json，由 XHR/fetch 补 boundary
    if (
      headers &&
      typeof (headers as { setContentType?: (v: false) => void }).setContentType === 'function'
    ) {
      (headers as { setContentType: (v: false) => void }).setContentType(false);
    }
    if (headers && typeof headers.delete === 'function') {
      headers.delete('Content-Type');
      headers.delete('content-type');
    } else if (headers) {
      delete (headers as Record<string, unknown>)['Content-Type'];
      delete (headers as Record<string, unknown>)['content-type'];
    }
  }

  return config;
}
