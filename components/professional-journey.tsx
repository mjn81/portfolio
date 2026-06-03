"use client"

import { motion } from "framer-motion"
import { Briefcase } from "lucide-react"
import { GlowingEffect } from "@/components/ui/glowing-effect"
import { experiences, type ExperienceProps } from "@/data/journey"

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.15,
    },
  },
}

const cardVariants = {
  hidden: {
    opacity: 0,
    y: 40,
    filter: "blur(10px)",
    scale: 0.97,
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    scale: 1,
    transition: {
      duration: 0.6,
      ease: [0.25, 0.46, 0.45, 0.94],
    },
  },
}

const ExperienceCard = ({ role, company, description, skills, year, index }: ExperienceProps) => {
  const yearLabel = year.split(" - ").pop()?.trim() || year
  const startYear = year.split(" - ")[0]?.replace(/^\w+\s/, "") || year

  return (
    <motion.div
      variants={cardVariants}
      className="relative grid grid-cols-[100px_1fr] md:grid-cols-[140px_1fr] gap-4 md:gap-8 items-start"
    >
      {/* Year column */}
      <div className="flex flex-col items-end pt-1">
        <span className="text-2xl md:text-3xl font-display font-bold text-foreground/20 leading-none">
          {startYear}
        </span>
        <span className="text-[10px] font-code text-muted-foreground/40 uppercase tracking-wider mt-1">
          {year}
        </span>
      </div>

      {/* Card */}
      <GlowingEffect
        glow={true}
        variant="default"
        spread={80}
        blur={20}
        borderWidth={1.5}
        className="overflow-hidden"
      >
        {/* Year watermark — bottom right */}
        <span
          className="absolute bottom-1 right-3 text-6xl md:text-8xl font-display font-bold select-none pointer-events-none leading-none tracking-tighter text-foreground/[0.03]"
        >
          {yearLabel}
        </span>

        <div className="relative z-10 p-5 md:p-6">
          <h3 className="text-xl md:text-2xl font-display font-bold text-foreground mb-1 group-hover:text-primary transition-colors">
            {role}
          </h3>

          <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-3 font-sans">
            <Briefcase className="h-3.5 w-3.5" />
            <span>{company}</span>
          </div>

          <p className="text-sm text-muted-foreground/70 leading-relaxed mb-4 max-w-xl font-sans">
            {description}
          </p>

          <div className="flex flex-wrap gap-1.5">
            {skills.map((skill, skillIndex) => (
              <span
                key={skillIndex}
                className="px-2 py-0.5 border border-border/25 bg-muted/8 text-muted-foreground text-[10px] font-code rounded-md"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      </GlowingEffect>
    </motion.div>
  )
}

const ProfessionalJourney = () => {
  return (
    <section className="py-24 bg-transparent relative overflow-hidden">
      {/* Subtle gradient background */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-surface/30 to-background pointer-events-none" />

      <div className="container mx-auto px-4 relative z-10">

        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <span className="section-label">My Path</span>
          <h2 className="text-4xl md:text-5xl font-display font-bold tracking-tight mt-3 text-foreground">
            Professional Journey
          </h2>
        </motion.div>

        {/* Vertical timeline */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, margin: "-80px" }}
          className="max-w-4xl mx-auto"
        >
          <div className="space-y-8">
            {experiences.map((exp, index) => (
              <ExperienceCard
                key={index}
                year={exp.year}
                role={exp.role}
                company={exp.company}
                description={exp.description}
                skills={exp.skills}
                index={index}
              />
            ))}
          </div>
        </motion.div>

      </div>
    </section>
  )
}

export default ProfessionalJourney
