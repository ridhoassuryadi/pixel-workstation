# PxlBlog (Pixel Art Web OS Blog) - 项目上下文与交接文档

## 1. 项目简介 (Project Overview)
本项目是一个基于 TanStack Start + React 19 + Vite + Tailwind CSS 构建的 Web 项目，旨在实现一个具有“像素风（Pixel Art）”和“伪桌面操作系统（Web OS）”体验的个人博客/展示页。项目大量使用了 `@pxlkit` 生态的 UI 组件、图标库和字体。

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

## 3. 已完成的核心架构与功能 (Current Status & Achievements)
我们已经完成了一个**无响应式拉伸变形**的“固定画幅”场景架构，使得网页在大屏幕和小屏幕上都能保持像素游戏般的完美比例缩放。

1. **容器缩放方案 (Layout Scaling):**
   - 采用固定 Aspect Ratio (例如 `1440 / 800` 或类似比例，具体依设计而定) 的容器。
   - 外层使用 Flex/Grid 居中包裹，内部场景进行等比缩放 (保持长宽比不变)，确保背景图和内部 UI **绝对不会被拉宽或压扁**。

2. **模块化 UI 结构 (UI Components):**
   - `TopBar`: 顶部系统状态栏，包含动态图标 (信号、电池、Wifi等)、当前时间以及操作系统的基础信息。
   - `SidebarLeft` / `SidebarRight`: 左右两侧侧边栏，用于展示用户信息、快捷方式、技能条、音频波形图 (拟物化) 和装饰性动效 (如 `FloatingSkull` 漂浮骷髅头)。
   - `MainContent`: 居中主内容区，用于展示核心信息或文章列表。
   - `BottomBar`: 底部操作栏/停靠栏。

3. **PxlKit 深度集成 (PxlKit Integration):**
   - **全局样式**: 在 `globals.css` 中引入了 `@pxlkit/ui-kit/styles.css`，并配置了 `zpix` 和 `PxlKit Mono` 的字体合并。
   - **图标修复**: 成功将项目中所有的占位图标替换为了真实的 `@pxlkit/icons`。处理了 TypeScript 类型冲突（如将 `FloatingSkull` 等复杂动效图标升级为使用 `AnimatedPxlKitIcon` 组件）。

4. **Git 与工程化修复:**
   - 解决了 VS Code 中由于未正确过滤 `.next` 和 `node_modules` 导致出现上万个待提交文件的 Git 缓存问题（已通过清理 Git 缓存和优化 `.gitignore` 彻底解决）。

## 4. Next Steps

- [ ] **MDX ingestion pipeline** — already wired (see `src/server/posts.ts`); add real content in `src/content/posts/`.
- [ ] **Window interactions** — drag, minimise, maximise via Zustand store.
- [ ] **Business pages** — implement `/about`, `/projects`, etc. as new routes.
- [ ] **Audio system** — 8-bit click + open-window sounds via `Audio` API inside `ClientOnly`.
- [ ] **Cloudflare KV** — add a `BLOG_KV` namespace for likes/views (uncomment `[[kv_namespaces]]` in `wrangler.toml`).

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
