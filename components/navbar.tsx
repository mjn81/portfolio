"use client"

import type React from "react"
import { useState, useEffect } from "react"
import Link from "next/link"
import { Menu, X, Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { motion, AnimatePresence } from "framer-motion"
import { usePathname } from "next/navigation"

const Navbar = ({ notMain = false }: { notMain?: boolean }) => {
  const [isOpen, setIsOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [activeSection, setActiveSection] = useState(notMain ? "blog" : "home")
  const { theme, setTheme } = useTheme()
  const pathname = usePathname()

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setScrolled(true)
      } else {
        setScrolled(false)
      }

      if (notMain && (pathname?.match(/^\/blog$/) || pathname?.match(/^\/blog\//))) {
        setActiveSection("blog")
      } else {
        const sections = document.querySelectorAll("div[id], section[id]")
        const navbarHeight = document.querySelector("nav")?.offsetHeight || 64
        const scrollThresholdForHome = 300

        if (window.scrollY < scrollThresholdForHome) {
          setActiveSection("home")
        } else {
          const currentViewPosition = window.scrollY + navbarHeight + 10
          let newActiveSectionFound = ""

          for (const section of Array.from(sections)) {
            const htmlSection = section as HTMLElement
            const sectionId = htmlSection.id
            if (!sectionId) continue

            const sectionTop = htmlSection.offsetTop
            const sectionHeight = htmlSection.offsetHeight

            if (
              currentViewPosition >= sectionTop &&
              currentViewPosition < sectionTop + sectionHeight
            ) {
              newActiveSectionFound = sectionId
              break
            }
          }

          if (newActiveSectionFound && activeSection !== newActiveSectionFound) {
            setActiveSection(newActiveSectionFound)
          }
        }
      }
    }

    handleScroll()
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [notMain, pathname, activeSection])

  const toggleMenu = () => {
    setIsOpen(!isOpen)
  }

  // Prevent scroll when mobile menu is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = ""
    }
    return () => {
      document.body.style.overflow = ""
    }
  }, [isOpen])

  const navLinks = [
    { name: "Home", href: notMain ? "/" : "#home" },
    { name: "Journey", href: notMain ? "/#journey" : "#journey" },
    { name: "Skills", href: notMain ? "/#skills" : "#skills" },
    { name: "Projects", href: notMain ? "/#projects" : "#projects" },
    { name: "Blog", href: notMain ? "/blog" : "#blog" },
    { name: "Contact", href: notMain ? "/#contact" : "#contact" },
  ]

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
      if (isOpen) {
        setIsOpen(false)
      }
    }
  }

  return (
    <nav
      className={`fixed w-full z-50 transition-all duration-300 ${
        scrolled
          ? "bg-background/60 backdrop-blur-xl border-b border-border/30"
          : "bg-transparent border-b border-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Link href="/" className="text-lg font-display font-bold tracking-tight text-foreground transition-colors hover:text-primary">
              MJN
            </Link>
          </motion.div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1">
            {navLinks.map((link, index) => {
              const sectionId = link.href.startsWith("#") ? link.href.substring(1) : link.href.substring(1)
              const isActive = activeSection === sectionId || (link.name === "Home" && activeSection === "home")

              return (
                <motion.div
                  key={link.name}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.04 }}
                >
                  <Link
                    href={link.href}
                    className={`text-[13px] font-medium transition-colors px-3 py-2 rounded-md ${
                      isActive ? "text-primary" : "text-foreground/50 hover:text-foreground/80"
                    }`}
                    onClick={(e) => handleNavClick(e, link.href)}
                  >
                    {link.name}
                  </Link>
                </motion.div>
              )
            })}

            {/* Theme Toggle Button */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="h-8 w-8 rounded-md flex items-center justify-center hover:bg-muted/30 transition-colors ml-2"
                aria-label="Toggle theme"
              >
                <div className="relative w-4 h-4 flex items-center justify-center">
                  <Sun className="h-3.5 w-3.5 text-accent rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                  <Moon className="absolute h-3.5 w-3.5 text-primary rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                </div>
              </motion.button>
            </motion.div>
          </div>

          {/* Mobile Right Controls */}
          <div className="md:hidden flex items-center gap-3">
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="h-9 w-9 rounded-lg flex items-center justify-center bg-muted/40 border border-border/50 hover:bg-muted transition-colors"
              aria-label="Toggle theme"
            >
              <div className="relative w-5 h-5 flex items-center justify-center">
                <Sun className="h-4 w-4 text-accent rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-4 w-4 text-primary rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
              </div>
            </motion.button>
            <button
              onClick={toggleMenu}
              className="inline-flex items-center justify-center p-2 rounded-lg text-foreground/80 hover:text-primary hover:bg-muted/40 focus:outline-none"
              aria-expanded={isOpen}
            >
              {isOpen ? <X className="block h-5 w-5" /> : <Menu className="block h-5 w-5" />}
            </button>
          </div>

        </div>
      </div>

      {/* Full-Screen Mobile Menu Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-40 bg-background/98 backdrop-blur-2xl md:hidden flex flex-col justify-center px-6"
          >
            <div className="flex flex-col gap-6 text-center">
              {navLinks.map((link, index) => {
                const sectionId = link.href.startsWith("#") ? link.href.substring(1) : link.href.substring(1)
                const isActive = activeSection === sectionId || (link.name === "Home" && activeSection === "home")

                return (
                  <motion.div
                    key={link.name}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Link
                      href={link.href}
                      className={`text-2xl font-display font-semibold tracking-wide transition-colors block py-2 ${
                        isActive ? "text-primary font-bold" : "text-foreground/75 hover:text-primary"
                      }`}
                      onClick={(e) => {
                        handleNavClick(e, link.href)
                        setIsOpen(false)
                      }}
                    >
                      {link.name}
                    </Link>
                  </motion.div>
                )
              })}
            </div>
            
            <div className="absolute bottom-10 left-0 right-0 text-center text-xs text-muted-foreground font-code">
              © {new Date().getFullYear()} Mohammad Javad Najafi
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}

export default Navbar
