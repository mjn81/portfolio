import type { Metadata } from "next"
import { Heading, TimelineList, d, px } from "@/components/site/home-sections"
import { ACADEMIC, EXPERIENCE, STACK } from "@/data/profile"
import { getResumeUrl } from "@/lib/content"
import { JsonLd } from "@/components/seo/json-ld"
import { SITE_NAME, aboutJsonLd, alternates } from "@/lib/seo"

const description = `About ${SITE_NAME}, a software and AI engineer in Tehran: where I've worked and studied, and the tools I use.`

export const metadata: Metadata = {
  title: "About",
  description,
  alternates: alternates("/about"),
  openGraph: { title: `About | ${SITE_NAME}`, description, url: "/about", siteName: SITE_NAME, type: "profile" },
}

export const revalidate = 300

export default async function AboutPage() {
  const resumeUrl = await getResumeUrl()
  return (
    <main>
      <JsonLd data={aboutJsonLd()} />
      <section className={`${px} pt-10`}>
        <Heading as="h1" className="rev">About me</Heading>
        <div className="site-rule rev mt-7" style={d(60)} />
        <p className="slab rev mt-8 max-w-[780px] text-[clamp(20px,2vw,25px)] leading-[1.6]" style={d(120)}>
          I&apos;m a software and AI engineer in Tehran. Go and Node.js backends, React frontends, native Android and desktop apps, and the AI that runs inside them. Six years in production.
        </p>
        {resumeUrl ? (
          <div className="rev mt-10" style={d(160)}>
            <a href={resumeUrl} target="_blank" rel="noopener noreferrer" className="pbtn">Download my CV</a>
          </div>
        ) : null}
      </section>

      <section className={`${px} rev pt-24`} style={d(200)}>
        <Heading>What I use</Heading>
        <ul className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {STACK.map((s) => (
            <li key={s.area} className="border-2 border-[var(--s-line)] bg-[var(--s-surface)] p-6 shadow-[8px_8px_0_var(--s-fill)]">
              <h3 className="slab text-2xl font-bold">{s.area}</h3>
              <p className="mt-2.5 text-base leading-[1.65] text-[var(--s-muted)]">{s.items}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${px} grid gap-16 pb-28 pt-24 lg:grid-cols-2 lg:gap-20`}>
        <div>
          <Heading>Work</Heading>
          <div className="mt-8">
            <TimelineList items={EXPERIENCE.map((r) => ({ when: r.period, what: `${r.title}, ${r.company}`, note: r.short }))} />
          </div>
        </div>
        <div>
          <Heading>Study and writing</Heading>
          <div className="mt-8">
            <TimelineList items={ACADEMIC.map((a) => ({ when: a.period, what: `${a.title}, ${a.place}`, note: a.note }))} />
          </div>
        </div>
      </section>
    </main>
  )
}
