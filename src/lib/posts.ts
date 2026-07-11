export type { Frontmatter } from '~/server/schema'

export type PostListItem = Pick<
  import('~/server/schema').Frontmatter,
  'slug' | 'title' | 'date' | 'excerpt'
>

export const POSTS_GLOB = '/src/content/posts/*.mdx' as const