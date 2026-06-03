export type TerminalLine = {
  type: "command" | "output" | "error" | "info"
  text: string
}

export const COMMANDS: Record<string, TerminalLine[]> = {
  help: [
    { type: "info", text: "Available commands:" },
    { type: "output", text: "  about      — Who am I" },
    { type: "output", text: "  skills     — Tech stack" },
    { type: "output", text: "  projects   — Featured work" },
    { type: "output", text: "  contact    — Get in touch" },
    { type: "output", text: "  status     — Current status" },
    { type: "output", text: "  clear      — Clear terminal" },
    { type: "output", text: "  help       — Show this message" },
  ],
  about: [
    { type: "output", text: "Mohammad Javad Najafi" },
    { type: "output", text: "Senior Software & AI Engineer" },
    { type: "output", text: "Building at the intersection of" },
    { type: "output", text: "robust backend engineering & ML." },
  ],
  skills: [
    { type: "output", text: "TypeScript  Go  Python  Rust" },
    { type: "output", text: "React  Next.js  Node.js" },
    { type: "output", text: "PostgreSQL  Redis  Docker  K8s" },
    { type: "output", text: "PyTorch  TensorFlow  LLMs" },
  ],
  projects: [
    { type: "output", text: "→ 30+ projects shipped" },
    { type: "output", text: "→ AI-first architecture" },
    { type: "output", text: "→ Open source contributor" },
    { type: "output", text: "Type 'scroll down' to see them!" },
  ],
  contact: [
    { type: "output", text: "Email:  hello@najafi.dev" },
    { type: "output", text: "GitHub: github.com/mjnajafi" },
    { type: "output", text: "LinkedIn: linkedin.com/in/mjnajafi" },
  ],
  status: [
    { type: "output", text: "● open_to_work" },
    { type: "output", text: "Available for freelance & full-time" },
  ],
  clear: [] as TerminalLine[],
}

export const AUTO_PLAY_LINES: TerminalLine[] = [
  { type: "command", text: "cat developer.json" },
  { type: "output", text: "{" },
  { type: "output", text: "  \"name\": \"Mohammad Javad Najafi\"," },
  { type: "output", text: "  \"role\": \"AI & Full Stack Software Engineer\"," },
  { type: "output", text: "  \"stack\": [\"TypeScript\", \"Go\", \"Python\"]," },
  { type: "output", text: "  \"status\": \"open_to_work\"" },
  { type: "output", text: "}" },
]

export const TERMINAL_CONFIG = {
  title: "mjn@portfolio — bash",
  ghostHint: "help",
  animation: {
    spring: { type: "spring" as const, stiffness: 300, damping: 30 },
    cursor: {
      duration: 0.8,
      repeat: Infinity,
      ease: "easeInOut" as const,
    },
    typingDelay: { min: 25, max: 45 },
    commandPause: 400,
    outputPause: 80,
    startDelay: 600,
    autoPlayDoneKey: "mjn-portfolio-terminal-autoplay",
  },
} as const
