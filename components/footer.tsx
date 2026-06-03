"use client"

import type React from "react"
import Link from "next/link"
import { Github, Linkedin } from "lucide-react"

const Footer = () => {
  const currentYear = new Date().getFullYear()

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (href.startsWith("#")) {
      e.preventDefault()
      const element = document.querySelector(href)
      if (element) {
        const navbarHeight = document.querySelector("nav")?.offsetHeight || 64
        const elementPosition = element.getBoundingClientRect().top + window.scrollY

        window.scrollTo({
          top: elementPosition - navbarHeight,
          behavior: "smooth",
        })
      }
    }
  }

  return (
    <footer className="bg-background border-t border-border/30 py-8 relative overflow-hidden">
      <div className="container mx-auto px-4 relative z-10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          
          {/* Logo & Info */}
          <div className="flex flex-col items-center md:items-start gap-1">
            <Link href="/" className="text-base font-display font-bold text-foreground">
              MJN
            </Link>
            <p className="text-[10px] text-muted-foreground font-code uppercase tracking-wider">
              I build things that think.
            </p>
          </div>

          {/* Inline Navigation */}
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs font-medium text-muted-foreground">
            <Link href="#home" onClick={(e) => handleNavClick(e, "#home")} className="hover:text-primary transition-colors">Home</Link>
            <Link href="#journey" onClick={(e) => handleNavClick(e, "#journey")} className="hover:text-primary transition-colors">Journey</Link>
            <Link href="#skills" onClick={(e) => handleNavClick(e, "#skills")} className="hover:text-primary transition-colors">Skills</Link>
            <Link href="#projects" onClick={(e) => handleNavClick(e, "#projects")} className="hover:text-primary transition-colors">Projects</Link>
            <Link href="/blog" className="hover:text-primary transition-colors">Blog</Link>
            <Link href="#contact" onClick={(e) => handleNavClick(e, "#contact")} className="hover:text-primary transition-colors">Contact</Link>
          </div>

          {/* Social Links & Copyright */}
          <div className="flex items-center gap-4">
            <div className="flex gap-2">
              <a
                href="https://github.com/mjn81"
                target="_blank"
                rel="noopener noreferrer"
                className="w-7 h-7 rounded-lg bg-muted/20 border border-border/30 flex items-center justify-center hover:bg-primary/10 hover:text-primary transition-all"
                aria-label="GitHub"
              >
                <Github className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://www.linkedin.com/in/mohammad-javad-najafi-670ba0235/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-7 h-7 rounded-lg bg-muted/20 border border-border/30 flex items-center justify-center hover:bg-primary/10 hover:text-primary transition-all"
                aria-label="LinkedIn"
              >
                <Linkedin className="h-3.5 w-3.5" />
              </a>
            </div>
            <span className="text-[11px] text-muted-foreground font-code border-l border-border pl-4">
              © {currentYear} Mohammad Javad Najafi
            </span>
          </div>

        </div>
      </div>
    </footer>
  )
}

export default Footer
