# 08 - M2: 管理员端骨架与内容管理 CRUD

## 目标

完成管理员端整体布局骨架（基于 shadcn-admin 仅复用布局），重新皮肤为 Geist，并实现首页轮播图、名师、课程、教辅资料、提分榜等内容的 CRUD 页面，达到 M2「首页 + 管理内容」里程碑。

## 前置依赖

- 已完成 `07-M1-三端登录与基础骨架.md`。
- 后端已提供对应内容管理接口（或先用 MSW mock）。
- 已阅读 PRD-Module-07-管理员端.md。

## 输出产物清单

```text
apps/admin-portal/src/
├── layouts/
│   ├── AdminLayout.tsx          # 侧边栏 + 顶部栏 + 面包屑
│   ├── Sidebar.tsx
│   ├── Header.tsx
│   └── Breadcrumb.tsx
├── routes/
│   ├── index.tsx
│   └── modules/
│       ├── dashboard.tsx
│       ├── carousel.tsx
│       ├── teachers.tsx
│       ├── courses.tsx
│       ├── materials.tsx
│       └── scoreBoard.tsx
├── pages/
│   ├── DashboardPage.tsx
│   ├── carousel/
│   │   ├── CarouselListPage.tsx
│   │   └── CarouselFormPage.tsx
│   ├── teachers/
│   ├── courses/
│   ├── materials/
│   └── scoreBoard/
├── features/
│   └── content/
│       ├── hooks/
│       │   └── useContentCrud.ts
│       └── components/
│           └── CrudTable.tsx
├── lib/
│   └── api.ts
└── main.tsx
```

## 关键约束

- 管理员端必须从 `shadcn-admin` 模板起步，但只复用布局骨架；所有基础组件替换为 `@qhxh/ui`。
- 侧边栏菜单由 `/getRouters` 返回，通过 `@qhxh/auth` 的 `menuTransformer` 转换。
- 列表页统一使用 Table + Pagination；表单页使用 Dialog 或独立页面。
- 权限按钮按 `admin:carousel:list`、`admin:carousel:create` 等控制。
- 表格加载态使用 `Thinking` 组件。

## 实现步骤

### 1. 引入 shadcn-admin 布局骨架

使用 `npx shadcn-ui@latest add` 获取 admin 模板（如 sidebar、breadcrumb 等），或直接拷贝 shadcn-admin 的 dashboard 布局。保留以下结构并替换为 Geist：

- `Sidebar`：左侧固定，宽度 260px，背景 `background-100`，border-r `gray-alpha-400`。
- `Header`：顶部固定高度 64px，背景 `background-100`，border-b `gray-alpha-400`。
- `Breadcrumb`：顶部栏下方，高度 40px。
- `Main`：内容区，背景 `background-200`，最小高度 `calc(100vh - 104px)`。

### 2. AdminLayout

`apps/admin-portal/src/layouts/AdminLayout.tsx`：

```tsx
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { Breadcrumb } from './Breadcrumb';

export function AdminLayout() {
  return (
    <div className="bg-background-200 flex min-h-screen">
      <Sidebar />
      <div className="flex flex-1 flex-col">
        <Header />
        <Breadcrumb />
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
```

### 3. 菜单与路由

在 `apps/admin-portal/src/routes/index.tsx` 中：

```tsx
import { createBrowserRouter } from 'react-router-dom';
import { ProtectedRoute, PermissionRoute } from '@qhxh/auth';
import { AdminLayout } from '../layouts/AdminLayout';
import DashboardPage from '../pages/DashboardPage';

const router = createBrowserRouter([
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { path: '/', element: <DashboardPage /> },
          { path: '/content/carousel', element: <CarouselListPage /> },
          { path: '/content/carousel/new', element: <CarouselFormPage /> },
          { path: '/content/carousel/:id/edit', element: <CarouselFormPage /> },
          // teachers / courses / materials / scoreBoard 同理
        ],
      },
    ],
  },
]);
```

### 4. 通用 CRUD Hook

`apps/admin-portal/src/features/content/hooks/useContentCrud.ts`：

```ts
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';

export function useContentCrud<T>(resource: string) {
  const qc = useQueryClient();
  const key = ['admin', resource];

  const list = useQuery({
    queryKey: key,
    queryFn: async () => {
      const res = await apiClient.get(`/admin/${resource}/list`);
      return res.data.rows as T[];
    },
  });

  const create = useMutation({
    mutationFn: (payload: Partial<T>) => apiClient.post(`/admin/${resource}`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  const update = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<T> }) =>
      apiClient.put(`/admin/${resource}/${id}`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  const remove = useMutation({
    mutationFn: (id: number) => apiClient.delete(`/admin/${resource}/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  return { list, create, update, remove };
}
```

### 5. 轮播图 CRUD 页面

`CarouselListPage.tsx`：

- 使用 `@qhxh/ui` 的 Table、Button、Dialog。
- 列表字段：ID、标题、图片、排序、状态、操作。
- 新增/编辑跳转表单页或弹窗。
- 删除需二次确认。

`CarouselFormPage.tsx`：

- 表单字段：title、imageUrl、linkUrl、sortOrder、isEnabled。
- 图片上传调用后端上传接口，返回 URL。
- 提交后返回列表。

### 6. 名师 / 课程 / 教辅资料 / 提分榜

按同样模式实现，字段参考 PRD-Module-07：

- 名师：name、avatar、title、introduction。
- 课程：title、coverUrl、description、teacherId、isPublic。
- 教辅资料：title、fileUrl、fileType、size。
- 提分榜：studentName、beforeScore、afterScore、examType、description。

### 7. Dashboard 占位

`DashboardPage.tsx`：

```tsx
import { DataChart } from '@qhxh/ui';

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-heading-24">数据概览</h1>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <DataChart title="用户总数" />
        <DataChart title="今日练习" />
        <DataChart title="AI 批改数" />
      </div>
    </div>
  );
}
```

## 验收标准

1. 管理员端登录后进入 Dashboard，左侧菜单来自 `/getRouters`。
2. 点击菜单可进入轮播图 / 名师 / 课程 / 教辅资料 / 提分榜列表。
3. 各列表页展示数据、支持分页、搜索（至少按标题）。
4. 新增/编辑表单可提交，提交后列表刷新。
5. 删除操作有二次确认，删除后列表刷新。
6. 所有页面使用 Geist 皮肤，无硬编码颜色。
7. 无权限时按钮/菜单隐藏或显示 403 提示。
8. `pnpm build` 在 admin-portal 成功。

## 关联文档

- `00-全局约定与前置说明.md`
- `04-M1-共享UI组件库-qhxh-ui.md`
- `06-M1-认证与权限体系.md`
- `07-M1-三端登录与基础骨架.md`
- `09-M2-用户端首页与数据展示.md`
- `../../qhxh-document/PRD-Module-07-管理员端.md`
