import { Outlet, createRootRoute } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { TopBar } from '~/components/TopBar'
import { SidebarLeft } from '~/components/SidebarLeft'
import { SidebarRight } from '~/components/SidebarRight'
import { BottomBar } from '~/components/BottomBar'

export const Route = createRootRoute({
  component: RootLayout,
  errorComponent: ({ error }) => (
    <div className="error-screen">
      <h1>Error</h1>
      <pre>{error.message}</pre>
    </div>
  ),
  notFoundComponent: () => (
    <div className="not-found-screen">
      <h1>404</h1>
      <p>That route is not part of this OS.</p>
    </div>
  ),
})

function RootLayout() {
  return (
    <div className="workstation">
      <TopBar />
      <div className="frame">
        <SidebarLeft />
        <main>
          <Outlet />
        </main>
        <SidebarRight />
      </div>
      <BottomBar />
      <TanStackRouterDevtools />
    </div>
  )
}