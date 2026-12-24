# Deploying mnajafi.com

Runs on the Netherlands server (`covekey`) next to the other stacks, behind the shared Caddy `cove-proxy`.

- Push to `main` → GitHub Actions (`.github/workflows/deploy.yml`) SSHes in as `deploy` with a key that can only
  run `deploy/update.sh` → the server fetches that commit, builds the image (`Dockerfile`) and `deploy.sh` switches
  to it with a health check and rollback.
- `/opt/portfolio`: `.env` (runtime secrets) and `.env.build` (build secrets), both mode 600, owner `deploy`;
  `compose.yml`, `.image`, `deploy/*.sh` are copied from git on every deploy; `src/` is the checkout.
- Containers: `portfolio-web` (port 3000 on `proxy-network`), `portfolio-db` (Postgres 17, `127.0.0.1:5435`).
  Volumes `portfolio_media`, `portfolio_pgdata`.
- Caddy: `deploy/portfolio.caddy` → `/opt/sanaii-vpn/caddy.d/portfolio.caddy`, then validate and reload.
- Backups: `deploy/backup.sh` nightly from the `deploy` user's crontab, 14 days in `/opt/backups/portfolio`.

## Runtime env (`/opt/portfolio/.env`)
`DATABASE_URL=postgres://portfolio:<pw>@db:5432/portfolio`, `POSTGRES_PASSWORD`, `PAYLOAD_SECRET`,
`NEXT_PUBLIC_SERVER_URL=https://mnajafi.com`, `OWNER_EMAIL`, `ALTCHA_HMAC_KEY`, `IP_HASH_SECRET`,
`TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `TELEGRAM_WEBHOOK_SECRET`, `OPENROUTER_API_KEY`, optional `SMTP_*`,
`NEXT_PUBLIC_GA_ID` if used.

## Build env (`/opt/portfolio/.env.build`)
`DATABASE_URL=postgres://portfolio:<pw>@127.0.0.1:5435/portfolio`, `PAYLOAD_SECRET`, `NEXT_PUBLIC_SERVER_URL`.
