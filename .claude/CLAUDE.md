# CLAUDE.md

Project-specific guidance for AI coding agents working on the **启汇曦和 (QHXH)** frontend monorepo.

This project uses **Astryx** (Meta's open-source, agent-ready React design system) as its shared component foundation. The previous shadcn/ui + Tailwind CSS setup has been fully replaced; all new UI work must use Astryx components and Geist tokens through `@qhxh/ui`. Do not reintroduce Tailwind CSS or shadcn/ui primitives.

---

## Astryx in this monorepo

- **Installed packages** (root `package.json`):
  - `@astryxdesign/core@^0.1.4` — components, theme system, utilities
  - `@astryxdesign/theme-neutral@^0.1.4` — default neutral theme
  - `@astryxdesign/cli@^0.1.4` — CLI for discovery, scaffolding, theming
- **Package manager:** `pnpm@9.15.0`
- **CLI prefix in this repo:** `pnpm exec astryx <cmd>` (aliased as `astryx ...` below).
- If a script shortcut is preferred, add to root `package.json`:
  ```json
  "astryx": "pnpm exec astryx"
  ```
  and run `pnpm astryx <cmd>`.

### Official resources

- Docs: https://astryx.atmeta.com/docs/getting-started
- GitHub: https://github.com/facebook/astryx
- Blog / how it works: https://astryx.atmeta.com/blog/how-astryx-works

---

## Required setup for every portal

Astryx components will render unstyled unless the theme CSS is imported. Each portal entry must import the Astryx reset + theme CSS **before** any app CSS.

### 1. Add Astryx CSS imports

In each portal's `src/main.tsx` (or `src/main.jsx`):

```tsx
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
// Optional: import a pre-built theme; if using Theme provider, import the theme module instead.
import '@astryxdesign/theme-neutral';
```

Example for `apps/admin-portal/src/main.tsx`:

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { configureApiAuth } from '@qhxh/auth';
import { App } from './App';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import '@astryxdesign/theme-neutral';
import './index.css';

configureApiAuth();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
```

### 2. Wrap the app with Astryx Theme (recommended)

If you need runtime theme switching or strict StyleX-style token scoping, wrap the router in `<Theme>`:

```tsx
// apps/admin-portal/src/App.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Theme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';
import { AppRouter } from './routes';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 5 * 60 * 1000, refetchOnWindowFocus: false },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Theme theme={neutralTheme}>
        <AppRouter />
      </Theme>
    </QueryClientProvider>
  );
}
```

> Choose **one** approach per portal: CSS-only imports (simpler) or `<Theme>` wrapper (runtime theming). Do not mix both in the same app.

### 3. Verify the CLI works

```bash
pnpm exec astryx component --list
pnpm exec astryx docs tokens
```

If these fail, ensure dependencies are installed:

```bash
pnpm install
```

---

## Migration status

The migration from shadcn/ui + Tailwind CSS to Astryx is **complete**.

- `packages/ui` is now a thin Astryx wrapper layer: it re-exports Astryx primitives and provides domain-specific components (`Thinking`, `AudioPlayer`, `PDFViewer`, charts, etc.) styled with Geist tokens.
- All shadcn/ui components in `packages/ui/src/components/ui/` have been deleted.
- Tailwind CSS has been removed from every app and from the shared packages:
  - Deleted: `tailwind.config.ts`, `postcss.config.js`, and `src/index.css` files in each app.
  - Removed: `tailwindcss`, `autoprefixer`, `postcss`, `tailwindcss-animate`, `tailwind-merge`, `class-variance-authority`, `@radix-ui/*`, and `prettier-plugin-tailwindcss` dependencies.
- All three portals (admin, teacher, user) now use Astryx components and Geist tokens. No Tailwind utility classes remain in source code.

### What to do for new UI work

- Use Astryx components imported from `@qhxh/ui` (or directly from `@astryxdesign/core` inside `@qhxh/ui`).
- Use Geist CSS variables for colors, spacing, radius, motion, etc.
- Do **not** add Tailwind CSS, shadcn/ui primitives, or alternate UI libraries.
- Avoid raw `<div>` for layout; prefer `Stack`, `Grid`, `Card`, `Section`, `Layout`, `AppShell`, etc.

### Shared UI package (`@qhxh/ui`)

`@qhxh/ui` should become the **project-specific Astryx wrapper layer**, not a parallel component library.

- **Re-export Astryx primitives** when no customization is needed:
  ```ts
  // packages/ui/src/index.ts
  export { Button } from '@astryxdesign/core/Button';
  export { TextInput } from '@astryxdesign/core/TextInput';
  export { Table, TableHeader, TableRow, TableCell } from '@astryxdesign/core/Table';
  // etc.
  ```
- **Wrap Astryx primitives** only for domain behavior that Astryx does not provide (e.g., `Thinking` loading state, `AudioPlayer`, PDF viewer, charts).
- **shadcn components** (`packages/ui/src/components/ui/*`) have already been deleted; do not add new ones.
- Keep domain components (`components/domain/*`) if they are pure Astryx or clearly domain-specific; otherwise rewrite them.

### Replacing common shadcn patterns

| shadcn / Tailwind | Astryx replacement                                             |
| ----------------- | -------------------------------------------------------------- |
| `Button`          | `Button` from `@astryxdesign/core/Button`                      |
| `Input`           | `TextInput` from `@astryxdesign/core/TextInput`                |
| `Select`          | `Select` / `Picker` from `@astryxdesign/core`                  |
| `Dialog`          | `Modal` / `Dialog` from `@astryxdesign/core`                   |
| `Card`            | `Card` from `@astryxdesign/core/Card`                          |
| `Table`           | `Table` from `@astryxdesign/core/Table`                        |
| `Tabs`            | `Tabs` from `@astryxdesign/core/Tabs`                          |
| `Toast`           | `Toast` / `Notice` from `@astryxdesign/core`                   |
| `Badge`           | `Token` / `Badge` (Badge only for counts)                      |
| `div` layout      | `AppShell`, `Layout`, `LayoutPanel`, `View`, `Stack`, `Inline` |
| Sidebar nav       | `SideNav`                                                      |
| Status dots       | `StatusDot` / `StatusToken`                                    |

---

## Astryx workflow — discover, don't guess

Before writing or migrating any UI, run the CLI discovery commands:

1. **Find the right kit** for a page/flow:
   ```bash
   pnpm exec astryx build "admin dashboard with stats cards and a data table"
   ```
2. **Study the page/block layout** before coding:
   ```bash
   pnpm exec astryx template dashboard
   pnpm exec astryx template --list
   ```
3. **Inspect props and examples** for each component:
   ```bash
   pnpm exec astryx component Button
   pnpm exec astryx component Table
   ```
4. **Check tokens** when styling:
   ```bash
   pnpm exec astryx docs tokens
   pnpm exec astryx docs color
   pnpm exec astryx docs spacing
   ```

### Useful CLI commands

| Command                             | Purpose                                                                                                                                                 |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm exec astryx init`             | Project setup wizard (run once if needed)                                                                                                               |
| `pnpm exec astryx component --list` | List all 149 components by category                                                                                                                     |
| `pnpm exec astryx component <Name>` | Props, usage, and theming info                                                                                                                          |
| `pnpm exec astryx template --list`  | List page + block recipes                                                                                                                               |
| `pnpm exec astryx template <name>`  | Emit full source for a template                                                                                                                         |
| `pnpm exec astryx build "<idea>"`   | Get a recommended kit (page + blocks + components)                                                                                                      |
| `pnpm exec astryx docs <topic>`     | Read docs: `color`, `elevation`, `icons`, `layout`, `migration`, `motion`, `principles`, `shape`, `spacing`, `styling`, `theme`, `tokens`, `typography` |
| `pnpm exec astryx search "<query>"` | Find any component / hook / doc / template / block                                                                                                      |
| `pnpm exec astryx swizzle <Name>`   | Eject a component source for deep customization                                                                                                         |
| `pnpm exec astryx theme create`     | Export/customize theme variables                                                                                                                        |
| `pnpm exec astryx upgrade --apply`  | Run after any `@astryxdesign/core` bump                                                                                                                 |
| `pnpm exec astryx manifest --json`  | Machine-readable CLI API manifest                                                                                                                       |

---

## Starting the development servers

When asked to start the frontend pages, bind to `--host 0.0.0.0` by default so the dev server is reachable over the public network (公网), and map each portal to its fixed port:

| Portal           | Default port |
| ---------------- | ------------ |
| `user-portal`    | `8080`       |
| `teacher-portal` | `8081`       |
| `admin-portal`   | `8082`       |

For example, start the user portal with:

```bash
pnpm dev:user -- --host 0.0.0.0 --port 8080
```

Then access it via the server's public IP or domain:

```
http://<SERVER_PUBLIC_IP>:8080/
```

> In this environment the server's public IP is `47.110.140.47` and its internal IP is `172.19.13.25`. Use the public IP (or a bound domain) for external access, not the internal IP.

If only one portal is being started, still use the port assigned above so teammates can rely on the convention.

---

## Rules for Astryx-based UI

1. **No raw `<div>` for layout.** Use Astryx layout components (`AppShell`, `Layout`, `LayoutPanel`, `View`, `Stack`, `Inline`) for spacing and structure.
2. **Frame first.** Pick the shell (`AppShell` for full pages, `Layout` + `LayoutPanel` for split layouts) and budget regions in **px** before writing content. Run `astryx docs layout` first.
3. **Dense data = rows.** Use `Table`, `List`, and `Item` edge-to-edge. Never wrap list items in `Card`. `Card` is only for dashboard widgets, galleries, and settings groups.
4. **Status indicators.** Use `StatusDot` / `StatusToken`. `Badge` is reserved for counts and enumerated states, never decoration.
5. **Tokens for every value.** Prefer component props; otherwise use CSS custom properties: `var(--color-*)`, `var(--spacing-*)`, `var(--radius-*)`, `var(--elevation-*)`. No raw hex or px values.
6. **Brand/accent theming.** Use `astryx theme` to configure the QHXH brand colors. Never override `--color-*` directly in `:root`.
7. **No Tailwind utility classes for new code.** Do not add new `className="flex gap-4"` patterns. Use Astryx props/tokens.
8. **No new shadcn components.** If Astryx lacks a needed primitive, wrap a Radix primitive with Astryx tokens; do not install shadcn.
9. **Iconography.** Use Astryx's built-in icons where available; otherwise continue using `lucide-react` until the icon set is fully migrated.
10. **Forms.** Prefer Astryx controlled components (`TextInput`, `Select`, `Checkbox`, `RadioGroup`) over raw inputs.
11. **Loading state.** The branded loading copy is **Thinking · 深度思考中** (see `packages/ui/src/components/brand/thinking.tsx`). Wrap with Astryx `Progress` / `Spinner` if appropriate.
12. **Focus rings.** Astryx handles focus styling; do not manually add `outline` or `ring` utilities. If you must, use the design-system focus token: `box-shadow: 0 0 0 2px var(--color-background), 0 0 0 4px var(--color-link)`.

---

## Per-portal adoption status

All three portals have been migrated to Astryx and Tailwind CSS has been removed.

- **admin-portal** — `AppShell` + `SideNav` layout, Astryx `Table`/`Button`/`Dialog`/`TextInput`, Geist tokens.
- **teacher-portal** — schedule, grading, homework, notes, and progress pages use Astryx `Stack`, `Grid`, `Card`, `Heading`, `Text`, `Button`, etc.
- **user-portal** — home, courses, materials, scoreboard, IELTS/A-Level practice, vocabulary, and profile pages converted to Astryx components and tokens.

When adding new features to any portal, continue using Astryx components from `@qhxh/ui` and Geist tokens from `design.md`.

---

## Styling with tokens

Reference tokens before writing custom CSS:

```bash
pnpm exec astryx docs tokens
```

Common token categories:

- `--color-*` — foreground, background, neutral, primary, error, warning, success, link
- `--spacing-*` — 4px grid scale
- `--radius-*` — corner radii
- `--elevation-*` — shadows
- `--motion-*` — durations and easings
- `--font-*` / `--text-*` — typography scale

Example:

```tsx
import { View } from '@astryxdesign/core/View';

<View
  style={{
    padding: 'var(--spacing-4)',
    backgroundColor: 'var(--color-background-subtle)',
    borderRadius: 'var(--radius-2)',
    boxShadow: 'var(--elevation-1)',
  }}
>
  ...
</View>;
```

For StyleX users, Astryx exposes `stylex.props` / `stylex.create` APIs. In this project we use the pre-built CSS path, so prefer inline `style` with tokens or Astryx component props.

---

## Theme customization for QHXH

The PRD specifies:

- Primary UI color: `#171717` (`gray-1000`)
- Links / success / focus: `#006bff`
- Focus ring: `0 0 0 2px #ffffff, 0 0 0 4px #006bff`

Use `astryx theme` to generate a project theme rather than overriding CSS variables by hand:

```bash
pnpm exec astryx theme create --name qhxh --base neutral
```

Then apply the generated theme file in each portal's `main.tsx` or through the `<Theme>` provider. Commit the theme to `packages/ui/src/styles/astryx-qhxh-theme.ts` (or `.css`) and re-export it from `@qhxh/ui`.

---

## Testing & quality checks

- Run the affected portal's dev server after each migration chunk:
  ```bash
  pnpm dev:admin   # or dev:teacher / dev:user
  ```
- Run type checks:
  ```bash
  pnpm typecheck
  ```
- Run lint:
  ```bash
  pnpm lint
  ```
- Keep existing tests green. Update snapshots if Astryx markup changes.

---

## What to avoid

- **Do not add Ant Design, Material UI, or other UI libraries.** Astryx is the single source of truth.
- **Do not reintroduce Tailwind CSS or shadcn/ui primitives.** The migration is complete; new work must use Astryx components and tokens.
- **Do not copy Astryx component internals** unless you run `astryx swizzle <Name>`.
- **Do not override `--color-*` in `:root`.** Use the theme system.
- **Do not mix Tailwind utility classes with Astryx components.** If a layout cannot be expressed with Astryx props, use inline `style` with Geist tokens.

---

## Quick reference: one-page checklist

When building a new page or component:

- [ ] Ran `astryx build "<page idea>"` or `astryx template <name>` to pick the layout.
- [ ] Imported Astryx components from `@qhxh/ui`.
- [ ] Used `AppShell` / `Layout` / `LayoutPanel` / `Stack` / `Grid` for page frames.
- [ ] Used Astryx tokens (`--color-*`, `--spacing-*`, etc.) for any custom styling.
- [ ] No Tailwind utility classes, shadcn primitives, or raw `<div>` layout.
- [ ] Status uses `StatusDot`/`StatusToken`; badges are counts only.
- [ ] Verified with `pnpm dev:<portal>` and `pnpm typecheck`.
