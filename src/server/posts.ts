import { createServerFn } from '@tanstack/start-client-core'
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