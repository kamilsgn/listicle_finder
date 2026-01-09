# Listicle Finder

Internal tool to discover listicle articles on competitor domains using DataForSEO SERP API.

## Features

- Magic link authentication (Hostinger emails only)
- Scan competitor domains for listicle content
- Filter by niche, year, score, and Hostinger mentions
- Export results to CSV
- Background job processing with BullMQ

## Prerequisites

- Node.js 18+
- PostgreSQL database
- Redis (local or Upstash)
- DataForSEO account
- (Optional) Resend account for production email

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy the example env file and fill in your values:

```bash
cp .env.example .env
```

Required environment variables:

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `NEXTAUTH_URL` | Your app URL (e.g., http://localhost:3000) |
| `NEXTAUTH_SECRET` | Random secret (generate with `openssl rand -base64 32`) |
| `DATAFORSEO_LOGIN` | DataForSEO API login |
| `DATAFORSEO_PASSWORD` | DataForSEO API password |
| `REDIS_URL` | Redis connection URL |
| `RESEND_API_KEY` | (Optional) Resend API key for sending emails |
| `EMAIL_FROM` | Email sender address |

### 3. Initialize the database

```bash
npm run db:push
```

Or with migrations:

```bash
npm run db:migrate
```

### 4. Start the development server

```bash
npm run dev
```

### 5. Start the background worker

In a separate terminal:

```bash
npm run dev:worker
```

## Development

### Local email (no Resend)

If `RESEND_API_KEY` is not set, magic links will be logged to the console. Look for the sign-in URL in the terminal output.

### Database management

```bash
# Open Prisma Studio
npm run db:studio

# Generate Prisma client
npm run db:generate

# Push schema changes
npm run db:push

# Create migration
npm run db:migrate
```

## Niches

The following niches are available:

- WordPress Hosting
- WooCommerce
- Hosting
- VPS
- Website Builder
- Cloud Hosting
- Agency Hosting
- Node.js App Hosting
- E-commerce Website Builder
- No Code App Builder (Horizons)
- Domains
- E-mail Marketing Tool

## Scoring

Each candidate URL is scored 0-100 based on:

| Signal | Points |
|--------|--------|
| Listicle intent in title/h1 | 35 |
| Niche keyword match | 20 |
| List structure (10+ list items or 5+ headings) | 15 |
| Year mentioned (2026/2025/2024) | 10 |
| Affiliate disclosure detected | 10 |
| Recent publish/update date | 10 |

## Architecture

- **Frontend**: Next.js 14 App Router + Tailwind + shadcn/ui
- **Auth**: NextAuth v5 with Email provider (magic link)
- **Database**: PostgreSQL with Prisma ORM
- **Queue**: BullMQ with Redis (Upstash compatible)
- **SERP Data**: DataForSEO API
- **HTML Parsing**: Cheerio

## Deployment

### Vercel

1. Connect your GitHub repository to Vercel
2. Set all environment variables in Vercel project settings
3. Deploy

Note: The BullMQ worker needs to run separately (e.g., on a server, Railway, or Render).

### Worker Deployment

The worker (`npm run dev:worker`) must run as a separate process. Options:

- **Railway**: Add a new service pointing to the worker script
- **Render**: Create a background worker service
- **VPS**: Run with PM2 or systemd

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/scan` | Create a new scan job |
| GET | `/api/scan/[id]` | Get scan job results |

## License

Internal use only - Hostinger
