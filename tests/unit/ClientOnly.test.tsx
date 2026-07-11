import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import '@testing-library/jest-dom/vitest'
import { ClientOnly } from '~/components/ClientOnly'

afterEach(() => cleanup())

describe('ClientOnly', () => {
  it('renders fallback during SSR (before useEffect fires)', () => {
    const html = renderToString(
      <ClientOnly fallback={<span>loading…</span>}>
        {() => <span>live</span>}
      </ClientOnly>
    )
    expect(html).toContain('loading…')
    expect(html).not.toContain('>live<')
  })

  it('renders children after mount (client-side)', () => {
    render(
      <ClientOnly fallback={<span>loading…</span>}>
        {() => <span>live</span>}
      </ClientOnly>
    )
    expect(screen.getByText('live')).toBeInTheDocument()
  })
})