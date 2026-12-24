import type { Metadata } from "next"
import { notFound } from "next/navigation"
import ArticleView from "@/components/site/article-view"
import { PROFILE } from "@/data/profile"
import { getPostBySlug, getPublishedPosts } from "@/lib/content"
import { JsonLd } from "@/components/seo/json-ld"
import { OG_IMAGE, SITE_NAME, SITE_URL, alternates, postDescription, postJsonLd } from "@/lib/seo"

export const revalidate = 300

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = await getPostBySlug(slug)
  if (!post) return { title: "Post not found", robots: { index: false, follow: true } }

  const title = post.meta_title || post.title
  const description = postDescription(post)
  const image = post.og_image_url || post.image || OG_IMAGE
  const author = post.author?.name || PROFILE.name
  const keywords = post.seo_keywords ? post.seo_keywords.split(",").map((k) => k.trim()).filter(Boolean) : post.tags
  return {
    // An SEO title that already names the author is used as written.
    title: title.includes(SITE_NAME) ? { absolute: title } : title,
    description,
    keywords,
    authors: [{ name: author, url: SITE_URL }],
    alternates: alternates(post.seo_canonical_url || `/blog/${slug}`),
    openGraph: {
      type: "article",
      title: post.og_title || title,
      description: post.og_description || description,
      url: `/blog/${slug}`,
      siteName: SITE_NAME,
      locale: "en_US",
      publishedTime: post.published_at || undefined,
      modifiedTime: post.updated_at || post.published_at || undefined,
      authors: [author],
      section: post.tags[0],
      tags: post.tags,
      images: [{ url: image, alt: post.image_alt_text || title }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.og_title || title,
      description: post.og_description || description,
      images: [{ url: image, alt: post.image_alt_text || title }],
    },
  }
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params
  const [post, all] = await Promise.all([getPostBySlug(slug), getPublishedPosts(200)])
  if (!post) notFound()

  const index = all.findIndex((p) => p.slug === post.slug)
  const newer = index > 0 ? all[index - 1] : null
  const older = index >= 0 && index < all.length - 1 ? all[index + 1] : null
  return (
    <>
      <JsonLd data={postJsonLd(post)} />
      <ArticleView post={post} older={older} newer={newer} />
    </>
  )
}
