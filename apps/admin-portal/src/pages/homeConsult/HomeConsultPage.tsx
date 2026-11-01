import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPut } from '@qhxh/api';
import { Button, Card, Grid, Stack, Text, TextArea, TextInput, Thinking } from '@qhxh/ui';
import type { ConsultDto } from '@qhxh/types';
import { ImageUploadField } from '../../features/content/components/ImageUploadField';
import { PageHeader } from '../../features/content/components/PageHeader';

const ENDPOINT = '/api/v1/admin/landing-consult';

/** 与后端缺省文案保持一致：首次进入或未配置时给运营一个可直接保存的起点。 */
const DEFAULTS: ConsultDto = {
  title: '扫码添加顾问微信',
  description:
    '长按识别二维码添加顾问微信，备注「年级 + 目标方向」，顾问会在 1 个工作日内与你联系。',
  qrImageUrl: '',
  wechatId: '',
};

/** 后端返回 `yyyy-MM-dd HH:mm:ss`，部分浏览器不接受这种写法。 */
function formatUpdatedAt(value: string): string {
  const date = new Date(value.includes('T') ? value : value.replace(' ', 'T'));
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export default function HomeConsultPage() {
  const qc = useQueryClient();
  const [values, setValues] = useState<ConsultDto>(DEFAULTS);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const detail = useQuery({
    queryKey: ['admin', 'landing-consult'],
    queryFn: () => apiGet<ConsultDto>(ENDPOINT),
  });

  useEffect(() => {
    if (!detail.data) return;
    const d = detail.data;
    setValues({
      title: d.title || DEFAULTS.title,
      description: d.description || DEFAULTS.description,
      // 私有桶：回填稳定引用，避免把带签名的临时地址写回库
      qrImageUrl: d.qrImageUrlStable || d.qrImageUrl || '',
      wechatId: d.wechatId || '',
    });
  }, [detail.data]);

  const save = useMutation({
    mutationFn: (payload: ConsultDto) => apiPut<ConsultDto>(ENDPOINT, payload),
    onSuccess: (data) => {
      setValues((prev) => ({
        ...prev,
        // 保存后回显服务端稳定引用；清空二维码时保持为空，不回退旧图
        qrImageUrl: data?.qrImageUrlStable ?? data?.qrImageUrl ?? prev.qrImageUrl,
      }));
      setMessage('已保存。用户端刷新 /hero 页面后即可看到新二维码。');
      setIsError(false);
      qc.invalidateQueries({ queryKey: ['admin', 'landing-consult'] });
    },
    onError: (err: Error) => {
      setMessage(err.message || '保存失败，请重试');
      setIsError(true);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    save.mutate({
      title: values.title.trim(),
      description: values.description.trim(),
      qrImageUrl: values.qrImageUrl,
      wechatId: values.wechatId.trim(),
    });
  };

  if (detail.isLoading) return <Thinking variant="page" />;

  if (detail.isError) {
    const err = detail.error as Error | null;
    return (
      <Stack gap={4} padding={0}>
        <PageHeader
          title="预约咨询"
          description="用户端 /hero 页面最下方「预约咨询」按钮点开的弹窗：微信二维码 + 加微信文案。"
        />
        <Card padding={5}>
          <Stack gap={3}>
            <Text type="large">读取配置失败</Text>
            <Text type="supporting">
              {err?.message || '请确认后端已加载最新版本（GET /api/v1/admin/landing-consult）。'}
            </Text>
            <Button label="重试" variant="secondary" onClick={() => void detail.refetch()} />
          </Stack>
        </Card>
      </Stack>
    );
  }

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="预约咨询"
        description="用户端 /hero 页面最下方「预约咨询」按钮点开的弹窗：微信二维码 + 加微信文案。"
      />

      <Card padding={5}>
        <form onSubmit={handleSubmit}>
          <Stack gap={5}>
            <Grid columns={2} gap={5} style={{ alignItems: 'start' }}>
              <Stack gap={3}>
                <Stack gap={1}>
                  <Text type="large">微信二维码</Text>
                  <Text type="supporting">
                    上传顾问的个人微信或企业微信「加好友」二维码，用户扫码即可添加。
                  </Text>
                </Stack>
                <ImageUploadField
                  label="二维码图片"
                  value={values.qrImageUrl}
                  onChange={(url) => setValues((prev) => ({ ...prev, qrImageUrl: url }))}
                  variant="square"
                  hint="请上传正方形图片（建议 ≥ 600×600），保证二维码边缘留白，避免加上边框后无法识别。"
                />
                <TextInput
                  label="顾问微信号（可选）"
                  value={values.wechatId}
                  onChange={(v) => setValues((prev) => ({ ...prev, wechatId: v }))}
                  placeholder="填写后弹窗会展示，可一键复制"
                />
              </Stack>

              <Stack gap={4}>
                <Stack gap={1}>
                  <Text type="large">弹窗文案</Text>
                  <Text type="supporting">告诉用户扫码后能获得什么、添加时备注什么。</Text>
                </Stack>
                <TextInput
                  label="标题"
                  value={values.title}
                  onChange={(v) => setValues((prev) => ({ ...prev, title: v }))}
                  placeholder="如：扫码添加顾问微信"
                />
                <TextArea
                  label="说明文案"
                  value={values.description}
                  onChange={(v) => setValues((prev) => ({ ...prev, description: v }))}
                  placeholder="如：长按识别二维码添加顾问微信，备注「年级 + 目标方向」，顾问会在 1 个工作日内与你联系。"
                />
                <Text type="supporting">
                  弹窗固定展示「长按识别 / 微信扫一扫」提示；二维码为空时会显示待上传占位。
                </Text>
              </Stack>
            </Grid>

            <Stack direction="horizontal" gap={3} vAlign="center" justify="between">
              <Stack gap={1}>
                {message ? (
                  <Text type="supporting" style={{ color: isError ? '#fc0035' : '#28a948' }}>
                    {message}
                  </Text>
                ) : (
                  <Text type="supporting">
                    {detail.data?.updatedAt
                      ? `上次更新：${formatUpdatedAt(detail.data.updatedAt)}`
                      : '尚未保存过'}
                  </Text>
                )}
              </Stack>
              <Button
                type="submit"
                label={save.isPending ? '保存中…' : '保存'}
                isDisabled={save.isPending}
                isLoading={save.isPending}
              />
            </Stack>
          </Stack>
        </form>
      </Card>
    </Stack>
  );
}
