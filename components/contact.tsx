"use client"

import type React from "react"
import { useState } from "react"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/use-toast"
import { Send, Github, Linkedin, Loader2 } from "lucide-react"
import RotatingEarth from "@/components/ui/wireframe-dotted-globe"

const Contact = () => {
  const { toast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  })

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target
    setFormData((prev) => ({ ...prev, [id]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      })

      const result = await response.json()

      if (!response.ok) {
        let errorDetail = result.error || "Unknown error"
        if (result.details) {
          errorDetail = Object.entries(result.details)
            .map(([field, fieldErrors]: [string, any]) => `${field}: ${fieldErrors._errors.join(", ")}`)
            .join("; ")
        }
        throw new Error(errorDetail)
      }

      toast({
        title: "Message Sent!",
        description: "Thank you for contacting me. I'll get back to you soon.",
      })
      setFormData({ name: "", email: "", subject: "", message: "" })
    } catch (error: any) {
      console.error("Contact form submission error:", error)
      toast({
        title: "Submission Failed",
        description: error.message || "Could not send message. Please try again later.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section id="contact" className="py-24 relative overflow-hidden">
      {/* Globe as background — right side, bigger, tilted */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/2 right-0 -translate-y-1/2 translate-x-1/4 w-[900px] h-[900px] md:w-[1200px] md:h-[1200px] pointer-events-none opacity-50">
          <RotatingEarth />
        </div>
      </div>

      {/* Gradient overlay for readability */}
      <div className="absolute inset-0 bg-gradient-to-r from-background via-background/70 to-transparent pointer-events-none" />

      <div className="container mx-auto px-4 relative z-10">

        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <span className="section-label">Connect</span>
          <h2 className="text-4xl md:text-5xl font-display font-bold tracking-tight mt-3 text-foreground">
            Get In Touch
          </h2>
        </motion.div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20 max-w-7xl mx-auto items-start">

          {/* Left Column: Statement & Details */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-5 flex flex-col gap-8"
          >
            <h3 className="text-3xl md:text-4xl font-display font-bold text-foreground leading-[1.15]">
              Let's build <br />
              something great <br />
              together.
            </h3>

            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] font-code uppercase tracking-wider text-muted-foreground">Direct Email</span>
              <a
                href="mailto:mjndev1831@gmail.com"
                className="text-lg md:text-xl font-display font-semibold text-primary hover:text-foreground transition-colors break-all"
              >
                mjndev1831@gmail.com
              </a>
            </div>

            <div className="flex flex-col gap-3">
              <span className="text-[10px] font-code uppercase tracking-wider text-muted-foreground">Connect</span>
              <div className="flex gap-4">
                <a
                  href="https://github.com/mjn81"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-3 px-4 rounded-xl border border-border/40 bg-card/30 backdrop-blur-sm hover:border-foreground/30 flex items-center justify-center gap-2 text-sm font-medium transition-all"
                >
                  <Github className="h-4 w-4 text-muted-foreground" />
                  <span className="font-code text-xs text-foreground">GitHub</span>
                </a>
                <a
                  href="https://www.linkedin.com/in/mohammad-javad-najafi-670ba0235/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-3 px-4 rounded-xl border border-border/40 bg-card/30 backdrop-blur-sm hover:border-foreground/30 flex items-center justify-center gap-2 text-sm font-medium transition-all"
                >
                  <Linkedin className="h-4 w-4 text-muted-foreground" />
                  <span className="font-code text-xs text-foreground">LinkedIn</span>
                </a>
              </div>
            </div>
          </motion.div>

          {/* Right Column: Form */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7 bg-card/30 border border-border/40 backdrop-blur-md rounded-2xl p-6 md:p-8"
          >
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                {/* Name */}
                <div className="relative border-b border-border/40 py-1.5 focus-within:border-foreground/50 transition-colors">
                  <label htmlFor="name" className="text-[10px] font-code uppercase tracking-wider text-muted-foreground">Your Name</label>
                  <Input
                    id="name"
                    required
                    className="bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 px-0 py-1 text-sm h-8 faint-placeholder"
                    placeholder="John Doe"
                    value={formData.name}
                    onChange={handleInputChange}
                    disabled={isSubmitting}
                  />
                </div>

                {/* Email */}
                <div className="relative border-b border-border/40 py-1.5 focus-within:border-foreground/50 transition-colors">
                  <label htmlFor="email" className="text-[10px] font-code uppercase tracking-wider text-muted-foreground">Your Email</label>
                  <Input
                    id="email"
                    type="email"
                    required
                    className="bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 px-0 py-1 text-sm h-8 faint-placeholder"
                    placeholder="john@example.com"
                    value={formData.email}
                    onChange={handleInputChange}
                    disabled={isSubmitting}
                  />
                </div>
              </div>

              {/* Subject */}
              <div className="relative border-b border-border/40 py-1.5 focus-within:border-foreground/50 transition-colors">
                <label htmlFor="subject" className="text-[10px] font-code uppercase tracking-wider text-muted-foreground">Subject</label>
                <Input
                  id="subject"
                  required
                  className="bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 px-0 py-1 text-sm h-8 faint-placeholder"
                  placeholder="Partnership, project, hire..."
                  value={formData.subject}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                />
              </div>

              {/* Message */}
              <div className="relative border-b border-border/40 py-1.5 focus-within:border-foreground/50 transition-colors">
                <label htmlFor="message" className="text-[10px] font-code uppercase tracking-wider text-muted-foreground">Message</label>
                <Textarea
                  id="message"
                  required
                  rows={4}
                  className="bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 px-0 py-2 text-sm min-h-[100px] resize-none faint-placeholder"
                  placeholder="Tell me about your project..."
                  value={formData.message}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                />
              </div>

              {/* Submit */}
              <Button type="submit" className="w-full bg-foreground text-background hover:bg-foreground/90 group relative overflow-hidden h-11 transition-all" disabled={isSubmitting}>
                {isSubmitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Send className="mr-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                )}
                <span className="font-semibold text-sm">{isSubmitting ? "Sending..." : "Send Message"}</span>
              </Button>
            </form>
          </motion.div>

        </div>
      </div>
    </section>
  )
}

export default Contact
