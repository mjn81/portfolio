"use client"

import type React from "react"
import { useEffect } from "react"
import Navbar from "@/components/navbar"
import Hero from "@/components/hero"
import ProfessionalJourney from "@/components/professional-journey"
import Skills from "@/components/skills"
import Projects from "@/components/projects"
import BlogSection from "@/components/blog-section"
import Contact from "@/components/contact"
import Footer from "@/components/footer"
import LoadingScreen from "@/components/loading-screen"
import ScrollReveal from "@/components/scroll-reveal"
import { usePageLoading } from "@/app/contexts/page-loading-context"

// Section wrapper component to handle alternating backgrounds
const SectionWrapper = ({
  children,
  hasEffect = false,
  id,
}: {
  children: React.ReactNode
  hasEffect?: boolean
  id?: string
}) => (
  <div
    id={id}
    className={`relative ${
      hasEffect ? "bg-surface/30" : "bg-background"
    }`}
  >
    {children}
  </div>
)

export default function Home() {
  const { isPageLoading, setIsPageLoading } = usePageLoading();

  // Update the useEffect that handles loading state
  useEffect(() => {
    // Set initial body overflow to hidden
    document.body.style.overflow = "hidden"

    // Simulate loading time - reduced for faster first-paint feel
    const timer = setTimeout(() => {
      setIsPageLoading(false);
      // Ensure body overflow is reset to auto when loading is complete
      document.body.style.overflow = "auto"
    }, 1500) // 1.5 seconds loading time

    return () => {
      clearTimeout(timer)
      // Always ensure body overflow is reset when component unmounts or effect cleans up
      if (typeof document !== 'undefined' && document.body) {
      document.body.style.overflow = "auto"
      }
    }
  }, [setIsPageLoading]);

  // Initialize scroll reveal animations after page load
  useEffect(() => {
    if (!isPageLoading) {
      const revealElements = document.querySelectorAll(
        ".reveal-from-bottom, .reveal-from-left, .reveal-from-right, .reveal-scale",
      )

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("revealed")
              observer.unobserve(entry.target)
            }
          })
        },
        {
          threshold: 0.1,
          rootMargin: "0px 0px -100px 0px",
        },
      )

      revealElements.forEach((element) => {
        observer.observe(element)
      })

      return () => {
        revealElements.forEach((element) => {
          observer.unobserve(element)
        })
      }
    }
  }, [isPageLoading])

  return (
    <main className="min-h-screen overflow-hidden">
      {isPageLoading && <LoadingScreen />}
      <Navbar notMain={false} />

      {/* Hero section - no effect background */}
      <SectionWrapper id="home">
        <Hero />
      </SectionWrapper>

      {/* Professional Journey - with effect background */}
      <SectionWrapper hasEffect id="journey">
        <ScrollReveal>
          <ProfessionalJourney />
        </ScrollReveal>
      </SectionWrapper>

      {/* Skills section - no effect background */}
      <SectionWrapper id="skills">
        <ScrollReveal animation="from-right" delay={200}>
          <Skills />
        </ScrollReveal>
      </SectionWrapper>

      {/* Projects section - with effect background */}
      <SectionWrapper hasEffect id="projects">
        <ScrollReveal animation="from-left" delay={200}>
          <Projects />
        </ScrollReveal>
      </SectionWrapper>

      {/* Blog section - no effect background */}
      <SectionWrapper id="blog">
        <ScrollReveal animation="scale" delay={200}>
          <BlogSection />
        </ScrollReveal>
      </SectionWrapper>

      {/* Contact section - with effect background */}
      <SectionWrapper hasEffect id="contact">
        <ScrollReveal>
          <Contact />
        </ScrollReveal>
      </SectionWrapper>

      <Footer />
    </main>
  )
}
