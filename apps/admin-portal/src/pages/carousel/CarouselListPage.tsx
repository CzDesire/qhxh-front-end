import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Badge, Button, Card, Dialog, EmptyState, Grid, Stack, Text, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import type { CarouselDto } from '@qhxh/types';
import { adminPath, useContentCrud } from '../../features/content/hooks/useContentCrud';
import { PageHeader } from '../../features/content/components/PageHeader';
import { useSignedImageUrl } from '../../features/content/hooks/useSignedImageUrl';
import { apiClient } from '../../lib/api';
import { contentPaths } from '../../routes/contentPaths';
import { heroPreviewSrc, pickLiveHero } from './liveHero';

export default function CarouselListPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [activateTarget, setActivateTarget] = useState<CarouselDto | null>(null);
  const [deleting, setDeleting] = useState<CarouselDto | null>(null);
  const { list, remove } = useContentCrud<CarouselDto>('carousels');

  const activate = useMutation({
    mutationFn: (id: number) => apiClient.put(adminPath('carousels', id, 'activate')),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'carousels'] }),
  });

  const items = list.data ?? [];
  const live = pickLiveHero(items);
  const filtered = useMemo(() => {
    const source = list.data ?? [];
    const q = search.trim().toLowerCase();
    const liveId = live?.id;
    const rows = q
      ? source.filter((item) => (item.title || '').toLowerCase().includes(q))
      : source.slice();
    return rows.sort((a, b) => {
      if (liveId && a.id === liveId) return -1;
      if (liveId && b.id === liveId) return 1;
      return b.id - a.id;
    });
  }, [list.data, live?.id, search]);

  const handleActivate = async () => {
    if (!activateTarget) return;
    await activate.mutateAsync(activateTarget.id);
    setActivateTarget(null);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    await remove.mutateAsync(deleting.id);
    setDeleting(null);
  };

  return (
    <Stack gap={5} padding={0}>
      <PageHeader
        title="Hero 图"
        description="用户端首页只展示一张。上传候选图后，点「设为生效」指定哪张上线。"
        createLabel="上传新图"
        onCreate={() => navigate(contentPaths.homeHeroNew)}
      />

      <Card padding={4}>
        <Stack gap={3}>
          <Stack direction="horizontal" justify="between" vAlign="center">
            <Text type="large">当前生效</Text>
            {live ? <Badge label="用户端首页正在使用" variant="success" /> : null}
          </Stack>
          {list.isLoading ? (
            <EmptyState title="加载中…" isCompact />
          ) : live ? (
            <Stack
              direction="horizontal"
              gap={4}
              style={{ flexWrap: 'wrap', alignItems: 'stretch' }}
            >
              <div style={{ flex: '1 1 320px', minWidth: 240, maxWidth: 480 }}>
                <HeroPreview src={heroPreviewSrc(live)} height={200} />
              </div>
              <Stack gap={2} style={{ flex: '1 1 200px', minWidth: 180 }} justify="center">
                <Text type="large">{live.title?.trim() || '未命名'}</Text>
                {live.subtitle ? <Text type="supporting">{live.subtitle}</Text> : null}
                <Stack direction="horizontal" gap={2}>
                  <Button
                    label="编辑"
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate(contentPaths.homeHeroEdit(live.id))}
                  />
                </Stack>
              </Stack>
            </Stack>
          ) : (
            <Stack gap={1}>
              <Text type="supporting">
                尚未指定生效 Hero。用户端首页会显示默认图，直到你从下方候选图点「设为生效」。
              </Text>
            </Stack>
          )}
        </Stack>
      </Card>

      <Stack gap={3}>
        <Text type="large">候选图</Text>
        <TextInput
          label="按标题搜索"
          isLabelHidden
          placeholder="按标题搜索"
          value={search}
          onChange={setSearch}
          startIcon={<Search size={16} />}
          style={{ maxWidth: 384 }}
        />

        {list.isLoading ? (
          <EmptyState title="加载中…" isCompact />
        ) : filtered.length === 0 ? (
          <EmptyState title={search ? '没有匹配的 Hero 图' : '还没有 Hero 图'} isCompact />
        ) : (
          <Grid columns={{ minWidth: 260, max: 3 }} gap={4}>
            {filtered.map((row) => {
              const isLive = live?.id === row.id;
              return (
                <Card key={row.id} padding={3}>
                  <Stack gap={3}>
                    <HeroPreview src={heroPreviewSrc(row)} height={148} />
                    <Stack gap={1}>
                      <Stack direction="horizontal" justify="between" vAlign="center" gap={2}>
                        <Text type="large">{row.title?.trim() || '未命名'}</Text>
                        <Badge
                          label={isLive ? '当前生效' : '未生效'}
                          variant={isLive ? 'success' : 'neutral'}
                        />
                      </Stack>
                      {row.subtitle ? <Text type="supporting">{row.subtitle}</Text> : null}
                    </Stack>
                    <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
                      {isLive ? null : (
                        <Button
                          label="设为生效"
                          size="sm"
                          onClick={() => setActivateTarget(row)}
                          isDisabled={activate.isPending}
                        />
                      )}
                      <Button
                        label="编辑"
                        variant="secondary"
                        size="sm"
                        onClick={() => navigate(contentPaths.homeHeroEdit(row.id))}
                      />
                      <Button
                        label="删除"
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleting(row)}
                      />
                    </Stack>
                  </Stack>
                </Card>
              );
            })}
          </Grid>
        )}
      </Stack>

      <Dialog
        isOpen={activateTarget !== null}
        onOpenChange={() => setActivateTarget(null)}
        purpose="info"
      >
        <Stack gap={4} padding={4}>
          <Stack gap={1}>
            <Text type="large">设为生效 Hero</Text>
            <Text type="supporting">
              确定将「{activateTarget?.title?.trim() || '未命名'}
              」设为用户端首页唯一生效图？其他候选图会自动取消生效。
            </Text>
          </Stack>
          <Stack direction="horizontal" gap={2} justify="end">
            <Button label="取消" variant="secondary" onClick={() => setActivateTarget(null)} />
            <Button
              label={activate.isPending ? '设置中…' : '设为生效'}
              variant="primary"
              isDisabled={activate.isPending}
              isLoading={activate.isPending}
              onClick={() => {
                void handleActivate();
              }}
            />
          </Stack>
        </Stack>
      </Dialog>

      <Dialog isOpen={deleting !== null} onOpenChange={() => setDeleting(null)} purpose="info">
        <Stack gap={4} padding={4}>
          <Stack gap={1}>
            <Text type="large">确认删除</Text>
            <Text type="supporting">
              {deleting && live?.id === deleting.id
                ? '这是当前生效的 Hero。删除后首页将使用默认图，直到你指定另一张。此操作不可撤销。'
                : '此操作不可撤销，确定要删除该条记录吗？'}
            </Text>
          </Stack>
          <Stack direction="horizontal" gap={2} justify="end">
            <Button label="取消" variant="secondary" onClick={() => setDeleting(null)} />
            <Button
              label="删除"
              variant="destructive"
              isDisabled={remove.isPending}
              isLoading={remove.isPending}
              onClick={() => {
                void handleDelete();
              }}
            />
          </Stack>
        </Stack>
      </Dialog>
    </Stack>
  );
}

function HeroPreview({ src, height }: { src?: string; height: number }) {
  const url = useSignedImageUrl(src);
  return (
    <div
      style={{
        height,
        width: '100%',
        borderRadius: 'var(--radius-element)',
        overflow: 'hidden',
        background: 'var(--color-background-secondary, #f4f4f5)',
      }}
    >
      {url ? (
        <img
          src={url}
          alt=""
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : null}
    </div>
  );
}
