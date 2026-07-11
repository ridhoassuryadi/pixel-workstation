import { z } from 'zod'
import { FrontmatterSchema } from './schema'

type MDXModule = {
  default: unknown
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
  const match = allPosts().find((meta) => meta.slug === data.slug)
  if (!match) throw new Error('NOT_FOUND')
  return match
}

export const _inputSchema = z.object({ slug: z.string() })
