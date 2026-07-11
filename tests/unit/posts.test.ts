import { describe, it, expect, vi } from 'vitest'

vi.mock('@tanstack/start-client-core', () => ({
  createServerFn: () => ({
    handler: (fn: unknown) => fn,
    validator: () => ({
      handler: (fn: unknown) => fn,
    }),
  }),
}))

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