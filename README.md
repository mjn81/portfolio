# mnajafi.com

The source of [mnajafi.com](https://mnajafi.com), my portfolio and blog, and of MJN Studio, the CMS I built to run it.

[![mnajafi.com](https://mnajafi.com/og.png)](https://mnajafi.com)

`Next.js 16` `React 19` `TypeScript` `Payload 3` `PostgreSQL` `Tailwind CSS`

## The site

- Every page and project has its own colour palette, in light and dark.
- The illustrated portrait is drawn in code. It follows the pointer, blinks and reacts to clicks.
- The blog has topics, search, an RSS feed and a share image for every page.
- The contact form uses [ALTCHA](https://altcha.org), a self-hosted robot check, plus rate limiting.
- Google Analytics loads only if the visitor allows it.

## The CMS

![MJN Studio dashboard with an inbox, drafts waiting for review and post counts](docs/screens/overview.png)

MJN Studio is Payload with its own dashboard and navigation, and layouts for phones.

- **Writing:** a Markdown editor with live SEO checks.
- **Inbox:** messages from the contact form.
- **People:** accounts by invitation, through set-password links that work once.
- **Traffic:** visitor numbers from Google Analytics.
- **Autopilot:** finds articles from chosen sources, scores them for relevance and drafts posts through OpenRouter.
- **Telegram bot:** sends notifications and lets me review drafts from my phone.

## Run it locally

You need Node.js 24, pnpm and Docker.

```sh
git clone https://github.com/mjn81/portfolio.git
cd portfolio
pnpm install
docker run -d --name portfolio-db -p 127.0.0.1:5434:5432 \
  -e POSTGRES_USER=portfolio -e POSTGRES_PASSWORD=portfolio -e POSTGRES_DB=portfolio \
  postgres:17-alpine
```

Create `.env.local`, with a different long random value for each secret:

```sh
DATABASE_URL=postgres://portfolio:portfolio@127.0.0.1:5434/portfolio
PAYLOAD_SECRET=<random>
ALTCHA_HMAC_KEY=<random>
IP_HASH_SECRET=<random>
NEXT_PUBLIC_SERVER_URL=http://localhost:3000
OWNER_EMAIL=you@example.com
```

Then create the tables and start the site:

```sh
pnpm payload migrate
pnpm dev
```

The site runs at `http://localhost:3000` and the CMS at `/admin`. When the CMS first loads, it prints a one-time link in the terminal for setting the owner's password. A new database has no posts or projects.

These are optional, and each feature stays off without its variables:

| Feature | Variables |
|:--|:--|
| Autopilot | `OPENROUTER_API_KEY`, and `AUTOPILOT_AUTORUN=1` to run on a schedule |
| Telegram bot | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `TELEGRAM_MODE`, `TELEGRAM_WEBHOOK_SECRET` |
| Email | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` |
| Traffic numbers | `GA4_PROPERTY_ID`, `GOOGLE_SERVICE_ACCOUNT_CREDENTIALS_JSON` |

## Where things are

| Path | What |
|:--|:--|
| `app/(site)` | Public pages, styles and palettes |
| `app/(payload)` | CMS routes |
| `cms` | Collections, admin screens, autopilot, Telegram bot and migrations |
| `components/site` | The site's own components |
| `data` | Profile and project copy |
| `deploy` | Server scripts and Docker Compose file |

## Deployment

A push to `main` starts a GitHub Actions workflow. The server builds a Docker image, applies pending migrations, runs a health check and rolls back if the new version fails.

## Licence

No licence is granted for reuse. You're welcome to read the code and learn from it, but the text, artwork and design are mine.
