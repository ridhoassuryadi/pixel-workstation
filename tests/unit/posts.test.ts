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