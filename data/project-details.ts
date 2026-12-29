// Long-form detail for each project page, keyed by the project's slug in the
// database. Facts come only from the CVs in resumes/2026/ and the project's
// own description; update both together. The database still owns the title,
// one-line description, tags, cover and links.

export type Palette = "cove" | "shaya" | "mrud" | "imgtext" | "quill"

export interface ProjectDetail {
  /** Short name the site shows; the database keeps the long title. */
  name: string
  /** Colour set for the project's row and page (app/palettes.css). */
  palette: Palette
  /** Place in the work list; lower comes first. */
  order: number
  /** One or two sentences for the home page's work list. */
  blurb: string
  /** A cover shipped with the site, used instead of the database image. */
  cover?: string
  /** Replaces the database description at the top of the page when set. */
  summary?: string
  role: string
  /** The stack as the CV names it; falls back to the database tags. */
  stack?: string
  period?: string
  builtFor?: string
  status: string
  /** The demo link is dead or private: show the status instead of linking it. */
  hideDemo?: boolean
  outcomes?: { value: string; label: string }[]
  sections?: { title: string; body: string }[]
  /** Shown under the sections when there is nothing public to open. */
  privateNote?: string
}

export const PROJECT_DETAILS: Record<string, ProjectDetail> = {
  "mrud-intelligent-chatbot-assistant": {
    name: "MRUD Chat",
    palette: "mrud",
    order: 3,
    blurb: "A retrieval assistant for a government ministry of roads and urban development, built with Amirkabir University. About 3,000 questions a day, with a median under 300 ms.",
    summary:
      "A domain-specific RAG assistant for a government ministry of roads and urban development, built with Amirkabir University and running in production.",
    role: "AI and RAG engineer, research to production",
    stack: "Python, FastAPI, LangChain, Next.js, Langfuse",
    period: "2025 – now",
    builtFor: "MRUD, with Amirkabir University",
    status: "Private deployment, no public demo",
    hideDemo: true,
    outcomes: [
      { value: "~3,000", label: "queries a day in production" },
      { value: "<300 ms", label: "median response time" },
      { value: "70%", label: "lower first-token latency than dense retrieval" },
      { value: "15–20%", label: "better MRR@10 after the embedding benchmark" },
    ],
    sections: [
      {
        title: "Separate app and AI services",
        body: "The application and the AI services are separate microservices that scale on their own, so the retrieval and model layers can change without touching the app.",
      },
      {
        title: "Retrieval that searches less",
        body: "I proposed and shipped semantic clustering of the knowledge base, which prunes the search space before retrieval. I also benchmarked five embedding models on internal Persian evaluations; Jina embeddings won.",
      },
      {
        title: "Measured, then tuned",
        body: "An admin dashboard, Power BI analytics and Langfuse tracing watch quality and latency. I curated more than 2,000 chain-of-thought examples for supervised fine-tuning.",
      },
    ],
    privateNote: "The assistant is a private deployment, so there is no public demo. I'm happy to walk through it on a call.",
  },

  "shaya-v2": {
    name: "Shaya",
    palette: "shaya",
    order: 2,
    cover: "/covers/shaya.webp",
    blurb: "A psychometric assessment platform. I'm the sole architect: 45+ modules and about 600 endpoints, using half the resources of the version before it.",
    role: "Lead software engineer, sole architect",
    stack: "Go, React 19, Kotlin, PostgreSQL, Redis",
    period: "2020 – now",
    builtFor: "Shaya",
    status: "Live",
    outcomes: [
      { value: "51%", label: "less resource usage than v1" },
      { value: "38%", label: "lower p95 API latency" },
      { value: "~600", label: "REST endpoints across 45+ domain modules" },
      { value: "1,800+", label: "candidates proctored by the v1 face detector" },
    ],
    sections: [
      {
        title: "A modular backend",
        body: "Go and Fiber with type-safe SQL through sqlc and pgx, more than 240 migrations, Wire for dependency injection and OpenAPI contracts for every endpoint.",
      },
      {
        title: "The scoring engine",
        body: "Weighted sub-scales, reverse scoring, sten, stanine and percentile conversion, internal norms and job-fit models. PDF and Excel reports are generated in the background with Asynq and Redis.",
      },
      {
        title: "Proctoring and exam lockdown",
        body: "Dedicated desktop and native Android kiosk clients block app switching and screen capture and sign their requests. The server checks Safe Exam Browser, and the browser tracks faces with MediaPipe, following a v1 YOLOv5 detector at 92% accuracy.",
      },
      {
        title: "Security and delivery",
        body: "Multi-tenant data behind RBAC, HttpOnly JWT, CSRF protection, sliding-window rate limits, ALTCHA and audit logs. GitLab CI runs 165 backend test files, with semantic-release, automated Docker deploys and Sentry tracing.",
      },
    ],
  },

  cove: {
    name: "Cove",
    palette: "cove",
    order: 1,
    cover: "/covers/cove.webp",
    blurb: "An encrypted chat app that a community runs on its own server, with its own keys. Web, desktop and Android, about 150,000 lines, built solo.",
    role: "Designed and built alone",
    stack: "Go, React 19, Kotlin and Compose, Wails, WebRTC",
    builtFor: "Self-hosted communities",
    status: "Beta, v0.11",
    outcomes: [
      { value: "~150K", label: "lines of code, written alone" },
      { value: "3", label: "native clients: web, desktop and Android" },
      { value: "AES-256-GCM", label: "encryption in the client" },
    ],
    sections: [
      {
        title: "One server, every platform",
        body: "A Go server, a React web client, a Wails desktop app, a native Android app in Kotlin and Compose, and an Astro documentation site.",
      },
      {
        title: "Keys stay with the user",
        body: "Messages are encrypted in the client with AES-256-GCM and keys are derived with Argon2id. The database is encrypted at rest, and Whisper chats are end-to-end encrypted and never stored.",
      },
      {
        title: "Calls without a third party",
        body: "Group calls run through a Pion WebRTC SFU with STUN and TURN, plus a UDP media router for air-gapped networks.",
      },
      {
        title: "Open to extend",
        body: "A Bots API, and localization in English, Persian, Arabic and Russian with full right-to-left support.",
      },
    ],
  },

  "write-text-on-image-with-multilingual-support": {
    name: "imgtext",
    palette: "imgtext",
    order: 4,
    blurb: "An npm package that writes text on images, including Persian and other right-to-left scripts.",
    role: "Author",
    status: "Published on npm",
  },

  "quill-document-based-ai-chatbot": {
    name: "Quill",
    palette: "quill",
    order: 5,
    blurb: "Upload a PDF and ask it questions. OpenAI embeddings with Pinecone search.",
    summary: "A SaaS app for uploading PDFs and asking questions about them, using OpenAI embeddings, Pinecone vector search and OAuth sign-in.",
    role: "Author",
    stack: "Next.js, OpenAI API, Pinecone, OAuth",
    status: "Source on GitHub",
  },
}
