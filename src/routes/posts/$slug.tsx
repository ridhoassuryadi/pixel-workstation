import { createFileRoute, ErrorComponent } from '@tanstack/react-router'
import { getPost } from '~/server/posts'

export const Route = createFileRoute('/posts/$slug')({
  loader: async ({ params }) =>
    await getPost({ data: { slug: params.slug } }),
  component: PostDetail,
  errorComponent: ErrorComponent,
})

function PostDetail() {
  const { Component, meta } = Route.useLoaderData()
  return (
    <article className="post-detail">
      <header>
        <h1>{meta.title}</h1>
        <time dateTime={meta.date}>{meta.date.slice(0, 10)}</time>
      </header>
      <Component />
    </article>
  )
}