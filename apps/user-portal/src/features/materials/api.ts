import { apiClient } from '../../lib/api';

export interface MaterialApiItem {
  id: number;
  title: string;
  category?: string | null;
  fileUrl?: string | null;
  fileSize?: number | null;
  needPaid?: number;
  description?: string | null;
  sortOrder?: number;
  status?: string;
}

export interface MaterialPreview {
  id: number;
  title: string;
  type: 'video' | 'pdf' | 'other';
  previewable: boolean;
  previewUrl?: string | null;
  expiresIn: number;
  fileSize?: number | null;
  needPaid?: number;
}

export interface MaterialDownload {
  fileUrl: string;
  title: string;
  expiresIn: number;
}

function unwrap<T>(response: unknown): T {
  if (response && typeof response === 'object' && 'data' in (response as object)) {
    const r = response as { data?: T };
    return (r.data ?? response) as T;
  }
  return response as T;
}

export async function fetchMaterials(pageNum = 1, pageSize = 50): Promise<MaterialApiItem[]> {
  const response = await apiClient.get('/api/v1/materials', { params: { pageNum, pageSize } });
  const payload = unwrap<{ rows?: MaterialApiItem[] } | MaterialApiItem[]>(response);
  if (Array.isArray(payload)) return payload;
  return payload?.rows ?? [];
}

export async function fetchMaterialPreview(id: string | number): Promise<MaterialPreview> {
  const response = await apiClient.get(`/api/v1/materials/${id}/preview`);
  return unwrap<MaterialPreview>(response);
}

export async function fetchMaterialDownload(id: string | number): Promise<MaterialDownload> {
  const response = await apiClient.get(`/api/v1/materials/${id}/download`);
  return unwrap<MaterialDownload>(response);
}
