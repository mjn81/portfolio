// Single source for the public site's copy. Taken from
// CV_Combined_Work_Mohammad_Javad_Najafi.tex — update both together.

export const PROFILE = {
  name: "Mohammad Javad Najafi",
  shortName: "mjn",
  role: "Full-stack software and AI engineer",
  location: "Tehran, Iran",
  email: "mjnajafiwork@gmail.com",
  github: "https://github.com/mjn81",
  linkedin: "https://www.linkedin.com/in/mohammad-javad-najafi-670ba0235/",
  headline: "I build software that thinks, and systems that stay up.",
  intro:
    "Full-stack software and AI engineer. Go and Node.js backends, React frontends, native Android and desktop apps, and the AI that runs inside them. Six years in production.",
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
  highlights: string[]
  stack: string[]
}

export const EXPERIENCE: Role[] = [
  {
    period: "2020 – now",
    title: "Lead Software Engineer",
    company: "Shaya",
    url: "https://shaya-hrd.com/",
    place: "Tehran, full-time",
    summary:
      "Sole architect and main engineer of Shaya v2, a psychometric assessment and talent platform, built from scratch.",
    highlights: [
      "Cut resource usage by 51% and p95 API latency by 38% against v1.",
      "45+ domain modules and about 600 REST endpoints on type-safe SQL, 240+ migrations and OpenAPI contracts.",
      "Desktop and Android kiosk clients for proctored exams, with Safe Exam Browser checks and MediaPipe face tracking.",
    ],
    stack: ["Go", "React 19", "Kotlin", "PostgreSQL", "Redis"],
  },
  {
    period: "2024",
    title: "Backend Developer",
    company: "Mofid",
    url: "https://mofidapp.com/",
    place: "Tehran, full-time",
    summary: "Performance work on a large GraphQL backend and shared platform services.",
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

export interface SelectedProject {
  title: string
  summary: string
  detail?: string
  stack: string[]
  links: { label: string; href: string }[]
}

/** Shown first; projects from the database are listed after these. */
export const SELECTED_PROJECTS: SelectedProject[] = [
  {
    title: "Cove",
    summary: "Self-hosted encrypted chat. About 150K lines, built alone.",
    detail:
      "Go server, React web, Wails desktop and native Android. Client-side AES-256-GCM, zero-persistence end-to-end chats, and WebRTC group calls on a Pion SFU.",
    stack: ["Go", "React 19", "Kotlin", "Wails", "WebRTC"],
    links: [
      { label: "covechat.dev", href: "https://covechat.dev" },
      { label: "Source", href: "https://github.com/mjn81/cove-chat" },
    ],
  },
  {
    title: "MRUD Chat",
    summary: "Enterprise RAG assistant, about 3,000 queries a day under 300 ms median.",
    detail: "Built with Amirkabir University. Semantic clustering cut first-token latency by 70%.",
    stack: ["Python", "LangChain", "FastAPI", "Next.js", "Langfuse"],
    links: [{ label: "chatbot.mrud.site", href: "https://chatbot.mrud.site/" }],
  },
  {
    title: "Shaya v2",
    summary: "Psychometric assessment platform with web, desktop and Android exam clients.",
    stack: ["Go", "React 19", "Kotlin", "PostgreSQL"],
    links: [{ label: "shaya-hrd.com", href: "https://shaya-hrd.com/" }],
  },
]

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
