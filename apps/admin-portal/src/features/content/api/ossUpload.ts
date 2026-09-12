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

/** 单文件上限 5GiB，与后端 OssMultipartSupport.MAX_FILE_SIZE 对齐。 */
export const OSS_MAX_FILE_BYTES = 5 * 1024 * 1024 * 1024;

/** 超过此体积走浏览器分片直传，避免经后端 500MB multipart。 */
export const OSS_MULTIPART_THRESHOLD_BYTES = 32 * 1024 * 1024;

const SIGN_BATCH = 32;
const PUT_CONCURRENCY = 4;
const PUT_RETRIES = 3;

/** 按体积估算超时：保底 2 分钟，上限 15 分钟（约按 32KB/s 最慢链路）。仅用于后端代理上传。 */
export function uploadTimeoutMs(fileSizeBytes: number): number {
  const size = Number.isFinite(fileSizeBytes) ? Math.max(0, fileSizeBytes) : 0;
  const estimated = Math.ceil(size / (32 * 1024)) * 1000;
  return Math.min(15 * 60_000, Math.max(120_000, estimated));
}

export function shouldUseMultipart(fileSizeBytes: number): boolean {
  return fileSizeBytes > OSS_MULTIPART_THRESHOLD_BYTES;
}

export type UploadOssFileOptions = {
  onProgress?: (percent: number) => void;
  timeout?: number;
};

/**
 * 上传文件到 OSS。
 * 小文件走 `POST /resource/oss/upload`；超过 32MB 走分片直传（单文件最大 5GB）。
 * 拦截器已 unwrap `R.data`，返回的 url 已剥离签名参数（稳定引用）。
 */
export async function uploadOssFile(
  file: File,
  options?: UploadOssFileOptions,
): Promise<OssUploadResult> {
  if (shouldUseMultipart(file.size)) {
    return uploadOssFileMultipart(file, options);
  }
  return uploadOssFileProxy(file, options);
}

async function uploadOssFileProxy(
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

  return unwrapUploadResult(result);
}

type MultipartInit = {
  uploadId: string;
  objectKey: string;
  partSize: number;
  partCount: number;
};

type SignedPart = { partNumber: number; url: string };

async function uploadOssFileMultipart(
  file: File,
  options?: UploadOssFileOptions,
): Promise<OssUploadResult> {
  const init = (await apiClient.post('/resource/oss/multipart/init', {
    fileName: file.name,
    contentType: file.type || 'application/octet-stream',
    fileSize: file.size,
  })) as MultipartInit;
  if (!init?.uploadId || !init.partSize || !init.partCount) {
    throw new Error('初始化分片上传失败');
  }

  const { uploadId, partSize, partCount } = init;
  let uploadedBytes = 0;
  const etags: { partNumber: number; etag: string }[] = new Array(partCount);

  try {
    for (let startPart = 1; startPart <= partCount; startPart += SIGN_BATCH) {
      const endPart = Math.min(partCount, startPart + SIGN_BATCH - 1);
      const partNumbers = Array.from({ length: endPart - startPart + 1 }, (_, i) => startPart + i);
      const signedRaw = await apiClient.post('/resource/oss/multipart/sign-parts', {
        uploadId,
        partNumbers,
      });
      const signedList = normalizeSignedParts(signedRaw);
      const urlByPart = new Map(signedList.map((p) => [p.partNumber, p.url]));

      await mapPool(partNumbers, PUT_CONCURRENCY, async (partNumber) => {
        const url = urlByPart.get(partNumber);
        if (!url) throw new Error(`缺少分片 ${partNumber} 的上传地址`);
        const from = (partNumber - 1) * partSize;
        const to = Math.min(from + partSize, file.size);
        const blob = file.slice(from, to);
        const etag = await putPartWithRetry(url, blob);
        etags[partNumber - 1] = { partNumber, etag };
        uploadedBytes += blob.size;
        options?.onProgress?.(
          Math.max(0, Math.min(100, Math.round((uploadedBytes / file.size) * 100))),
        );
      });
    }

    const result = await apiClient.post(
      '/resource/oss/multipart/complete',
      { uploadId, parts: etags },
      { timeout: 120_000 },
    );
    return unwrapUploadResult(result);
  } catch (err) {
    try {
      await apiClient.post('/resource/oss/multipart/abort', { uploadId }, { timeout: 30_000 });
    } catch {
      // 中止失败不影响把原始错误抛给调用方
    }
    throw err;
  }
}

function normalizeSignedParts(raw: unknown): SignedPart[] {
  if (Array.isArray(raw)) return raw as SignedPart[];
  if (raw && typeof raw === 'object' && Array.isArray((raw as { parts?: unknown }).parts)) {
    return (raw as { parts: SignedPart[] }).parts;
  }
  throw new Error('签发分片地址失败');
}

function unwrapUploadResult(result: unknown): OssUploadResult {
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

async function putPartWithRetry(url: string, blob: Blob): Promise<string> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= PUT_RETRIES; attempt++) {
    try {
      return await putPart(url, blob);
    } catch (e) {
      lastErr = e;
      if (attempt < PUT_RETRIES) {
        await sleep(400 * attempt);
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('分片上传失败');
}

async function putPart(url: string, blob: Blob): Promise<string> {
  const res = await fetch(url, {
    method: 'PUT',
    body: blob,
    mode: 'cors',
    credentials: 'omit',
  });
  if (!res.ok) {
    throw new Error(`分片上传失败 HTTP ${res.status}`);
  }
  const etag = res.headers.get('ETag') || res.headers.get('etag');
  if (!etag) {
    throw new Error('分片上传未返回 ETag，请检查 OSS CORS 是否暴露 ETag');
  }
  return etag;
}

async function mapPool<T>(items: T[], concurrency: number, fn: (item: T) => Promise<void>) {
  let i = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (i < items.length) {
      const idx = i;
      i += 1;
      await fn(items[idx]);
    }
  });
  await Promise.all(workers);
}

function sleep(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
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
