import { describe, it, expect } from 'vitest'
import { FrontmatterSchema } from '~/server/schema'

describe('FrontmatterSchema', () => {
  it('accepts a valid frontmatter object', () => {
    const result = FrontmatterSchema.safeParse({
      title: 'Hello',
      slug: 'hello-world',
      date: '2025-01-15T00:00:00.000Z',
      tags: ['intro'],
      excerpt: 'A post.',
    })
    expect(result.success).toBe(true)
  })

  it('rejects a slug with uppercase letters', () => {
    const result = FrontmatterSchema.safeParse({
      title: 'Hello',
      slug: 'Hello-World',
      date: '2025-01-15T00:00:00.000Z',
      tags: [],
    })
    expect(result.success).toBe(false)
  })

  it('fills default tags when missing', () => {
    const result = FrontmatterSchema.parse({
      title: 'Hello',
      slug: 'hello',
      date: '2025-01-15T00:00:00.000Z',
    })
    expect(result.tags).toEqual([])
  })

  it('rejects a non-ISO date', () => {
    const result = FrontmatterSchema.safeParse({
      title: 'Hello',
      slug: 'hello',
      date: 'January 15, 2025',
      tags: [],
    })
    expect(result.success).toBe(false)
  })
})