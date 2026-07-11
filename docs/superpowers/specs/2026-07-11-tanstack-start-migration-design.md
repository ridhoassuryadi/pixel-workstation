# Migrate `pixel-workstation` from Next.js to TanStack Start

**Date:** 2026-07-11
**Status:** Approved (design phase complete, awaiting implementation)
**Author:** brainstorming session

## 1. Context & Motivation

`pixel-workstation` (a.k.a. *PxlBlog*) is a personal blog with a pixel-art / Web OS aesthetic. It currently runs on:

- Next.js 16 (App Router) + React 19
- Tailwind CSS v4 + PostCSS
- `@pxlkit/*` UI/icon packages + `zpix` / `PxlKit Mono` fonts
- Zustand v5 (UI state)
- Zod (schema validation)

The owner wants to **replace Next.js entirely with TanStack Start** while preserving:

- SSR + server features (server functions replace API routes and RSC)
- The pixel-perfect visual architecture (`TopBar`, `SidebarLeft`, `SidebarRight`, `MainContent`, `BottomBar`, fixed-aspect scaled layout)
- Markdown/MDX build-time content ingestion
- Zustand for UI state

**Deployment target:** Cloudflare Workers/Pages (edge runtime).

**Design principles driving the choice:**

1. Type-safe end-to-end (TanStack Router type inference across the client/server boundary).
2. Edge-native SSR streaming for fast cold + warm loads.
3. Keep the developer ergonomics of Vite (fast HMR, TS-first config).
4. Single bundled artifact deployable to Cloudflare Pages Functions.

---

## 2. Architecture (High Level)

```
┌────────────────────────────────────────────────────────┐
│                       BROWSER                          │
│  React 19 + TanStack Router (client navigation)        │
│  Zustand (UI state)                                    │
└────────────────────────────────────────────────────────┘
                          │ SSR streaming
                          ▼
┌────────────────────────────────────────────────────────┐
│              CLOUDFLARE WORKERS (edge)                 │
│   Nitro Pages Functions → TanStack Start handler       │
│   Server functions (typed) → MDX loader → React render │
└────────────────────────────────────────────────────────┘
                          │  MDX = ES modules
                          ▼
┌────────────────────────────────────────────────────────┐
│            BUILD-TIME (Vite + Nitro)                   │
│   @mdx-js/rollup → MDX → tree-shaken ESM              │
│   pxlkit CSS → bundle.css                              │
│   zpix → static asset                                 │
└────────────────────────────────────────────────────────┘
```

**Key invariants:**

- Single source of truth for routing: `src/routes/` (file-based via `@tanstack/router-plugin/vite`).
- Client/server boundary: `createServerFn()` from TanStack Start. No separate `api/*` or Route Handlers.
- Build pipeline: Vite + Nitro. MDX processed by `@mdx-js/rollup`; Tailwind v4 via `@tailwindcss/vite`; pxlkit CSS imported once at root entry.
- Edge-native: Workers do not have a runtime filesystem, so every `.mdx` must be a build-time ES module.

---

## 3. Project Structure

```
pixel-workstation/
├── app.config.ts                  # TanStack Start config (Vite + Nitro preset)
├── wrangler.toml                  # Cloudflare Pages config
├── tsconfig.json
├── package.json
├── public/                        # static assets served by Cloudflare Pages
│   ├── fonts/
│   │   ├── zpix.woff2
│   │   └── pxlkit-mono.woff2
│   ├── pxlkit/                    # if package has bundled assets
│   └── favicon.ico
├── src/
│   ├── routes/                    # ← migration target (was src/app/)
│   │   ├── __root.tsx             # root layout + Outlet
│   │   ├── index.tsx              # /
│   │   ├── posts/
│   │   │   ├── index.tsx          # /posts (list)
│   │   │   └── $slug.tsx          # /posts/:slug (MDX)
│   │   └── api/
│   │       └── hello.ts           # typed server route example
│   ├── components/                # ← unchanged (TopBar, SidebarLeft, ...)
│   │   ├── TopBar.tsx
│   │   ├── SidebarLeft.tsx
│   │   ├── SidebarRight.tsx
│   │   ├── BottomBar.tsx
│   │   ├── MainContent.tsx
│   │   └── ClientOnly.tsx         # new helper for browser-only children
│   ├── content/posts/             # MDX source (was: scattered)
│   │   ├── welcome.mdx
│   │   └── pixel-os-intro.mdx
│   ├── server/                    # server-only modules
│   │   ├── posts.ts               # listPosts, getPost server fns
│   │   └── schema.ts              # Zod frontmatter schema
│   ├── lib/
│   │   ├── posts.ts               # type re-exports (client-safe)
│   │   └── store.ts               # Zustand store (UI state)
│   ├── styles/
│   │   └── globals.css            # Tailwind + pxlkit CSS + @font-face
│   └── router.tsx                 # createRouter() instance
├── scripts/
│   └── post-deploy.ts             # optional scripts
└── docs/superpowers/specs/        # this document
```

### Next.js → TanStack Start migration map

| Next.js                              | TanStack Start                             |
| ------------------------------------ | ------------------------------------------ |
| `app/layout.tsx`                     | `src/routes/__root.tsx`                    |
| `app/page.tsx`                       | `src/routes/index.tsx`                     |
| `app/posts/[slug]/page.tsx`          | `src/routes/posts/$slug.tsx`               |
| `next/link`, `next/navigation`       | `Link`, `useNavigate` from TanStack Router |
| `next.config.ts`                     | `app.config.ts` (TS-first)                 |
| `next dev`, `next build`             | `vite dev`, `vite build`                   |
| `next/font/local` (zpix woff2)       | `public/fonts/*.woff2` + `@font-face`      |
| `next/font/google`                   | `@fontsource/*` (self-host)                |
| `next/image`                         | native `<img>` + `cache-control` headers   |

---

## 4. Data Flow & Server Functions

### 4.1 Eager MDX loading (build-time)

Cloudflare Workers do not have a runtime filesystem, so MDX content must be compiled at build time and imported as ES modules. Vite's `import.meta.glob({ eager: true })` is the canonical solution.

`src/server/posts.ts`:

```ts
import { createServerFn } from '@tanstack/start'
import { z } from 'zod'
import { FrontmatterSchema } from './schema'

const modules = import.meta.glob<{
  default: React.ComponentType
  frontmatter: z.infer<typeof FrontmatterSchema>
}>('/src/content/posts/*.mdx', { eager: true })

export const listPosts = createServerFn().handler(() => {
  return Object.entries(modules)
    .map(([, mod]) => FrontmatterSchema.parse(mod.frontmatter))
    .sort((a, b) => b.date.localeCompare(a.date))
})

export const getPost = createServerFn({ method: 'GET' })
  .validator(z.object({ slug: z.string() }))
  .handler(async ({ data }) => {
    const match = Object.entries(modules).find(
      ([, m]) => m.frontmatter.slug === data.slug,
    )
    if (!match) throw new Error('NOT_FOUND')
    const [, mod] = match
    const meta = FrontmatterSchema.parse(mod.frontmatter)
    return { Component: mod.default, meta }
  })
```

### 4.2 Route integration

`src/routes/posts/index.tsx`:

```tsx
export const Route = createFileRoute('/posts/')({
  loader: async () => await listPosts(),
  component: PostsIndex,
})

function PostsIndex() {
  const posts = Route.useLoaderData()
  /* render list */
}
```

`src/routes/posts/$slug.tsx`:

```tsx
export const Route = createFileRoute('/posts/$slug')({
  loader: async ({ params }) =>
    await getPost({ data: { slug: params.slug } }),
  component: PostDetail,
  errorComponent: NotFound,
})
```

### 4.3 Typed API routes (replaces Next.js Route Handlers)

`src/routes/api/hello.ts`:

```ts
import { createServerFileRoute } from '@tanstack/start/server'

export const Route = createServerFileRoute('/api/hello').methods({
  GET: async () => Response.json({ ok: true }),
  POST: async ({ request }) => {
    const body = await request.json()
    return Response.json({ received: body })
  },
})
```

### 4.4 Error handling

- `getPost` throws `NOT_FOUND` when slug is missing → route-level `errorComponent` renders 404 UI from `__root.tsx`.
- Frontmatter parse failure throws → bubbles to error boundary with full diagnostic.
- All server fns return JSON-serialisable values; components return React elements as a wrapped `Component` field (handled by Start's RPC plumbing).

---

## 5. Styling, Fonts, Assets

### 5.1 Tailwind v4

Migrate from `postcss + @tailwindcss/postcss` to the official Vite plugin:

```ts
// vite.config.ts
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import { tanstackStart } from '@tanstack/start/vite'
import { defineConfig } from '@tanstack/start/config'

export default defineConfig({
  server: { preset: 'cloudflare-pages' },
  vite: {
    plugins: [
      tailwindcss(),
      tanstackRouter({ target: 'react', autoCodeSplitting: true }),
      tanstackStart(),
    ],
  },
})
```

**Dependency changes:**

- Remove: `next`, `postcss`, `@tailwindcss/postcss`
- Add: `@tanstack/start`, `@tanstack/react-router`, `@tanstack/router-plugin`, `@mdx-js/rollup`, `@tailwindcss/vite`, `@cloudflare/workers-types`

`src/styles/globals.css` carries over the existing imports:

```css
@import "tailwindcss";
@import "@pxlkit/ui-kit/styles.css";

@font-face {
  font-family: 'zpix';
  src: url('/fonts/zpix.woff2') format('woff2');
  font-display: swap;
}
@font-face {
  font-family: 'PxlKit Mono';
  src: url('/fonts/pxlkit-mono.woff2') format('woff2');
  font-display: swap;
}
```

### 5.2 Fonts

- Move `.woff2` files into `public/fonts/`.
- Declare `@font-face` in `globals.css` (above).
- No `next/font` runtime needed at all.

### 5.3 Images

Use native `<img>` with `image-rendering: pixelated` CSS and explicit `cache-control: public, max-age=31536000, immutable` headers via `wrangler.toml` or response headers in server fns.

Cloudflare Images / Imgix CDN is *not* introduced in this migration (YAGNI for current content).

### 5.4 Browser-only components

Some `@pxlkit` components may rely on `canvas` / Web Audio / `useLayoutEffect`. Wrap them in a small helper:

```tsx
// src/components/ClientOnly.tsx
import { useEffect, useState, type ReactNode } from 'react'

export function ClientOnly({
  children,
  fallback = null,
}: {
  children: () => ReactNode
  fallback?: ReactNode
}) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  return mounted ? <>{children()}</> : <>{fallback}</>
}
```

---

## 6. State & Schemas

### 6.1 Zustand (unchanged)

`zustand@^5` continues to be used as-is. No provider, no modifications.

### 6.2 Zod schemas

Centralised in `src/server/schema.ts`:

```ts
export const FrontmatterSchema = z.object({
  title: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  date: z.string().datetime(),
  tags: z.array(z.string()).default([]),
  excerpt: z.string().optional(),
})

export type Frontmatter = z.infer<typeof FrontmatterSchema>
```

Client-safe re-export in `src/lib/posts.ts`:

```ts
export type { Frontmatter }
export type PostListItem = Pick<Frontmatter, 'slug' | 'title' | 'date' | 'excerpt'>
```

Zod is used in two places:

1. Runtime frontmatter validation inside server fns.
2. Input validation for typed server functions (`createServerFn().validator(z.object(...))`).

### 6.3 Root layout composition

`src/routes/__root.tsx`:

```tsx
import { Outlet, createRootRoute } from '@tanstack/react-router'
import { TopBar } from '~/components/TopBar'
import { SidebarLeft } from '~/components/SidebarLeft'
import { SidebarRight } from '~/components/SidebarRight'
import { BottomBar } from '~/components/BottomBar'

export const Route = createRootRoute({
  component: RootLayout,
  errorComponent: ({ error }) => <ErrorScreen error={error} />,
  notFoundComponent: () => <NotFoundScreen />,
})

function RootLayout() {
  return (
    <div className="workstation">
      <TopBar />
      <div className="frame">
        <SidebarLeft />
        <main><Outlet /></main>
        <SidebarRight />
      </div>
      <BottomBar />
    </div>
  )
}
```

---

## 7. Deployment & CI

### 7.1 Nitro preset

Use `cloudflare-pages` (Pages Functions). Reasons: cheap, simple, CDN-served assets.

`wrangler.toml`:

```toml
name = "pixel-workstation"
compatibility_date = "2025-01-15"
pages_build_output_dir = "./dist"

# Optional KV for future likes/comments:
# [[kv_namespaces]]
# binding = "BLOG_KV"
# id = "..."
```

### 7.2 npm scripts (`package.json`)

```jsonc
{
  "scripts": {
    "dev": "vite dev",
    "build": "vite build",
    "preview": "vite preview",
    "deploy": "pnpm build && wrangler pages deploy ./dist",
    "lint": "eslint . --ext .ts,.tsx",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:e2e": "playwright test"
  }
}
```

### 7.3 CI (optional)

`.github/workflows/deploy.yml`:

- Trigger on push to `main`
- Steps: checkout → setup pnpm → `pnpm install --frozen-lockfile` → `pnpm lint` → `pnpm typecheck` → `pnpm test` → `pnpm build` → `wrangler pages deploy ./dist --project-name pixel-workstation`
- Secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`

### 7.4 Edge-specific gotchas and mitigations

| Gotcha                                        | Mitigation                                          |
| --------------------------------------------- | --------------------------------------------------- |
| `fs.readFileSync` at runtime (MDX loader)     | Force eager loading via `import.meta.glob`          |
| Web Crypto / `crypto.randomUUID`              | Web Crypto API built-in, safe.                      |
| Node `Buffer`                                 | Use `Uint8Array`; polyfill only if a dep requires it. |
| Image optimization                            | Native `<img>` + long cache headers (Section 5.3).  |
| Cold start                                    | Pages Functions warm tier is fine for low traffic.  |

### 7.5 Local dev parity

- `pnpm dev` — Nitro dev via Vite.
- `pnpm preview` — `wrangler pages dev ./dist` against the production build.

---

## 8. Testing & Verification

### 8.1 Strategy

| Layer            | Tool                       | Coverage target |
| ---------------- | -------------------------- | --------------- |
| Unit (schema)    | Vitest                     | 80%+            |
| Components       | Vitest + Testing Library   | Snapshot TopBar/Sidebar; behaviour for interactions |
| Server fns       | Vitest + Nitro test mode   | happy + error paths |
| Routing          | Vitest + TanStack Router harness | 404, loader errors |
| E2E              | Playwright                 | smoke per route |

### 8.2 TDD discipline

Implementation follows the `test-driven-development` skill:

1. Write tests for schemas, server fns, route loaders first.
2. Implement to pass.
3. Refactor + re-test.

### 8.3 Pre-merge verification gates

```
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm preview    # smoke-test homepage + posts list + one post detail
```

### 8.4 Risks & mitigations during execution

| Risk                                                              | Mitigation                                                                                |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `pxlkit` peer-dep mismatch (React 19 + Vite)                      | Test import in a scratch project first; pin to a known-good version if needed.            |
| `lucide-react@^1.21.0` is very old                                | Replace with `@lucide/react` (rename) or keep if it works.                               |
| MDX frontmatter type inference via Vite                           | `import.meta.glob` types are explicit; fallback to `Record<string, unknown>` + Zod parse. |
| `framer-motion` peer-dep with React 19                             | Upgrade pxlkit or pin framer-motion to a compatible version.                              |
| Bundle exceeds Workers size limits                                | Use `manualChunks`, analyse with `vite-bundle-visualizer`.                                |

### 8.5 Rollback

Because the migration happens on a dedicated branch (`chore/tanstack-start-migration`), revert is a simple `git revert` of the merge commit.

Once merged and deployed to Cloudflare Pages, rollback means promoting a previous Pages deployment (Cloudflare dashboard → Pages → deployment → "Promote to production"). The Next.js deployment remains untouched on its own project until explicitly retired, so during the migration window both stacks can coexist at separate URLs and switch over is one DNS / alias change.

---

## 9. Migration Runbook

1. **Branch**: `git checkout -b chore/tanstack-start-migration`.
2. **Deps**:
   - Add `@tanstack/start`, `@tanstack/react-router`, `@tanstack/router-plugin`, `@mdx-js/rollup`, `@tailwindcss/vite`, `@cloudflare/workers-types`.
   - Remove `next`, `postcss`, `@tailwindcss/postcss`.
3. **Config**:
   - Author `app.config.ts` (Section 7.1).
   - Author `wrangler.toml`.
   - Refresh `tsconfig.json` for the TanStack Router plugin auto-generation target.
4. **Routes (incremental)**:
   - Move `app/layout.tsx` → `src/routes/__root.tsx`.
   - Move `app/page.tsx` → `src/routes/index.tsx`.
   - Move `app/posts/...` → `src/routes/posts/...`.
5. **Server**:
   - Create `src/server/posts.ts` (Section 4.1).
   - Move MDX files into `src/content/posts/`.
6. **Styling**:
   - Switch from PostCSS to `@tailwindcss/vite`.
   - Move fonts to `public/fonts/` and add `@font-face` declarations.
7. **Verify** (Section 8.3).
8. **Cleanup**:
   - Delete `app/`, `next.config.ts`, `postcss.config.mjs`, `pnpm-workspace.yaml` (no longer needed; `sharp` was a Next.js concern).
   - Update `README.md`, `PROJECT_DOC.md`.
   - Update `.gitignore` (`.tanstack/`, `dist/`, `.wrangler/`).
   - Verify no `next/*` imports remain (`rg "from ['\"]next/" src/` should be empty).
9. **PR & merge** → CI → Cloudflare Pages deploy.

---

## 10. Out of Scope (YAGNI)

- Replacing Zustand with TanStack Store.
- TanStack Query (no current data-fetching need; build-time MDX only).
- Cloudflare Images / R2 / Durable Objects.
- Authentication, payments, search.
- Migrating `lucide-react` (kept as-is unless an upgrade is trivial).
- Dark/light theme toggle (already implemented or not — not part of the stack swap).

These can be reconsidered in a follow-up spec.

---

## 11. Resolved Decisions

- **TanStack Start version** — use the latest stable release at the time of execution (`npm view @tanstack/start version`). No version pin required for this design.
- **`lucide-react@^1.21.0`** — kept as-is. If it breaks under React 19, replace with the modern `@lucide/react` (drop-in rename). Either way, deferred to execution because it is not part of the Next.js swap.
- **`pnpm-workspace.yaml`** — removed during cleanup (it only configured Sharp, a Next.js Image dep). Top-level dependencies only.

---

## 12. Acceptance Criteria

The migration is complete when:

1. `pnpm dev` serves the homepage, `/posts`, and `/posts/<existing-slug>` with identical visual output to the Next.js build.
2. `pnpm build` succeeds and emits `./dist` consumable by `wrangler pages deploy`.
3. `pnpm preview` (via `wrangler pages dev`) serves the app on a local port without runtime errors.
4. All Vitest unit + Playwright smoke tests pass.
5. ESLint + `tsc --noEmit` pass.
6. No `next/*` or `react-dom/server` imports remain in the codebase (except via transitive deps).
7. README + PROJECT_DOC reflect the new stack and commands.
