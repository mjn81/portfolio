// Single source for the public site's copy. Taken from the CVs in
// resumes/2026/ (CV_Combined_Work and CV_Software_AI); update both together.

export const PROFILE = {
  name: "Mohammad Javad Najafi",
  shortName: "mjn",
  role: "software and AI engineer",
  email: "mjnajafiwork@gmail.com",
  github: "https://github.com/mjn81",
  linkedin: "https://www.linkedin.com/in/mohammadjnajafi/",
  headline: "I build software that thinks, and systems that stay up.",
  intro:
    "Software and AI engineer. Go and Node.js backends, React frontends, native Android and desktop apps, and the AI that runs inside them. Six years in production.",
} as const

export const NOW = [
  { label: "Currently", value: "Lead engineer at Shaya" },
  { label: "Studying", value: "M.Sc. AI, Amirkabir University" },
] as const

export interface Role {
  period: string
  title: string
  company: string
  url?: string
  place: string
  summary: string
  /** One line for the short work lists. */
  short: string
  highlights: string[]
  stack: string[]
}

export const EXPERIENCE: Role[] = [
  {
    period: "2023 – now",
    title: "Lead Software Engineer",
    company: "Shaya",
    url: "https://shaya-hrd.com/",
    place: "Full-time",
    short: "Sole architect of the Shaya platform. Resource use down 51%, p95 latency down 38%.",
    summary:
      "Sole architect and main engineer of Shaya, a psychometric assessment and talent platform, built from scratch.",
    highlights: [
      "Cut resource usage by 51% and p95 API latency by 38% against v1.",
      "45+ domain modules and about 600 REST endpoints on type-safe SQL, 240+ migrations and OpenAPI contracts.",
      "Desktop and Android kiosk clients for proctored exams, with Safe Exam Browser checks and MediaPipe face tracking.",
    ],
    stack: ["Go", "React 19", "Kotlin", "PostgreSQL", "Redis"],
  },
  {
    period: "2020 – 2023",
    title: "Frontend Developer",
    company: "Shaya",
    url: "https://shaya-hrd.com/",
    place: "Full-time",
    summary: "Frontend work on the Shaya platform.",
    short: "Frontend work on the Shaya platform.",
    highlights: [],
    stack: ["TypeScript"],
  },
  {
    period: "2024",
    title: "Senior Software Engineer",
    company: "Mofid",
    url: "https://mofidapp.com/",
    place: "Full-time",
    summary: "Performance work on a large GraphQL backend and shared platform services.",
    short: "Performance work on a large GraphQL backend. p95 latency down 46%.",
    highlights: [
      "Removed GraphQL N+1 bottlenecks with batched resolvers and Redis caching, cutting p95 latency by 46%.",
      "Reworked connection pooling and indexes across PostgreSQL, MySQL and MongoDB; built OTP, web push and SSO services.",
    ],
    stack: ["Node.js", "Apollo GraphQL", "Redis", "PostgreSQL"],
  },
  {
    period: "2022 – 2023",
    title: "Frontend Developer and Team Lead",
    company: "Data Rivers",
    place: "Amsterdam, remote",
    summary: "Led frontend work with a three-person design team.",
    short: "Led frontend work with a three-person design team.",
    highlights: [
      "Built 25 tested React components and published a Notion-style rich-text editor on npm.",
      "Mentored two junior developers.",
    ],
    stack: ["React", "TypeScript", "Next.js"],
  },
]

export const STACK = [
  { area: "Backend", items: "Go (Fiber, sqlc, Asynq), Node.js (NestJS, Fastify), FastAPI, GraphQL, WebSockets, WebRTC" },
  { area: "Frontend and apps", items: "React 19, Next.js, TanStack, Tailwind CSS, Kotlin and Compose, Electron, Wails" },
  { area: "AI and ML", items: "PyTorch, Transformers, RAG, LangChain, LangGraph, Langfuse, Ollama, MediaPipe, YOLO" },
  { area: "Data", items: "PostgreSQL, MySQL, MongoDB, Redis, Elasticsearch, Neo4j, Milvus, Qdrant" },
  { area: "Infrastructure", items: "Docker, NGINX, Traefik, GitLab CI, GitHub Actions, MinIO, Sentry, Grafana, OpenTelemetry" },
  { area: "Security", items: "RBAC, HttpOnly JWT, Argon2id, AES-256-GCM, rate limiting, audit logs" },
] as const

export const ACADEMIC = [
  {
    title: "M.Sc. Artificial Intelligence and Robotics",
    place: "Amirkabir University of Technology",
    period: "2024 – 2027",
    note: "Thesis on multi-turn multimodal retrieval and agentic RAG over 250K Persian products.",
  },
  {
    title: "The Shape of Intelligence",
    place: "Book, co-authored with M. Hami",
    period: "2026",
    note: "From classical models to transformers, generative systems and trustworthy deployment.",
  },
  {
    title: "B.Sc. Computer Engineering",
    place: "Kharazmi University",
    period: "2020 – 2024",
    note: "Ranked first in class. Teaching assistant for five courses.",
  },
] as const

/** The book. Set `amazon` to the listing's URL and the Writing page shows a link to it. */
export const BOOK = {
  title: "The Shape of Intelligence",
  year: "2026",
  coauthor: "M. Hami",
  summary: "From classical models to transformers, generative systems and trustworthy deployment.",
  amazon: "https://www.amazon.com/dp/B0H8TP7TRQ",
} as const
