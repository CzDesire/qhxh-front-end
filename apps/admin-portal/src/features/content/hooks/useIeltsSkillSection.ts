import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
import { adminPath } from './useContentCrud';

/** 非听力三科：reading(passage 1–3) / writing(task 1–2) / speaking(part 1–3) */
export type IeltsSkillSectionSkill = 'reading' | 'writing' | 'speaking';

const MAX_SECTION: Record<IeltsSkillSectionSkill, number> = {
  reading: 3,
  writing: 2,
  speaking: 3,
};

export function skillSectionKey(setId?: number, skill?: IeltsSkillSectionSkill, n?: number) {
  return ['admin', 'ielts-sets', setId, skill, n] as const;
}

/**
 * GET/PUT /api/v1/admin/ielts-sets/{id}/{skill}/{n}，返回结构仿 listening：
 * { setId, setNo, part/passage/task, exists, sectionId, title, ...扁平 content 键, questions[] }。
 */
export function useIeltsSkillSection<T>(
  setId?: number,
  skill?: IeltsSkillSectionSkill,
  n?: number,
) {
  const qc = useQueryClient();
  const enabled = Boolean(setId && skill && n && n >= 1 && n <= (skill ? MAX_SECTION[skill] : 0));

  const query = useQuery({
    queryKey: skillSectionKey(setId, skill, n),
    enabled,
    queryFn: async () => {
      const res = await apiClient.get(adminPath('ielts-sets', setId!, skill!, n!));
      return res as unknown as T;
    },
  });

  const save = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await apiClient.put(adminPath('ielts-sets', setId!, skill!, n!), payload);
      return res as unknown as T;
    },
    onSuccess: (data) => {
      qc.setQueryData(skillSectionKey(setId, skill, n), data);
      void qc.invalidateQueries({ queryKey: ['admin', 'ielts-sets'] });
    },
  });

  return { query, save };
}
