"use client"

import { motion } from "framer-motion"
import { InfiniteMovingCards } from "@/components/ui/infinite-moving-cards"
import { GlowingEffect } from "@/components/ui/glowing-effect"
import { Code2, Terminal, Database, Cpu, Cloud, GitFork, BarChart3 } from "lucide-react"

const skillCategories = [
  {
    title: "Programming Languages",
    skills: ["JavaScript", "TypeScript", "Python", "Go"],
    featured: false,
    className: "lg:col-span-1",
    icon: Code2,
  },
  {
    title: "Web Development",
    skills: ["React", "Next.js", "Node.js", "Express", "NestJS", "GraphQL", "REST API"],
    featured: false,
    className: "lg:col-span-1",
    icon: Terminal,
  },
  {
    title: "Databases",
    skills: ["SQL", "MongoDB", "PostgreSQL", "MySQL", "Redis", "Neo4j"],
    featured: false,
    className: "lg:col-span-1",
    icon: Database,
  },
  {
    title: "Artificial Intelligence",
    skills: [
      "Machine Learning",
      "Deep Learning",
      "NLP",
      "Computer Vision",
      "LLMs",
      "Multi-modal AI",
      "Agent-based AI",
      "Automated Speech Recognition",
    ],
    featured: true,
    className: "md:col-span-2 lg:col-span-2 border-primary/20",
    icon: Cpu,
  },
  {
    title: "DevOps & Cloud",
    skills: ["Docker", "Kubernetes", "AWS", "CI/CD", "OpenTelemetry"],
    featured: false,
    className: "lg:col-span-1",
    icon: Cloud,
  },
  {
    title: "Architecture",
    skills: [
      "Microservices",
      "Serverless",
      "Event-Driven Architecture",
      "Edge Computing",
      "System Design",
      "API Design",
      "Domain-Driven Design (DDD)",
    ],
    featured: true,
    className: "md:col-span-2 lg:col-span-2 border-primary/20",
    icon: GitFork,
  },
  {
    title: "Data Science",
    skills: ["Data Analysis", "Data Visualization", "Statistical Modeling"],
    featured: false,
    className: "lg:col-span-1",
    icon: BarChart3,
  },
]

// Flatten all skills for the InfiniteMovingCards marquee
const allSkills = skillCategories.flatMap((category) =>
  category.skills.map((skill) => ({
    name: skill,
    category: category.title.split(" ")[0], // short category name
  }))
)

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" },
  },
}

const Skills = () => {
  return (
    <section className="py-24 bg-transparent relative overflow-hidden">
      {/* Subtle gradient background */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-surface/20 to-background pointer-events-none" />
      {/* Accent glow */}
      <div className="absolute top-1/2 right-0 w-96 h-96 bg-primary/3 rounded-full blur-[120px] pointer-events-none" />

      <div className="container mx-auto px-4 relative z-10">
        
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <span className="section-label">Capabilities</span>
          <h2 className="text-4xl md:text-5xl font-display font-bold tracking-tight mt-3 text-foreground">
            Core Competencies
          </h2>
        </motion.div>

        {/* Bento Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16"
        >
          {skillCategories.map((category, index) => {
            const isFeatured = category.featured

            return (
              <motion.div
                key={index}
                variants={itemVariants}
                className={category.className}
              >
                <GlowingEffect
                  glow={true}
                  variant="white"
                  spread={80}
                  blur={24}
                  borderWidth={1.5}
                  className={cn(
                    "h-full",
                    isFeatured && "border-primary/10"
                  )}
                >
                  <div className="p-6 h-full flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-4 mb-4">
                        <h3 className="font-display font-bold text-lg text-foreground">
                          {category.title}
                        </h3>
                        <category.icon className="h-5 w-5 text-gray-400 dark:text-gray-500 shrink-0" />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {category.skills.map((skill, skillIndex) => (
                          <span
                            key={skillIndex}
                            className={cn(
                              "px-2.5 py-0.5 border text-[11px] font-code rounded-md transition-all duration-200",
                              isFeatured
                                ? "border-primary/15 bg-primary/5 text-primary/70 dark:text-primary/60 hover:bg-primary/8"
                                : "border-border/40 text-muted-foreground bg-muted/5 hover:text-foreground hover:bg-muted/15"
                            )}
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </GlowingEffect>
              </motion.div>
            )
          })}
        </motion.div>

        {/* Infinite Moving Cards Marquee */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="w-full overflow-hidden py-4 border-t border-border/50"
        >
          <div className="text-center mb-6">
            <span className="text-[10px] font-code uppercase tracking-widest text-muted-foreground">
              Direct Keywords & Tools
            </span>
          </div>
          <InfiniteMovingCards items={allSkills} speed="slow" direction="left" />
        </motion.div>

      </div>
    </section>
  )
}

// Utility to combine classnames dynamically
function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(" ")
}

export default Skills
