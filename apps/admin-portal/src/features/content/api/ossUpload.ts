import { apiClient } from '../../../lib/api';

export type OssUploadResult = {
  /** 稳定引用（无签名 query），可入库；私有桶直链会 403，预览请用 getOssSignedUrl / download */
  url: string;
  fileName?: string;
  ossId?: string;
};

/**
 * 去掉预签名 query / fragment，得到可入库的稳定 OSS 引用。
 * 上传接口返回的 url 常带 X-Amz-Expires=120，存签名 URL 会导致几分钟后预览失败。
 */
export function isRemoteOssUrl(url?: string | null): boolean {
  if (!url) return false;
  const t = url.trim();
  if (!t || t.startsWith('/') || t.startsWith('blob:') || t.startsWith('data:')) return false;
  try {
    const host = new URL(t).host.toLowerCase();
    return (
      host.includes('aliyuncs.com') || host.includes('.oss-') || host.includes('amazonaws.com')
    );
  } catch {
    return false;
  }
}

export function toStableOssUrl(url: string): string {
  if (!url) return url;
  try {
    const u = new URL(url);
    u.search = '';
    u.hash = '';
    return u.toString();
  } catch {
    return url.split('?')[0].split('#')[0];
  }
}

/** 按体积估算超时：保底 2 分钟，上限 15 分钟（约按 32KB/s 最慢链路）。 */
export function uploadTimeoutMs(fileSizeBytes: number): number {
  const size = Number.isFinite(fileSizeBytes) ? Math.max(0, fileSizeBytes) : 0;
  const estimated = Math.ceil(size / (32 * 1024)) * 1000;
  return Math.min(15 * 60_000, Math.max(120_000, estimated));
}

export type UploadOssFileOptions = {
  onProgress?: (percent: number) => void;
  timeout?: number;
};

/**
 * 上传文件到后端 OSS（`POST /resource/oss/upload`）。
 * 拦截器已 unwrap `R.data`，直接返回 `{ url, fileName, ossId }`。
 * 返回的 url 已剥离签名参数（稳定引用）。
 */
export async function uploadOssFile(
  file: File,
  options?: UploadOssFileOptions,
): Promise<OssUploadResult> {
  const form = new FormData();
  form.append('file', file);

  // Content-Type 由 @qhxh/api request 拦截器对 FormData 自动清除并补 multipart boundary
  const result = await apiClient.post('/resource/oss/upload', form, {
    timeout: options?.timeout ?? uploadTimeoutMs(file.size),
    onUploadProgress: (evt) => {
      if (!options?.onProgress) return;
      const total = evt.total || file.size;
      if (!total) return;
      options.onProgress(Math.max(0, Math.min(100, Math.round((evt.loaded / total) * 100))));
    },
  });

  const data = result as OssUploadResult | { data?: OssUploadResult };
  let raw: OssUploadResult | undefined;
  if (data && typeof data === 'object' && 'url' in data && typeof data.url === 'string') {
    raw = data as OssUploadResult;
  } else if (data && typeof data === 'object' && 'data' in data && data.data?.url) {
    raw = data.data;
  }
  if (!raw?.url) {
    throw new Error('上传成功但未返回文件地址');
  }
  return {
    ...raw,
    url: toStableOssUrl(raw.url),
  };
}

/**
 * 按 ossId 拉取新鲜预签名 URL（私有桶预览/下载用，约 120s 有效）。
 */
export async function getOssSignedUrl(ossId: string | number): Promise<string> {
  const res = await apiClient.get(`/resource/oss/listByIds/${ossId}`);
  const list = Array.isArray(res) ? res : ((res as { data?: { url?: string }[] })?.data ?? []);
  const first = (list as { url?: string }[])[0];
  if (!first?.url) {
    throw new Error('无法获取文件预览地址');
  }
  return first.url;
}

export async function signOssUrl(url: string, ttlSeconds = 3600): Promise<string> {
  return signStableUrl(url, ttlSeconds);
}

async function signStableUrl(url: string, ttlSeconds = 3600): Promise<string> {
  const res = await apiClient.post('/api/v1/admin/oss/sign-url', {
    url: toStableOssUrl(url),
    ttlSeconds,
  });
  const signed = (res as { url?: string })?.url || (res as { data?: { url?: string } })?.data?.url;
  if (!signed) throw new Error('签名失败');
  return signed;
}

/**
 * 打开 OSS 文件预览：优先 ossId 重新签名；失败则对稳定 URL 调管理端签名接口。
 */
export async function openOssPreview(opts: {
  ossId?: string | number | null;
  url?: string | null;
}): Promise<void> {
  const { ossId, url } = opts;
  let lastErr: unknown;

  if (ossId != null && String(ossId).trim() !== '') {
    try {
      const signed = await getOssSignedUrl(ossId);
      window.open(signed, '_blank', 'noopener,noreferrer');
      return;
    } catch (e) {
      lastErr = e;
      // 无 system:oss:query 权限时回退 sign-url
    }
  }

  if (url && /^https?:\/\//i.test(url)) {
    try {
      const signed = await signStableUrl(url, 3600);
      window.open(signed, '_blank', 'noopener,noreferrer');
      return;
    } catch (e) {
      lastErr = e;
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error('无可用的文件地址');
}
