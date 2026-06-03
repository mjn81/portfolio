"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { GlowingEffect } from "@/components/ui/glowing-effect"
import { ExternalLink, Github, Loader2, AlertTriangle } from "lucide-react"
import Image from "next/image"
import { Project } from "@/types/project"

// Featured Banner Component (first project)
const FeaturedProject = ({ project }: { project: Project }) => {
  return (
    <div className="mb-16">
      <GlowingEffect
        glow={true}
        variant="white"
        spread={100}
        blur={28}
        borderWidth={1.5}
      >
        <div className="flex flex-col lg:flex-row gap-8 p-6 md:p-8">
          <div className="flex-1 flex flex-col justify-between">
            <div>
              <span className="section-label mb-2 block text-xs">Featured Project</span>
              <h3 className="text-2xl md:text-3xl font-display font-bold text-foreground mb-4">
                {project.title}
              </h3>
              <p className="text-sm md:text-base text-muted-foreground/90 leading-relaxed mb-6 font-sans">
                {project.description}
              </p>

              {project.tags && Array.isArray(project.tags) && project.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-6">
                  {project.tags.map((tag, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-0.5 border border-border/60 bg-muted/10 text-muted-foreground hover:text-foreground font-code text-[11px] rounded-md transition-colors"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-6 pt-4 border-t border-border/30">
              {project.github_link && (
                <a
                  href={project.github_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-code flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <Github className="h-4 w-4" />
                  <span>Source Code</span>
                </a>
              )}
              
              {project.demo_link && project.demo_link !== "#" && (
                <a
                  href={project.demo_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-code flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors ml-auto lg:ml-0"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Live Demo</span>
                </a>
              )}
            </div>
          </div>

          <div className="flex-1 relative h-64 md:h-80 lg:h-auto min-h-[250px] md:min-h-[300px] rounded-lg overflow-hidden border border-border/50 bg-muted/20">
            <Image
              src={project.image_url || "/placeholder-project.svg"}
              alt={project.image_alt_text || project.title}
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 50vw"
              priority
            />
          </div>
        </div>
      </GlowingEffect>
    </div>
  )
}

// Flat Project Card Component with scale & border lift
const ProjectCard = ({ project, index }: { project: Project; index: number }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
    >
      <GlowingEffect
        glow={true}
        variant="white"
        spread={80}
        blur={20}
        borderWidth={1.5}
        className="h-full"
      >
        <div className="p-5 flex flex-col justify-between h-full">
          <div>
            {/* Project Image */}
            <div className="relative w-full h-48 overflow-hidden rounded-lg border border-border/30 mb-4 bg-muted/10">
              <Image
                src={project.image_url || "/placeholder-project.svg"}
                alt={project.image_alt_text || project.title}
                fill
                className="object-cover transition-transform duration-500 group-hover:scale-105"
                sizes="(max-width: 768px) 100vw, 33vw"
              />
            </div>

            {/* Text Details */}
            <h4 className="text-lg font-display font-bold text-foreground mb-1.5 line-clamp-1 group-hover:text-primary transition-colors duration-200">
              {project.title}
            </h4>
            
            <p className="text-xs text-muted-foreground/90 leading-relaxed mb-4 line-clamp-3 font-sans">
              {project.description}
            </p>
          </div>

          <div className="mt-auto">
            {/* Tags */}
            {project.tags && Array.isArray(project.tags) && project.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-5 mt-2">
                {project.tags.slice(0, 4).map((tag, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 border border-border/40 bg-muted/5 text-muted-foreground font-code text-[10px] rounded-md"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-between items-center w-full pt-3 border-t border-border/30">
              {project.github_link ? (
                <a
                  href={project.github_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-code flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <Github className="h-4 w-4" />
                  <span>Source</span>
                </a>
              ) : (
                <div />
              )}

              {project.demo_link && project.demo_link !== "#" && (
                <a
                  href={project.demo_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-code flex items-center gap-1.5 text-muted-foreground hover:text-primary transition-colors"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Live Demo</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </GlowingEffect>
    </motion.div>
  )
}

const Projects = () => {
  const [projects, setProjects] = useState<Project[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchProjects = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await fetch("/api/projects?sort=sort_order&order=desc")
        if (!response.ok) {
          throw new Error("Failed to fetch projects. Please try again later.")
        }
        const data = await response.json()
        setProjects(data || [])
      } catch (err) {
        console.error("Error fetching projects:", err)
        setError(err instanceof Error ? err.message : "An unexpected error occurred.")
        setProjects([])
      } finally {
        setIsLoading(false)
      }
    }
    fetchProjects()
  }, [])

  return (
    <section className="py-24 bg-transparent relative overflow-hidden">
      {/* Subtle gradient background */}
      <div className="absolute inset-0 bg-gradient-to-b from-surface/20 via-background to-background pointer-events-none" />
      {/* Accent glow */}
      <div className="absolute bottom-1/3 left-0 w-96 h-96 bg-accent/3 rounded-full blur-[120px] pointer-events-none" />

      <div className="container mx-auto px-4 relative z-10">
        
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <span className="section-label">My Work</span>
          <h2 className="text-4xl md:text-5xl font-display font-bold tracking-tight mt-3 text-foreground">
            Featured Projects
          </h2>
        </motion.div>

        {isLoading && (
          <div className="flex flex-col justify-center items-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-muted-foreground/50 mb-3" />
            <p className="text-sm font-code text-muted-foreground">Loading projects...</p>
          </div>
        )}

        {error && (
          <div className="flex flex-col items-center justify-center py-10 max-w-lg mx-auto text-center bg-destructive/5 p-6 rounded-xl border border-destructive/20 shadow-sm">
            <AlertTriangle className="h-10 w-10 text-destructive mb-3 animate-bounce" />
            <h3 className="text-lg font-display font-semibold text-destructive mb-1">Could not load projects</h3>
            <p className="text-xs text-destructive/80 mb-6">{error}</p>
            <Button variant="outline" size="sm" onClick={() => window.location.reload()}>Try Again</Button>
          </div>
        )}

        {!isLoading && !error && projects.length === 0 && (
          <div className="text-center py-20">
            <h3 className="text-lg font-display font-semibold text-muted-foreground">No projects to display yet.</h3>
            <p className="text-xs text-muted-foreground mt-1">Please check back later!</p>
          </div>
        )}

        {!isLoading && !error && projects.length > 0 && (
          <div>
            {/* 1. First project as Featured Banner */}
            <FeaturedProject project={projects[0]} />

            {/* 2. Remaining projects in a grid of Flat cards */}
            {projects.length > 1 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {projects.slice(1).map((project, i) => (
                  <ProjectCard key={project.id} project={project} index={i} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

export default Projects
