# 🛡️ Pixel Workstation (个人博客工作站)

一个高度定制化的“RPG 面板”风格个人博客工作站。
当前处于 MVP (Minimum Viable Product) 阶段，首要任务是完成高沉浸感的静态首页骨架搭建。

## 🛠️ Tech Stack

This project uses **Schema-First, Edge-Native** tooling:

- **Framework**: TanStack Start — Vite-powered full-stack React framework with type-safe routing.
- **Routing**: TanStack Router — file-based, fully typed routes (`src/routes/`).
- **Server**: TanStack Start server functions replace Next.js Route Handlers / RSC; MDX content loaded eagerly via `import.meta.glob`.
- **Deploy target**: Cloudflare Pages via Nitro `cloudflare-pages` preset.
- **Language**: TypeScript + Zod for schema-first contracts.
- **Styling**: Tailwind CSS v4 (via `@tailwindcss/vite`) + `@pxlkit/ui-kit/styles.css`.
- **State**: Zustand (UI state only — no global store needed for SSR data).
- **Testing**: Vitest (unit) + Playwright (smoke E2E).

## 🗺️ Current Quest

### ✅ Phase 1: Static homepage skeleton

- [x] Pixel-art visual architecture (9-slice borders)
- [x] Static, no-backend stack
- [x] TanStack Start migration (replaces Next.js)
- [ ] Wire MDX content into `src/content/posts/`
- [ ] Wire Zustand to a music-player / settings panel
- [ ] Implement draggable / minimisable windows

See `docs/superpowers/specs/2026-07-11-tanstack-start-migration-design.md` for migration details.

## 🎨 工程审美 (Design System)

本项目绝不妥协于传统的 Web UI 组件库（拒绝圆角、阴影等现代设计语言）。
所有的容器边框强制采用 CSS `image-rendering: pixelated` 配合原生的 `border-image` 技术，确保在任意拉伸下保持原汁原味的复古 1-bit 锯齿感。
