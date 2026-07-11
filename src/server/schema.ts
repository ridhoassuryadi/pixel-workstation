import { z } from 'zod'

export const FrontmatterSchema = z.object({
  title: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/, 'slug must be kebab-case'),
  date: z.string().datetime(),
  tags: z.array(z.string()).default([]),
  excerpt: z.string().optional(),
})

export type Frontmatter = z.infer<typeof FrontmatterSchema>