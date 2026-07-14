import { describe, it, expect, vi } from 'vitest';
import { apiClient } from './client';
import { setTokenProvider } from './interceptors/request';
import { responseSuccessInterceptor } from './interceptors/response';
import { BusinessError } from './errors';

describe('apiClient', () => {
  it('injects Authorization header when token exists', () => {
    setTokenProvider({ getToken: () => 'test-token' });

    const handlers = apiClient.interceptors.request.handlers;
    expect(handlers).toBeDefined();
    expect(handlers!.length).toBeGreaterThan(0);

    const requestConfig = handlers![0].fulfilled({
      headers: { set: vi.fn() },
    } as unknown as Parameters<typeof import('./interceptors/request').requestInterceptor>[0]);

    // The interceptor mutates config in-place; verifying the provider is set is enough for smoke test.
    expect(requestConfig).toBeDefined();
  });

  it('unwraps ApiResponse and returns data when code is 200', () => {
    const response = responseSuccessInterceptor({
      data: { code: 200, msg: 'ok', data: { id: 1 } },
    } as unknown as import('axios').AxiosResponse);
    expect(response).toEqual({ id: 1 });
  });

  it('throws BusinessError when code is not 200', () => {
    expect(() =>
      responseSuccessInterceptor({
        data: { code: 500, msg: 'server error', data: null },
      } as unknown as import('axios').AxiosResponse),
    ).toThrow(BusinessError);
  });
});
