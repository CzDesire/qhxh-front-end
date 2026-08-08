import { apiClient } from '../../../lib/api';

export type OssUploadResult = {
  url: string;
  fileName?: string;
  ossId?: string;
};

/**
 * 上传文件到后端 OSS（`POST /resource/oss/upload`）。
 * 拦截器已 unwrap `R.data`，直接返回 `{ url, fileName, ossId }`。
 */
export async function uploadOssFile(file: File): Promise<OssUploadResult> {
  const form = new FormData();
  form.append('file', file);

  // 默认 apiClient 带 application/json；FormData 必须让浏览器自动带 boundary
  const result = await apiClient.post('/resource/oss/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120_000,
    transformRequest: [
      (data, headers) => {
        if (data instanceof FormData && headers) {
          // AxiosHeaders / plain object 均兼容
          if (typeof (headers as { delete?: (k: string) => void }).delete === 'function') {
            (headers as { delete: (k: string) => void }).delete('Content-Type');
          } else {
            delete (headers as Record<string, unknown>)['Content-Type'];
          }
        }
        return data;
      },
    ],
  });

  const data = result as OssUploadResult | { data?: OssUploadResult };
  if (data && typeof data === 'object' && 'url' in data && typeof data.url === 'string') {
    return data as OssUploadResult;
  }
  if (data && typeof data === 'object' && 'data' in data && data.data?.url) {
    return data.data;
  }
  throw new Error('上传成功但未返回文件地址');
}
