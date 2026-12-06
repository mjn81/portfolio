import type { Metadata } from "next"
import { notFound } from "next/navigation"
import ArticleView from "@/components/site/article-view"
import { PROFILE } from "@/data/profile"
import { getPostBySlug, getPublishedPosts } from "@/lib/content"

export const revalidate = 300

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = await getPostBySlug(slug)
  if (!post) return { title: "Post not found" }

  const title = post.meta_title || post.title
  const description = post.meta_description || post.excerpt || undefined
  const image = post.og_image_url || post.image
  return {
    title,
    description,
    keywords: post.seo_keywords ? post.seo_keywords.split(",").map((k) => k.trim()) : post.tags,
    authors: [{ name: post.author?.name || PROFILE.name }],
    alternates: { canonical: post.seo_canonical_url || `/blog/${slug}` },
    openGraph: {
      type: "article",
      title: post.og_title || title,
      description: post.og_description || description,
      url: `/blog/${slug}`,
      publishedTime: post.published_at || undefined,
      tags: post.tags,
      images: image ? [{ url: image, alt: post.image_alt_text || title }] : undefined,
    },
    twitter: { card: image ? "summary_large_image" : "summary", title: post.og_title || title, description },
  }
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params
  const [post, all] = await Promise.all([getPostBySlug(slug), getPublishedPosts(200)])
  if (!post) notFound()

  const index = all.findIndex((p) => p.slug === post.slug)
  const newer = index > 0 ? all[index - 1] : null
  const older = index >= 0 && index < all.length - 1 ? all[index + 1] : null
  return <ArticleView post={post} older={older} newer={newer} />
}
