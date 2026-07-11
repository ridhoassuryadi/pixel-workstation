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

const allPosts = () =>
  Object.values(modules).map((mod) =>
    FrontmatterSchema.parse(mod.frontmatter)
  )

export const listPosts = async () =>
  allPosts().sort((a, b) => b.date.localeCompare(a.date))

export const getPost = async ({ data }: { data: { slug: string } }) => {
  const entry = Object.entries(modules).find(([, mod]) => {
    const parsed = FrontmatterSchema.safeParse(mod.frontmatter)
    return parsed.success && parsed.data.slug === data.slug
  })
  if (!entry) throw new Error('NOT_FOUND')
  const [, mod] = entry
  return {
    Component: mod.default,
    meta: FrontmatterSchema.parse(mod.frontmatter),
  }
}

export const _inputSchema = z.object({ slug: z.string() })