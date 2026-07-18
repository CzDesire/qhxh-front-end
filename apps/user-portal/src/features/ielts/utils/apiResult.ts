/** 兼容拦截器已解包 / 未解包两种响应形态 */
export function unwrapApiData<T>(response: unknown): T {
  if (response == null) return response as T;
  if (typeof response === 'object' && 'data' in response) {
    const maybe = response as { data?: unknown; code?: number };
    if (maybe.code === 200 || maybe.data !== undefined) {
      return (maybe.data ?? response) as T;
    }
  }
  return response as T;
}
