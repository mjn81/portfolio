import { notFound } from "next/navigation"
import type { ReactNode } from "react"
import { getPostBySlug } from "@/lib/content"

// The post is looked up here, above the page's loading skeleton, so a missing post
// answers with a real 404 status: once the skeleton streams, the status is fixed at 200.
// The blog list's skeleton lives in blog/(index) for the same reason. Metadata for each
// post is generated in page.tsx from the same (cached) query.
export default async function PostLayout({ children, params }: { children: ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!(await getPostBySlug(slug))) notFound()
  return children
}
