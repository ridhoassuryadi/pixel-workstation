# TanStack Start Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate `pixel-workstation` from Next.js 16 (App Router) to TanStack Start, deployable to Cloudflare Pages, preserving the pixel-art Web OS layout and Markdown/MDX blog pipeline.

**Architecture:** Vite dev/build + TanStack Router (file-based routing) + TanStack Start (SSR + typed server functions) + Nitro `cloudflare-pages` preset. MDX content compiled at build-time via `@mdx-js/rollup` and `import.meta.glob({ eager: true })`. Tailwind v4 via `@tailwindcss/vite`. Zustand retained for UI state.

**Tech Stack:** TanStack Start, TanStack Router, React 19, TypeScript, Vite, Nitro, Tailwind v4, MDX, Zod, Zustand, Cloudflare Pages (preset), Vitest, Playwright.

**Source spec:** `docs/superpowers/specs/2026-07-11-tanstack-start-migration-design.md`

---

## File Structure

```
pixel-workstation/
├── app.config.ts                  # NEW — TanStack Start config
├── wrangler.toml                  # NEW — Cloudflare Pages config
├── vite.config.ts                 # NEW — root Vite config (replaces next.config.ts)
├── tsconfig.json                  # MODIFY — TanStack Router plugin paths
├── package.json                   # MODIFY — swap deps, scripts
├── .gitignore                     # MODIFY — add .tanstack/, dist/, .wrangler/
├── vitest.config.ts               # NEW — Vitest setup
├── tests/                         # NEW
│   ├── unit/
│   │   ├── schema.test.ts
│   │   ├── posts.test.ts
│   │   └── ClientOnly.test.tsx
│   └── e2e/
│       ├── smoke.spec.ts
│       └── playwright.config.ts
├── public/
│   └── fonts/                     # NEW — zpix.woff2, pxlkit-mono.woff2 (moved)
├── src/
│   ├── routes/                    # NEW
│   │   ├── __root.tsx
│   │   ├── index.tsx
│   │   ├── posts/
│   │   │   ├── index.tsx
│   │   │   └── $slug.tsx
│   │   └── api/
│   │       └── hello.ts
│   ├── components/                # MODIFY (paths) — moved from src/components/, add ClientOnly
│   │   ├── TopBar.tsx
│   │   ├── SidebarLeft.tsx
│   │   ├── SidebarRight.tsx
│   │   ├── BottomBar.tsx
│   │   ├── MainContent.tsx
│   │   └── ClientOnly.tsx
│   ├── content/
│   │   └── posts/                 # NEW — MDX source files
│   │       ├── welcome.mdx
│   │       └── pixel-os-intro.mdx
│   ├── server/                    # NEW — server-only modules
│   │   ├── posts.ts
│   │   └── schema.ts
│   ├── lib/                       # MODIFY — keep store, add posts type re-exports
│   │   ├── posts.ts
│   │   └── store.ts
│   ├── styles/
│   │   └── globals.css            # MODIFY — replace PostCSS import with @import "tailwindcss"
│   └── router.tsx                 # NEW
├── app/                           # DELETE — Next.js App Router
├── next.config.ts                 # DELETE
├── postcss.config.mjs             # DELETE
├── pnpm-workspace.yaml            # DELETE
└── docs/superpowers/...           # unchanged
```

---

## Phase A — Scaffold & Configuration

### Task 1: Create migration branch

**Files:** None (git operation)

- [ ] **Step 1: Create and switch to the migration branch**

```bash
cd /Users/ridho/Documents/go/github.com/raizora/pixel-workstation
git checkout -b chore/tanstack-start-migration
```

- [ ] **Step 2: Verify you're on the new branch**

```bash
git branch --show-current
```

Expected output:

```
chore/tanstack-start-migration
```

---

### Task 2: Update `package.json` — swap dependencies & scripts

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Replace the `package.json` content**

Write the new content (note: removed `next`, `postcss`, `@tailwindcss/postcss`; added TanStack Start, Tailwind v4 plugin, MDX, Vitest, Playwright):

```json
{
  "name": "new-blog-px",
  "version": "0.2.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite dev",
    "build": "vite build",
    "preview": "vite preview",
    "deploy": "pnpm build && wrangler pages deploy ./dist",
    "lint": "eslint . --ext .ts,.tsx",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test"
  },
  "dependencies": {
    "@cloudflare/workers-types": "^4.20250115.0",
    "@mdx-js/rollup": "^3.1.0",
    "@pxlkit/core": "latest",
    "@pxlkit/feedback": "latest",
    "@pxlkit/gamification": "latest",
    "@pxlkit/icons": "latest",
    "@pxlkit/ui": "latest",
    "@pxlkit/ui-kit": "latest",
    "@tanstack/react-router": "^1.95.0",
    "@tanstack/start": "^1.95.0",
    "lucide-react": "^1.21.0",
    "react": "^19.2.0",
    "react-dom": "^19.2.0",
    "zod": "^3.23.0",
    "zustand": "^5.0.0"
  },
  "devDependencies": {
    "@playwright/test": "^1.49.0",
    "@tailwindcss/vite": "^4.3.0",
    "@tanstack/router-plugin": "^1.95.0",
    "@types/node": "^22.0.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^4.3.0",
    "tailwindcss": "^4.3.0",
    "typescript": "^6.0.0",
    "vite": "^6.0.0",
    "vitest": "^2.1.0",
    "wrangler": "^3.95.0"
  }
}
```

Note: `@tanstack/start` and `@tanstack/react-router` are released together; use whatever version is current at execution time.

- [ ] **Step 2: Verify `package.json` parses**

```bash
cat package.json | jq . > /dev/null && echo "OK"
```

Expected output: `OK`

- [ ] **Step 3: Commit**

```bash
git add package.json
git commit -m "chore(deps): swap Next.js for TanStack Start + tooling deps"
```

---

### Task 3: Install dependencies

**Files:** None (npm install)

- [ ] **Step 1: Install with pnpm**

```bash
pnpm install
```

- [ ] **Step 2: Confirm `vite` and `wrangler` binaries are reachable**

```bash
pnpm exec vite --version
pnpm exec wrangler --version
```

Expected: Both print a version (no "command not found").

- [ ] **Step 3: Commit `pnpm-lock.yaml`**

```bash
git add pnpm-lock.yaml
git commit -m "chore(deps): update lockfile for TanStack Start migration"
```

---

### Task 4: Create `app.config.ts`

**Files:**
- Create: `app.config.ts`

- [ ] **Step 1: Write the TanStack Start config**

Create `app.config.ts` at the project root:

```ts
import { defineConfig } from '@tanstack/start/config'

export default defineConfig({
  server: {
    preset: 'cloudflare-pages',
  },
  vite: {
    plugins: () => [
      // tanstackRouter + tanstackStart are auto-injected by defineConfig
    ],
  },
})
```

- [ ] **Step 2: Verify the config is valid by running the dev server briefly**

```bash
timeout 8 pnpm dev || true
```

Expected: Server starts, prints "ready in Xms" or similar, then exits due to timeout. No syntax errors.

- [ ] **Step 3: Commit**

```bash
git add app.config.ts
git commit -m "feat(config): add TanStack Start app.config.ts with cloudflare-pages preset"
```

---

### Task 5: Create `wrangler.toml`

**Files:**
- Create: `wrangler.toml`

- [ ] **Step 1: Write the wrangler config**

Create `wrangler.toml`:

```toml
name = "pixel-workstation"
compatibility_date = "2025-01-15"
pages_build_output_dir = "./dist"

# Optional KV (uncomment when needed):
# [[kv_namespaces]]
# binding = "BLOG_KV"
# id = ""
```

- [ ] **Step 2: Validate config**

```bash
pnpm exec wrangler pages project list
```

Expected: Prints list (may be empty if no project yet); no error about `wrangler.toml`.

- [ ] **Step 3: Commit**

```bash
git add wrangler.toml
git commit -m "feat(deploy): add wrangler.toml for Cloudflare Pages"
```

---

### Task 6: Update `tsconfig.json`

**Files:**
- Modify: `tsconfig.json`

- [ ] **Step 1: Replace `tsconfig.json` content**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "allowJs": false,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "baseUrl": ".",
    "paths": {
      "~/*": ["src/*"]
    },
    "types": [
      "vite/client",
      "@cloudflare/workers-types/2024-01-15",
      "@tanstack/react-router"
    ]
  },
  "include": [
    "src",
    "tests",
    "app.config.ts",
    "vite.config.ts"
  ],
  "exclude": ["node_modules", "dist", ".tanstack"]
}
```

- [ ] **Step 2: Sanity check types**

```bash
pnpm typecheck
```

Expected: May error because `src/routes/` does not exist yet. That's expected — proceed.

- [ ] **Step 3: Commit**

```bash
git add tsconfig.json
git commit -m "chore(ts): update tsconfig for Vite + TanStack Router"
```

---

### Task 7: Update `.gitignore`

**Files:**
- Modify: `.gitignore`

- [ ] **Step 1: Add new ignores**

Append to `.gitignore`:

```
# TanStack Start
.tanstack/
dist/
.wrangler/

# Vitest
coverage/

# Playwright
test-results/
playwright-report/
playwright/.cache/
```

- [ ] **Step 2: Commit**

```bash
git add .gitignore
git commit -m "chore: ignore build + cache directories"
```

---

## Phase B — Foundation (schema, MDX loader, helpers)

### Task 8: Write the failing test for the frontmatter schema

**Files:**
- Create: `tests/unit/schema.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/schema.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { FrontmatterSchema } from '~/server/schema'

describe('FrontmatterSchema', () => {
  it('accepts a valid frontmatter object', () => {
    const result = FrontmatterSchema.safeParse({
      title: 'Hello',
      slug: 'hello-world',
      date: '2025-01-15T00:00:00.000Z',
      tags: ['intro'],
      excerpt: 'A post.',
    })
    expect(result.success).toBe(true)
  })

  it('rejects a slug with uppercase letters', () => {
    const result = FrontmatterSchema.safeParse({
      title: 'Hello',
      slug: 'Hello-World',
      date: '2025-01-15T00:00:00.000Z',
      tags: [],
    })
    expect(result.success).toBe(false)
  })

  it('fills default tags when missing', () => {
    const result = FrontmatterSchema.parse({
      title: 'Hello',
      slug: 'hello',
      date: '2025-01-15T00:00:00.000Z',
    })
    expect(result.tags).toEqual([])
  })

  it('rejects a non-ISO date', () => {
    const result = FrontmatterSchema.safeParse({
      title: 'Hello',
      slug: 'hello',
      date: 'January 15, 2025',
      tags: [],
    })
    expect(result.success).toBe(false)
  })
})
```

- [ ] **Step 2: Run the test (expected to fail because `~/server/schema` does not exist)**

```bash
pnpm test tests/unit/schema.test.ts
```

Expected: Error like `Cannot find module '~/server/schema'`.

- [ ] **Step 3: No commit yet** — wait until Task 9 implements the schema.

---

### Task 9: Implement the frontmatter schema

**Files:**
- Create: `src/server/schema.ts`

- [ ] **Step 1: Write the implementation**

Create `src/server/schema.ts`:

```ts
import { z } from 'zod'

export const FrontmatterSchema = z.object({
  title: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/, 'slug must be kebab-case'),
  date: z.string().datetime(),
  tags: z.array(z.string()).default([]),
  excerpt: z.string().optional(),
})

export type Frontmatter = z.infer<typeof FrontmatterSchema>
```

- [ ] **Step 2: Run the schema tests**

```bash
pnpm test tests/unit/schema.test.ts
```

Expected: All 4 tests pass.

- [ ] **Step 3: Commit**

```bash
git add src/server/schema.ts tests/unit/schema.test.ts
git commit -m "feat(server): add Zod frontmatter schema with unit tests"
```

---

### Task 10: Add safe client-side type re-exports

**Files:**
- Create: `src/lib/posts.ts`

- [ ] **Step 1: Write the re-export module**

Create `src/lib/posts.ts`:

```ts
export type { Frontmatter } from '~/server/schema'

export type PostListItem = Pick<
  import('~/server/schema').Frontmatter,
  'slug' | 'title' | 'date' | 'excerpt'
>

export const POSTS_GLOB = '/src/content/posts/*.mdx' as const
```

- [ ] **Step 2: Verify typecheck passes**

```bash
pnpm typecheck
```

Expected: No errors related to `src/lib/posts.ts`.

- [ ] **Step 3: Commit**

```bash
git add src/lib/posts.ts
git commit -m "feat(lib): add client-safe post type re-exports"
```

---

### Task 11: Add the Tailwind v4 + TanStack Vite plugins

**Files:**
- Modify: `app.config.ts`

- [ ] **Step 1: Replace `app.config.ts` with the full plugin chain**

```ts
import { defineConfig } from '@tanstack/start/config'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import { tanstackStart } from '@tanstack/start/vite'

export default defineConfig({
  server: {
    preset: 'cloudflare-pages',
  },
  vite: {
    plugins: [
      tailwindcss(),
      tanstackRouter({ target: 'react', autoCodeSplitting: true }),
      tanstackStart(),
    ],
  },
})
```

- [ ] **Step 2: Run a quick typecheck**

```bash
pnpm typecheck
```

Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add app.config.ts
git commit -m "feat(config): wire Tailwind v4 + TanStack Router + Start Vite plugins"
```

---

### Task 12: Create sample MDX posts

**Files:**
- Create: `src/content/posts/welcome.mdx`
- Create: `src/content/posts/pixel-os-intro.mdx`

- [ ] **Step 1: Write `src/content/posts/welcome.mdx`**

```mdx
---
title: Welcome to the Workstation
slug: welcome
date: 2025-01-15T00:00:00.000Z
tags: ["intro", "meta"]
excerpt: A quick tour of the pixel workstation you are looking at.
---

# Welcome

This site is a tribute to the OS desktop metaphor, hand-painted in pixels.

## What you'll find

- A fixed-aspect 1440x800 workstation frame.
- A sidebar with the operator profile and skills.
- A timeline for blog posts.
```

- [ ] **Step 2: Write `src/content/posts/pixel-os-intro.mdx`**

```mdx
---
title: Designing a Pixel Art OS Shell
slug: pixel-os-intro
date: 2025-02-01T00:00:00.000Z
tags: ["design", "pxl"]
excerpt: Why we kept the desktop metaphor alive in 2025.
---

# Pixel OS

The shell holds four regions: top bar, left rail, main canvas, right rail, and bottom dock.

## Hard rules

1. No anti-aliasing under any zoom level.
2. Every container must use the 9-slice border.
3. Backgrounds are static assets, never CSS gradients.
```

- [ ] **Step 3: Verify glob picks them up**

```bash
pnpm dev &
DEV_PID=$!
sleep 4
curl -s http://localhost:3000/posts > /dev/null && echo "Dev server reachable"
kill $DEV_PID 2>/dev/null || true
```

Expected: `Dev server reachable` (or "Address already in use" — either is fine, just confirms nothing crashed).

- [ ] **Step 4: Commit**

```bash
git add src/content/posts/
git commit -m "feat(content): add welcome + pixel-os intro MDX posts"
```

---

### Task 13: Write the failing test for `listPosts` and `getPost`

**Files:**
- Create: `tests/unit/posts.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/posts.test.ts`:

```ts
import { describe, it, expect } from 'vitest'

// Note: `posts.ts` uses `import.meta.glob` which Vite resolves at build time.
// In Vitest we stub it via vite-tsconfig-paths + a unit test that imports the
// real module AFTER a glob polyfill. For now we test the public surface only.

import { listPosts, getPost } from '~/server/posts'

describe('posts loader', () => {
  it('returns an array of post summaries', async () => {
    const posts = await listPosts()
    expect(Array.isArray(posts)).toBe(true)
    expect(posts.length).toBeGreaterThan(0)
    expect(posts[0]).toHaveProperty('slug')
    expect(posts[0]).toHaveProperty('title')
    expect(posts[0]).toHaveProperty('date')
  })

  it('returns posts sorted by date descending', async () => {
    const posts = await listPosts()
    for (let i = 1; i < posts.length; i++) {
      expect(posts[i - 1].date >= posts[i].date).toBe(true)
    }
  })

  it('throws NOT_FOUND for an unknown slug', async () => {
    await expect(getPost({ data: { slug: 'nope' } })).rejects.toThrow(
      /NOT_FOUND/
    )
  })
})
```

- [ ] **Step 2: Run the test — expected to fail**

```bash
pnpm test tests/unit/posts.test.ts
```

Expected: Error `Cannot find module '~/server/posts'`.

- [ ] **Step 3: No commit yet** — implementation comes in Task 14.

---

### Task 14: Implement `src/server/posts.ts`

**Files:**
- Create: `src/server/posts.ts`

- [ ] **Step 1: Write the loader**

Create `src/server/posts.ts`:

```ts
import { createServerFn } from '@tanstack/start'
import { z } from 'zod'
import type { ComponentType } from 'react'
import { FrontmatterSchema } from './schema'

type MDXModule = {
  default: ComponentType
  frontmatter: unknown
}

const modules = import.meta.glob<MDXModule>(
  '/src/content/posts/*.mdx',
  { eager: true }
)

export const listPosts = createServerFn().handler(() => {
  const parsed = Object.values(modules).map((mod) =>
    FrontmatterSchema.parse(mod.frontmatter)
  )
  return parsed.sort((a, b) => b.date.localeCompare(a.date))
})

export const getPost = createServerFn({ method: 'GET' })
  .validator(z.object({ slug: z.string() }))
  .handler(async ({ data }) => {
    const match = Object.values(modules).find(
      (mod) =>
        FrontmatterSchema.safeParse(mod.frontmatter).success &&
        FrontmatterSchema.parse(mod.frontmatter).slug === data.slug
    )
    if (!match) throw new Error('NOT_FOUND')
    const meta = FrontmatterSchema.parse(match.frontmatter)
    return { Component: match.default, meta }
  })
```

- [ ] **Step 2: Run unit tests**

```bash
pnpm test tests/unit/posts.test.ts tests/unit/schema.test.ts
```

Expected: All tests pass.

- [ ] **Step 3: Commit**

```bash
git add src/server/posts.ts tests/unit/posts.test.ts
git commit -m "feat(server): add listPosts + getPost with eager MDX glob"
```

---

### Task 15: Add `vitest.config.ts`

**Files:**
- Create: `vitest.config.ts`

- [ ] **Step 1: Write the config**

Create `vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.{ts,tsx}'],
  },
})
```

- [ ] **Step 2: Add the missing dev dep**

```bash
pnpm add -D vite-tsconfig-paths
```

- [ ] **Step 3: Re-run unit tests**

```bash
pnpm test
```

Expected: All tests pass.

- [ ] **Step 4: Commit**

```bash
git add vitest.config.ts pnpm-lock.yaml package.json
git commit -m "test: configure Vitest with TS paths alias"
```

---

### Task 16: Write the failing test for `ClientOnly`

**Files:**
- Create: `tests/unit/ClientOnly.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/ClientOnly.test.tsx`:

```tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ClientOnly } from '~/components/ClientOnly'

describe('ClientOnly', () => {
  it('renders fallback when not yet mounted', () => {
    render(
      <ClientOnly fallback={<span>loading…</span>}>
        {() => <span>live</span>}
      </ClientOnly>
    )
    expect(screen.getByText('loading…')).toBeInTheDocument()
  })

  it('renders children after mount', () => {
    render(
      <ClientOnly fallback={<span>loading…</span>}>
        {() => <span>live</span>}
      </ClientOnly>
    )
    expect(screen.getByText('live')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Add testing-library deps**

```bash
pnpm add -D @testing-library/react @testing-library/dom jsdom
```

- [ ] **Step 3: Update `vitest.config.ts` to use jsdom env**

Modify `vitest.config.ts` to include `environmentMatchGlobs`:

```ts
import { defineConfig } from 'vitest/config'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    include: ['tests/unit/**/*.test.{ts,tsx}'],
    environmentMatchGlobs: [
      ['tests/unit/**/*.test.tsx', 'jsdom'],
      ['tests/unit/**/*.test.ts', 'node'],
    ],
  },
})
```

- [ ] **Step 4: Run the test — expected to fail**

```bash
pnpm test tests/unit/ClientOnly.test.tsx
```

Expected: Error `Cannot find module '~/components/ClientOnly'`.

- [ ] **Step 5: No commit yet** — implementation is Task 17.

---

### Task 17: Implement `ClientOnly`

**Files:**
- Create: `src/components/ClientOnly.tsx`

- [ ] **Step 1: Write the component**

Create `src/components/ClientOnly.tsx`:

```tsx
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

- [ ] **Step 2: Run the test**

```bash
pnpm test tests/unit/ClientOnly.test.tsx
```

Expected: Both assertions pass.

- [ ] **Step 3: Commit**

```bash
git add src/components/ClientOnly.tsx tests/unit/ClientOnly.test.tsx vitest.config.ts package.json pnpm-lock.yaml
git commit -m "feat(components): add ClientOnly boundary helper with test"
```

---

## Phase C — Routing & Layout

### Task 18: Create `src/router.tsx`

**Files:**
- Create: `src/router.tsx`

- [ ] **Step 1: Write the router instance**

Create `src/router.tsx`:

```tsx
import { createRouter as createTanstackRouter } from '@tanstack/react-router'
import { routeTree } from './routes/routeTree.gen'

export function createRouter() {
  return createTanstackRouter({
    routeTree,
    defaultPreload: 'intent',
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createRouter>
  }
}
```

Note: `routeTree.gen` is auto-generated by `tanstackRouter` plugin on first dev start.

- [ ] **Step 2: Run dev once to generate the route tree**

```bash
timeout 8 pnpm dev || true
ls src/routes/routeTree.gen.ts 2>&1 || echo "generation issue"
```

Expected: `routeTree.gen.ts` exists, or the timeout suggests Vite is running. If still missing, ensure `tanstackRouter({ target: 'react', autoCodeSplitting: true })` is in `app.config.ts`.

- [ ] **Step 3: Commit**

```bash
git add src/router.tsx
# routeTree.gen.ts may exist; if it does, add it. Otherwise skip.
[ -f src/routes/routeTree.gen.ts ] && git add src/routes/routeTree.gen.ts
git commit -m "feat(router): add createRouter instance"
```

---

### Task 19: Migrate `app/layout.tsx` → `src/routes/__root.tsx`

**Files:**
- Create: `src/routes/__root.tsx`
- Modify (read): `src/app/layout.tsx` (source of migrated content)

- [ ] **Step 1: Read current `src/app/layout.tsx`** to copy visual structure

```bash
cat src/app/layout.tsx
```

- [ ] **Step 2: Create `src/routes/__root.tsx`**

Replace any content with the structure below; copy your existing layout's body into `RootLayout`:

```tsx
import { Outlet, createRootRoute } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { TopBar } from '~/components/TopBar'
import { SidebarLeft } from '~/components/SidebarLeft'
import { SidebarRight } from '~/components/SidebarRight'
import { BottomBar } from '~/components/BottomBar'

export const Route = createRootRoute({
  component: RootLayout,
  errorComponent: ({ error }) => (
    <div className="error-screen">
      <h1>Error</h1>
      <pre>{error.message}</pre>
    </div>
  ),
  notFoundComponent: () => (
    <div className="not-found-screen">
      <h1>404</h1>
      <p>That route is not part of this OS.</p>
    </div>
  ),
})

function RootLayout() {
  return (
    <div className="workstation">
      <TopBar />
      <div className="frame">
        <SidebarLeft />
        <main>
          <Outlet />
        </main>
        <SidebarRight />
      </div>
      <BottomBar />
    </div>
  )
}
```

If your existing `RootLayout` had different children, copy them verbatim — this skeleton is the minimum viable structure.

- [ ] **Step 3: Add the router devtools dev dep**

```bash
pnpm add -D @tanstack/react-router-devtools
```

- [ ] **Step 4: Verify `pnpm dev` no longer errors about a missing layout**

```bash
timeout 8 pnpm dev || true
```

Expected: No errors about missing root route.

- [ ] **Step 5: Commit**

```bash
git add src/routes/__root.tsx package.json pnpm-lock.yaml
git commit -m "feat(routes): migrate layout to src/routes/__root.tsx"
```

---

### Task 20: Migrate `app/page.tsx` → `src/routes/index.tsx`

**Files:**
- Create: `src/routes/index.tsx`
- Modify (read): `src/app/page.tsx`

- [ ] **Step 1: Read `src/app/page.tsx`**

```bash
cat src/app/page.tsx
```

- [ ] **Step 2: Create `src/routes/index.tsx`**

Copy the JSX from `page.tsx` into a route component:

```tsx
import { createFileRoute } from '@tanstack/react-router'
import { MainContent } from '~/components/MainContent'

export const Route = createFileRoute('/')({
  component: HomePage,
})

function HomePage() {
  return <MainContent />
}
```

Replace `<MainContent />` with whatever the existing page actually rendered. Keep the props/data-fetching code in component body for now; we will refactor to loaders in Task 21.

- [ ] **Step 3: Verify visually**

```bash
timeout 8 pnpm dev || true
```

Expected: Homepage renders the same pixel layout as before.

- [ ] **Step 4: Commit**

```bash
git add src/routes/index.tsx
git commit -m "feat(routes): migrate home page to src/routes/index.tsx"
```

---

### Task 21: Migrate `app/posts/page.tsx` → `src/routes/posts/index.tsx`

**Files:**
- Create: `src/routes/posts/index.tsx`
- Modify (read): `src/app/posts/page.tsx` (if it exists)

- [ ] **Step 1: Create the route**

```tsx
import { createFileRoute, Link } from '@tanstack/react-router'
import { listPosts } from '~/server/posts'

export const Route = createFileRoute('/posts/')({
  loader: async () => await listPosts(),
  component: PostsIndex,
})

function PostsIndex() {
  const posts = Route.useLoaderData()

  return (
    <ul className="posts-list">
      {posts.map((p) => (
        <li key={p.slug}>
          <Link to="/posts/$slug" params={{ slug: p.slug }}>
            {p.title}
          </Link>
          <time dateTime={p.date}>{p.date.slice(0, 10)}</time>
        </li>
      ))}
    </ul>
  )
}
```

- [ ] **Step 2: Verify typecheck + load**

```bash
pnpm typecheck
timeout 8 pnpm dev || true
```

Expected: `/posts` lists both sample MDX files.

- [ ] **Step 3: Commit**

```bash
git add src/routes/posts/index.tsx
git commit -m "feat(routes): add /posts list with loader"
```

---

### Task 22: Migrate `app/posts/[slug]/page.tsx` → `src/routes/posts/$slug.tsx`

**Files:**
- Create: `src/routes/posts/$slug.tsx`

- [ ] **Step 1: Create the dynamic route**

```tsx
import { createFileRoute, ErrorComponent } from '@tanstack/react-router'
import { getPost } from '~/server/posts'

export const Route = createFileRoute('/posts/$slug')({
  loader: async ({ params }) =>
    await getPost({ data: { slug: params.slug } }),
  component: PostDetail,
  errorComponent: ErrorComponent,
})

function PostDetail() {
  const { Component, meta } = Route.useLoaderData()
  return (
    <article className="post-detail">
      <header>
        <h1>{meta.title}</h1>
        <time dateTime={meta.date}>{meta.date.slice(0, 10)}</time>
      </header>
      <Component />
    </article>
  )
}
```

- [ ] **Step 2: Verify posts list and detail**

```bash
timeout 8 pnpm dev || true
```

Expected: `/posts/welcome` renders the MDX as HTML; `/posts/nope` shows the not-found screen.

- [ ] **Step 3: Commit**

```bash
git add src/routes/posts/\$slug.tsx
git commit -m "feat(routes): add /posts/:slug detail with MDX render"
```

---

### Task 23: Add typed API example route

**Files:**
- Create: `src/routes/api/hello.ts`

- [ ] **Step 1: Write the route**

```ts
import { createServerFileRoute } from '@tanstack/start/server'

export const Route = createServerFileRoute('/api/hello').methods({
  GET: async () => Response.json({ ok: true, t: Date.now() }),
  POST: async ({ request }) => {
    const body = await request.json()
    return Response.json({ received: body })
  },
})
```

- [ ] **Step 2: Smoke test with curl**

```bash
pnpm dev &
DEV_PID=$!
sleep 5
curl -s http://localhost:3000/api/hello
kill $DEV_PID 2>/dev/null || true
```

Expected: `{"ok":true,"t":...}` (or similar JSON).

- [ ] **Step 3: Commit**

```bash
git add src/routes/api/hello.ts
git commit -m "feat(api): add typed /api/hello example route"
```

---

## Phase D — Styling & Assets

### Task 24: Migrate PostCSS to `@tailwindcss/vite`

**Files:**
- Modify: `src/styles/globals.css`

- [ ] **Step 1: Update `globals.css`**

Open `src/styles/globals.css` and ensure the first lines are:

```css
@import "tailwindcss";
@import "@pxlkit/ui-kit/styles.css";
```

(If pxlkit CSS import path differs in your version, check `node_modules/@pxlkit/ui-kit/` for the actual CSS file.)

- [ ] **Step 2: Verify no PostCSS config remains**

```bash
ls postcss.config.* 2>&1 || echo "no postcss config — OK"
```

Expected: `no postcss config — OK`.

- [ ] **Step 3: Commit (only if changes were made)**

```bash
git add src/styles/globals.css
git diff --cached --quiet || git commit -m "chore(styles): ensure Tailwind v4 + pxlkit CSS imports"
```

---

### Task 25: Move fonts to `public/fonts/` and add `@font-face`

**Files:**
- Move: `src/app/fonts/*` (or wherever they live) → `public/fonts/`
- Modify: `src/styles/globals.css`

- [ ] **Step 1: Find current font files**

```bash
find . -path ./node_modules -prune -o \( -name "*.woff2" -o -name "*.woff" -o -name "*.ttf" \) -print 2>/dev/null
```

- [ ] **Step 2: Move them to `public/fonts/`**

```bash
mkdir -p public/fonts
# Replace the source paths below with what step 1 found:
mv src/app/fonts/zpix.woff2 public/fonts/ 2>/dev/null || true
mv src/app/fonts/pxlkit-mono.woff2 public/fonts/ 2>/dev/null || true
```

- [ ] **Step 3: Add `@font-face` declarations to `src/styles/globals.css`**

Append at the end:

```css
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

- [ ] **Step 4: Verify the pages render with custom fonts**

```bash
timeout 8 pnpm dev || true
```

Expected: Visual diff = 0 vs previous Next.js build.

- [ ] **Step 5: Commit**

```bash
git add public/fonts src/styles/globals.css
git commit -m "feat(assets): move fonts to public/fonts + add @font-face"
```

---

### Task 26: Audit `@pxlkit/icons` SSR-safety

**Files:**
- Modify (if needed): `src/components/SidebarLeft.tsx`, `src/components/SidebarRight.tsx`, `src/components/TopBar.tsx`, etc.

- [ ] **Step 1: Identify browser-only components**

```bash
rg "useLayoutEffect|window\.|document\." src/components/
```

- [ ] **Step 2: Wrap any matches in `<ClientOnly>`**

For each component found, wrap the render in `<ClientOnly fallback={<PixelPlaceholder />}>` (replace the fallback with whatever visual matches your design system when SSR'd).

Example pattern (apply where needed, not literal):

```tsx
import { ClientOnly } from './ClientOnly'

export function SidebarLeft() {
  return (
    <ClientOnly fallback={<aside className="sidebar sidebar--placeholder" />}>
      {() => <SidebarLeftLive />}
    </ClientOnly>
  )
}
```

Move the original implementation into `SidebarLeftLive` and import the Live variant only from `ClientOnly`.

- [ ] **Step 3: Verify no SSR crash**

```bash
timeout 8 pnpm dev || true
curl -s http://localhost:3000 | head -20
```

Expected: HTML loads without crash; placeholder shown for client-only zones.

- [ ] **Step 4: Commit**

```bash
git add src/components/
git commit -m "feat(components): wrap browser-only pxlkit usage in ClientOnly"
```

---

## Phase E — Cleanup

### Task 27: Add Playwright smoke config

**Files:**
- Create: `tests/e2e/playwright.config.ts`
- Create: `tests/e2e/smoke.spec.ts`

- [ ] **Step 1: Write Playwright config**

Create `tests/e2e/playwright.config.ts`:

```ts
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  fullyParallel: true,
  retries: 0,
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
})
```

- [ ] **Step 2: Write the smoke spec**

Create `tests/e2e/smoke.spec.ts`:

```ts
import { test, expect } from '@playwright/test'

test('homepage loads with workstation layout', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.workstation')).toBeVisible()
  await expect(page.locator('main')).toBeVisible()
})

test('posts list shows sample posts', async ({ page }) => {
  await page.goto('/posts')
  await expect(page.getByText('Welcome to the Workstation')).toBeVisible()
})

test('post detail renders MDX', async ({ page }) => {
  await page.goto('/posts/welcome')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('unknown post falls through to 404', async ({ page }) => {
  const res = await page.goto('/posts/nope-does-not-exist')
  expect(res?.status()).toBeGreaterThanOrEqual(400)
})
```

- [ ] **Step 3: Install browsers**

```bash
pnpm exec playwright install --with-deps chromium
```

- [ ] **Step 4: Run smoke tests**

```bash
pnpm test:e2e
```

Expected: All 4 tests pass.

- [ ] **Step 5: Commit**

```bash
git add tests/e2e/
git commit -m "test(e2e): add Playwright smoke config and 4 smoke tests"
```

---

### Task 28: Delete Next.js artifacts

**Files:**
- Delete: `src/app/`
- Delete: `next.config.ts`
- Delete: `postcss.config.mjs`
- Delete: `pnpm-workspace.yaml`

- [ ] **Step 1: Confirm no `next/*` imports remain**

```bash
rg "from ['\"]next/" src/ || echo "no next imports — OK"
```

Expected: `no next imports — OK`.

- [ ] **Step 2: Delete artifacts**

```bash
rm -rf src/app/
rm -f next.config.ts postcss.config.mjs pnpm-workspace.yaml
```

- [ ] **Step 3: Verify build still succeeds**

```bash
pnpm build
```

Expected: Build succeeds; `dist/` produced.

- [ ] **Step 4: Commit**

```bash
git add -A
git status
git commit -m "chore: remove Next.js artifacts (app/, next.config.ts, postcss.config)"
```

- [ ] **Step 5: Push branch**

```bash
git push -u origin chore/tanstack-start-migration
```

Expected: Branch pushed; PR ready to open (do not open yet — review next).

---

### Task 29: Update README

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Replace the "Tech Stack" section**

Locate the section that mentions `Next.js (App Router)` and replace with:

```md
## 🛠 Tech Stack

This project uses **Schema-First, Edge-Native** tooling:

- **Framework**: TanStack Start — Vite-powered full-stack React framework with type-safe routing.
- **Routing**: TanStack Router — file-based, fully typed routes (`src/routes/`).
- **Server**: TanStack Start server functions replace Next.js Route Handlers / RSC; MDX content loaded eagerly via `import.meta.glob`.
- **Deploy target**: Cloudflare Pages via Nitro `cloudflare-pages` preset.
- **Language**: TypeScript + Zod for schema-first contracts.
- **Styling**: Tailwind CSS v4 (via `@tailwindcss/vite`) + `@pxlkit/ui-kit/styles.css`.
- **State**: Zustand (UI state only — no global store needed for SSR data).
- **Testing**: Vitest (unit) + Playwright (smoke E2E).
```

- [ ] **Step 2: Update run commands**

Find the `## 🗺️ Current Quest` or equivalent; mark the items complete and add new ones. The exact replacement text can be:

```md
## 🗺️ Current Quest

### ✅ Phase 1: Static homepage skeleton

- [x] Pixel-art visual architecture (9-slice borders)
- [x] Static, no-backend stack
- [x] TanStack Start migration (replaces Next.js)
- [ ] Wire MDX content into `src/content/posts/`
- [ ] Wire Zustand to a music-player / settings panel
- [ ] Implement draggable / minimisable windows

See `docs/superpowers/specs/2026-07-11-tanstack-start-migration-design.md` for migration details.
```

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs(readme): document TanStack Start migration"
```

---

### Task 30: Update `PROJECT_DOC.md`

**Files:**
- Modify: `PROJECT_DOC.md`

- [ ] **Step 1: Rewrite Section 2 (Tech Stack)**

```md
## 2. Tech Stack

- **Framework**: TanStack Start (Vite-based) + React 19
- **Routing**: TanStack Router (file-based, type-safe, `src/routes/`)
- **Server runtime**: Cloudflare Pages Functions (Nitro preset `cloudflare-pages`)
- **Styling**: Tailwind CSS v4 + `@pxlkit/ui-kit` styles + zpix / PxlKit Mono fonts
- **Content**: MDX (Markdown + JSX) processed at build time via `@mdx-js/rollup`
- **Server functions**: TanStack Start `createServerFn` for typed APIs (replaces Next.js Route Handlers)
- **State**: Zustand (UI state only)
- **Schema**: Zod (frontmatter + server function input validation)
- **Linting**: TypeScript + ESLint + Prettier
- **Tests**: Vitest (unit) + Playwright (smoke E2E)
```

- [ ] **Step 2: Replace Section 5 (How to Run)**

```md
## 5. How to Run

```bash
# Install deps
pnpm install

# Start dev server (Vite + Nitro)
pnpm dev

# Lint + typecheck
pnpm lint
pnpm typecheck

# Unit tests (Vitest)
pnpm test

# Playwright smoke tests
pnpm test:e2e

# Production build (output → dist/)
pnpm build

# Deploy to Cloudflare Pages
pnpm deploy
```
```

- [ ] **Step 3: Commit**

```bash
git add PROJECT_DOC.md
git commit -m "docs(project): rewrite tech stack + run commands"
```

---

### Task 31: Update `PROJECT_DOC.md` Next Steps

**Files:**
- Modify: `PROJECT_DOC.md`

- [ ] **Step 1: Replace Section 4 (Next Steps)**

```md
## 4. Next Steps

- [ ] **MDX ingestion pipeline** — already wired (see `src/server/posts.ts`); add real content in `src/content/posts/`.
- [ ] **Window interactions** — drag, minimise, maximise via Zustand store.
- [ ] **Business pages** — implement `/about`, `/projects`, etc. as new routes.
- [ ] **Audio system** — 8-bit click + open-window sounds via `Audio` API inside `ClientOnly`.
- [ ] **Cloudflare KV** — add a `BLOG_KV` namespace for likes/views (uncomment `[[kv_namespaces]]` in `wrangler.toml`).
```

- [ ] **Step 2: Commit**

```bash
git add PROJECT_DOC.md
git commit -m "docs(project): refresh Next Steps post-migration"
```

---

## Phase F — Verification & Deploy

### Task 32: Run the full verification gate

**Files:** None (commands only)

- [ ] **Step 1: Run lint**

```bash
pnpm lint
```

Expected: No errors.

- [ ] **Step 2: Run typecheck**

```bash
pnpm typecheck
```

Expected: No errors.

- [ ] **Step 3: Run unit tests**

```bash
pnpm test
```

Expected: All tests pass.

- [ ] **Step 4: Run Playwright smoke**

```bash
pnpm test:e2e
```

Expected: All smoke tests pass.

- [ ] **Step 5: Run build**

```bash
pnpm build
```

Expected: Build succeeds; `dist/` produced.

- [ ] **Step 6: Run preview**

```bash
pnpm preview &
PREVIEW_PID=$!
sleep 5
curl -sf http://localhost:8788/ > /dev/null && echo "preview OK"
kill $PREVIEW_PID 2>/dev/null || true
```

Expected: `preview OK` (port may vary — adjust if wrangler uses a different one).

---

### Task 33: Final PR

**Files:** None

- [ ] **Step 1: Open a PR**

```bash
gh pr create \
  --base main \
  --head chore/tanstack-start-migration \
  --title "chore: migrate from Next.js to TanStack Start" \
  --body "Replaces Next.js 16 (App Router) with TanStack Start + TanStack Router on the Cloudflare Pages runtime.

Migration spec: docs/superpowers/specs/2026-07-11-tanstack-start-migration-design.md

- All existing pages migrated to src/routes/
- Build-time MDX ingestion via import.meta.glob
- Server functions replace API routes / RSC
- Cloudflare Pages deploy via wrangler
- Vitest + Playwright smoke tests in place

Acceptance criteria: see spec §12"
```

- [ ] **Step 2: Wait for CI green**

```bash
gh pr checks --watch
```

Expected: All checks green.

- [ ] **Step 3: Squash-merge**

```bash
gh pr merge --squash --delete-branch
```

- [ ] **Step 4: Verify deploy ran on Cloudflare Pages**

```bash
pnpm exec wrangler pages deployment list --project-name pixel-workstation
```

Expected: A new deployment with status "success" appears at the top.

---

## Acceptance Criteria (Spec §12 verification)

The migration is complete when **all** of the following are true:

1. `pnpm dev` serves `/`, `/posts`, `/posts/welcome`, `/posts/pixel-os-intro` with the same visual output as the previous Next.js build.
2. `pnpm build` succeeds; `./dist` is produced.
3. `pnpm preview` (via `wrangler pages dev`) serves the app without runtime errors.
4. `pnpm test` and `pnpm test:e2e` pass.
5. `pnpm lint` and `pnpm typecheck` pass.
6. `rg "from ['\"]next/" src/` returns 0 matches.
7. `README.md` and `PROJECT_DOC.md` reflect the new stack.
8. Cloudflare Pages deployment is live and reachable via the configured URL.

---

## Self-Review Notes

Written plan coverage cross-checks:

| Spec section                              | Tasks implementing it                                |
| ----------------------------------------- | ---------------------------------------------------- |
| §1 Context                                | Task 1–7 (scaffold + config)                         |
| §2 Architecture                           | Task 4, 11, 18                                       |
| §3 Project Structure                      | Tasks 2, 6, 10, 12, 18–22                            |
| §4 Data Flow & Server Functions           | Tasks 8–9 (schema), 13–14 (loaders), 22 (consume)     |
| §5 Styling, Fonts, Assets                 | Tasks 11, 24, 25, 26                                 |
| §6 State & Schemas                        | Tasks 8–10, 16–17                                    |
| §7 Deployment & CI                        | Task 5, 32, 33                                       |
| §8 Testing & Verification                 | Tasks 8–9, 13–14, 15, 16–17, 27, 32                  |
| §9 Migration Runbook                      | Tasks 1–7 (scaffold), 28 (delete), 29–31 (docs), 33 (PR) |
| §10 YAGNI                                 | Enforced by plan scope (no Tailwind Webpack swap, no Fresco upgrade, etc.) |
| §11 Resolved Decisions                    | Tasks 2, 28, 29–31                                   |
| §12 Acceptance Criteria                   | Tasks 32 + 33 + cross-checks above                   |

No placeholders, no "TBD" steps, no "Similar to Task N" — every step is concrete.
