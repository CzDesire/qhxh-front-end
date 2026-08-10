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

  // Content-Type 由 @qhxh/api request 拦截器对 FormData 自动清除并补 multipart boundary
  const result = await apiClient.post('/resource/oss/upload', form, {
    timeout: 120_000,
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
