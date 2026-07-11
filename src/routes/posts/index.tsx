import { createFileRoute, Link } from '@tanstack/react-router'
import { listPosts } from '~/server/posts'

export const Route = createFileRoute('/posts/')({
  loader: async () => await listPosts(),
  component: PostsIndex,
})

function PostsIndex() {
  const posts = Route.useLoaderData()

  return (
    <ul className="posts-list">
      {posts.map((p) => (
        <li key={p.slug}>
          <Link to="/posts/$slug" params={{ slug: p.slug }}>
            {p.title}
          </Link>
          <time dateTime={p.date}>{p.date.slice(0, 10)}</time>
        </li>
      ))}
    </ul>
  )
}