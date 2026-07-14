import axios, { AxiosRequestConfig } from 'axios';
import { ApiResponse } from '@qhxh/types';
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
