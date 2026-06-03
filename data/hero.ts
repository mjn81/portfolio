export const HERO_CONFIG = {
  name: "Mohammad Javad Najafi",
  headline: "I build things",
  highlight: "that think.",
  description:
    "Senior Software & AI Engineer crafting premium digital products at the intersection of robust backend engineering and machine intelligence.",
  scrollHint: "Scroll",
} as const

export const HERO_STATS = [
  { value: 10, suffix: "+", label: "Years" },
  { value: 30, suffix: "+", label: "Projects" },
  { value: null as number | null, suffix: "", label: "AI-First", textLabel: "Architecture" },
] as const

export const HERO_CTA = {
  primary: {
    text: "See My Work",
    href: "#journey",
  },
  secondary: {
    text: "Download CV",
    icon: "FileText" as const,
  },
} as const

export const HERO_ANIMATION = {
  textColumn: {
    initial: { opacity: 0, x: -30 },
    animate: { opacity: 1, x: 0 },
    transition: { duration: 0.8, delay: 0.2 },
  },
  terminalColumn: {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, delay: 0.4 },
  },
  scrollHint: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    transition: { duration: 1, delay: 1.5 },
  },
  scrollArrow: {
    y: [0, 6, 0],
    transition: { duration: 1.5, repeat: Infinity, repeatType: "loop" as const },
  },
} as const
