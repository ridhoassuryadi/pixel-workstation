import type { ComponentType } from 'react'
import { FrontmatterSchema, type Frontmatter } from './schema'

type MDXModule = {
  default: ComponentType
  frontmatter: unknown
}

const modules = import.meta.glob<MDXModule>(
  '/src/content/posts/*.mdx',
  { eager: true }
)

const parsedModules: Array<{ meta: Frontmatter; default: ComponentType }> =
  Object.values(modules).flatMap((mod) => {
    const result = FrontmatterSchema.safeParse(mod.frontmatter)
    return result.success
      ? [{ meta: result.data, default: mod.default as ComponentType }]
      : []
  })

export const listPosts = async () =>
  parsedModules
    .map(({ meta }) => meta)
    .sort((a, b) => b.date.localeCompare(a.date))

export const getPost = async ({ data }: { data: { slug: string } }) => {
  const entry = parsedModules.find(({ meta }) => meta.slug === data.slug)
  if (!entry) throw new Error('NOT_FOUND')
  return { Component: entry.default, meta: entry.meta }
}