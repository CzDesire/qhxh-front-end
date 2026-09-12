import type { JijingFolderTreeNode, JijingNode, JijingNodeList, JijingPreview } from '@qhxh/types';
import { apiClient } from '../../lib/api';
import { adminPath } from '../../features/content/hooks/useContentCrud';

function unwrap<T>(res: unknown): T {
  if (res && typeof res === 'object' && 'data' in res) {
    const maybe = res as { data?: T; code?: number };
    if (maybe.code === 200 || maybe.data !== undefined) {
      return (maybe.data ?? res) as T;
    }
  }
  return res as T;
}

export function fetchJijingTree() {
  return apiClient.get(adminPath('jijing', 'tree')).then((r) => unwrap<JijingFolderTreeNode[]>(r));
}

export function fetchJijingNodes(parentId = 0) {
  return apiClient
    .get(adminPath('jijing', 'nodes'), { params: { parentId } })
    .then((r) => unwrap<JijingNodeList>(r));
}

export function searchJijingNodes(q: string) {
  return apiClient
    .get(adminPath('jijing', 'nodes'), { params: { q } })
    .then((r) => unwrap<JijingNodeList>(r));
}

export function fetchJijingPreview(id: number) {
  return apiClient
    .get(adminPath('jijing', 'nodes', id, 'preview'))
    .then((r) => unwrap<JijingPreview>(r));
}

export function createJijingFolder(parentId: number, name: string) {
  return apiClient
    .post(adminPath('jijing', 'folders'), { parentId, name })
    .then((r) => unwrap<JijingNode>(r));
}

export function createJijingFile(payload: {
  parentId: number;
  name: string;
  ossId?: string | number;
  fileUrl: string;
  fileSize?: number;
  mimeType?: string;
  ext?: string;
}) {
  return apiClient.post(adminPath('jijing', 'files'), payload).then((r) => unwrap<JijingNode>(r));
}

export function renameJijingNode(id: number, name: string) {
  return apiClient
    .put(adminPath('jijing', 'nodes', id), { name })
    .then((r) => unwrap<JijingNode>(r));
}

export function moveJijingNode(id: number, parentId: number) {
  return apiClient
    .put(adminPath('jijing', 'nodes', id, 'move'), { parentId })
    .then((r) => unwrap<JijingNode>(r));
}

export function deleteJijingNode(id: number) {
  return apiClient.delete(adminPath('jijing', 'nodes', id));
}
