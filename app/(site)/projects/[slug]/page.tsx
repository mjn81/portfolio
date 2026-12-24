import type { Metadata } from "next"
import { notFound } from "next/navigation"
import ProjectView from "@/components/site/project-view"
import { JsonLd } from "@/components/seo/json-ld"
import { PROJECT_DETAILS } from "@/data/project-details"
import { getProjectBySlug, getPublishedProjects } from "@/lib/content"
import { OG_IMAGE, SITE_NAME, projectJsonLd, summarize } from "@/lib/seo"

export const revalidate = 300

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  const projects = await getPublishedProjects()
  return projects.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const project = await getProjectBySlug(slug)
  if (!project) return { title: "Project not found", robots: { index: false, follow: true } }

  const detail = PROJECT_DETAILS[project.slug]
  const description = detail?.summary || summarize(project.description) || `${project.title}, a project by ${SITE_NAME}.`
  const image = project.image_url || OG_IMAGE
  const alt = project.image_alt_text || project.title
  return {
    title: project.name,
    description,
    keywords: project.tags,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: {
      type: "website",
      title: `${project.name} | ${SITE_NAME}`,
      description,
      url: `/projects/${project.slug}`,
      siteName: SITE_NAME,
      locale: "en_US",
      images: [{ url: image, alt }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${project.name} | ${SITE_NAME}`,
      description,
      images: [{ url: image, alt }],
    },
  }
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params
  const [project, all] = await Promise.all([getProjectBySlug(slug), getPublishedProjects()])
  if (!project) notFound()

  const detail = PROJECT_DETAILS[project.slug]
  const index = all.findIndex((p) => p.slug === project.slug)
  const next = all.length > 1 ? all[(index + 1) % all.length] : null
  return (
    <>
      <JsonLd data={projectJsonLd(project, detail)} />
      <ProjectView project={project} detail={detail} next={next} />
    </>
  )
}
