# Proof-Backed Wealth Tracker

A multi-tenant, personal finance tracking system built on a **stateless, append-only, proof-backed ledger architecture**. Designed for complete self-hosting independence with Docker containers.

## Core Principles

- **Append-Only Immutability:** Financial entries are never overwritten or deleted. Any value change requires inserting a new ledger row with a timestamp, calculated delta, and mandatory proof reference.
- **Proof Grounding:** Every financial number links directly to an unalterable proof artifact (bank statement PDF, trading platform CSV, screenshot, or raw API JSON log).
- **Multi-Tenant Data Isolation:** All database records, storage paths, and API procedures are strictly bound to the authenticated user identity (`userId`).
- **Complete Self-Hosting Independence:** Runs on local hardware (home servers, NAS) or VPS without reliance on proprietary cloud services.
- **Stateless Horizontal Scalability:** Application containers carry no session or file state. Uploads stream directly to object storage, heavy processing runs asynchronously via queues.

## Architecture

The system deploys as a containerized stack managed via Docker Compose:

- **Traefik v3:** Edge router managing SSL termination and load distribution
- **Next.js Standalone:** Frontend UI, tRPC API layer, and server actions
- **MinIO:** S3-compatible object storage for proof artifacts (PDFs, CSVs, receipts)
- **PostgreSQL 16:** Relational database with append-only ledger entries
- **PgBouncer:** Connection pooler preventing connection exhaustion
- **Redis:** Message broker for job queues and rate-limiting
- **BullMQ Workers:** Background tasks for PDF parsing and complex calculations

## Tech Stack

| Component | Technology |
|-----------|------------|
| Monorepo Manager | Turborepo + pnpm |
| Frontend Framework | Next.js 14+ (App Router) |
| UI Design System | Tailwind CSS + shadcn/ui |
| Charts & Analytics | Evil Charts |
| API Framework | tRPC (@trpc/server) |
| ORM Layer | Drizzle ORM |
| Validation | zod + drizzle-zod |
| Authentication | Better-Auth |
| Async Task Queue | BullMQ + Redis |
| Object Storage | MinIO (S3-compatible) |

## Getting Started

### Prerequisites

- Docker & Docker Compose
- Node.js 18+ 
- pnpm
- Git

### Quick Start with Docker

1. **Clone and install dependencies:**

```bash
pnpm install
```

2. **Create environment file:**

```bash
cp .env.example .env
```

3. **Generate secure secrets:**

```bash
# Generate BETTER_AUTH_SECRET
openssl rand -base64 32

# Generate DB_PASSWORD
openssl rand -base64 24

# Generate MINIO credentials
openssl rand -base64 24  # For MINIO_ROOT_USER
openssl rand -base64 32  # For MINIO_ROOT_PASSWORD
```

Update `.env` with these values.

4. **Start the full stack:**

```bash
docker compose up -d
```

5. **Run database migrations:**

```bash
pnpm db:migrate
```

6. **Access the application:**

Open [http://localhost](http://localhost) in your browser.

### Development Mode

For faster iteration during development, run infrastructure separately:

1. **Start only infrastructure services:**

```bash
docker compose up -d postgres pgbouncer minio redis
```

2. **Run web app locally:**

```bash
pnpm dev
```

3. **Run background worker locally:**

```bash
pnpm worker:dev
```

Access at [http://localhost:3000](http://localhost:3000).

## Database Setup

The project uses PostgreSQL with Drizzle ORM and an append-only ledger schema:

- **users:** User accounts with base currency preference
- **assets:** Asset registry (equities, mutual funds, fixed deposits, real estate)
- **fixed_deposits:** Extended FD details (interest rates, maturity dates)
- **proofs:** Proof artifact metadata (storage URLs, file types, hashes)
- **ledger_entries:** Append-only financial transactions
- **holdings:** Detailed equity/mutual fund line items

### Database Commands

```bash
pnpm run db:push          # Push schema to database
pnpm run db:generate       # Generate Drizzle client/types
pnpm run db:migrate        # Run migrations
pnpm run db:studio         # Open Drizzle Studio
```

## Asset Categories Supported

- **Indian Equities & Mutual Funds:** Zerodha/Coin CSV parsing with ISIN, quantities, NAVs
- **European Equities:** Degiro cash balance and portfolio valuations
- **Fixed Deposits:** Accrued value calculation using compound interest formula
- **Precious Metals:** Dynamic valuation based on weight and live spot rates
- **Real Estate & Offline Assets:** Manual valuation updates with proof attachments

## Project Structure

```
personal-finance/
├── apps/
│   ├── web/              # Next.js frontend + tRPC API
│   ├── worker/           # BullMQ background workers
│   └── fumadocs/         # Documentation site
├── packages/
│   ├── ui/               # Shared shadcn/ui components
│   ├── api/              # tRPC routers, business logic, S3 client
│   ├── auth/             # Better-Auth configuration
│   ├── db/               # Drizzle schema and queries
│   ├── env/              # Environment validation
│   └── config/           # Shared TypeScript configs
├── docker-compose.yml    # Full stack orchestration
└── turbo.json            # Turborepo pipeline config
```

## Available Scripts

- `pnpm run dev`: Start all applications in development mode
- `pnpm run build`: Build all applications
- `pnpm run dev:web`: Start only the web application
- `pnpm run worker:dev`: Start background worker in dev mode
- `pnpm run check-types`: Check TypeScript types across all apps
- `pnpm run db:push`: Push schema changes to database
- `pnpm run db:generate`: Generate database client/types
- `pnpm run db:migrate`: Run database migrations
- `pnpm run db:studio`: Open database studio UI
- `pnpm run check`: Run Biome formatting and linting
- `cd apps/web && pnpm run generate-pwa-assets`: Generate PWA assets

## Backup & Disaster Recovery

Automated backup script included. Run on host machine:

```bash
./backup.sh
```

This creates timestamped backups of:
1. PostgreSQL database dump (gzipped)
2. MinIO data volume (tar.gz)
3. Automatically prunes backups older than 30 days

## Security

- Multi-tenant isolation enforced via tRPC middleware
- All queries scoped to authenticated `userId`
- Proof files stored in user-specific S3 paths: `users/{userId}/proofs/`
- Session management via Better-Auth with PostgreSQL adapter
- No sensitive data in application containers (stateless design)

## Customization

### UI Components

Shared shadcn/ui primitives live in `packages/ui`:

```bash
npx shadcn@latest add accordion dialog popover sheet table -c packages/ui
```

Import in apps:

```tsx
import { Button } from "@personal-finance/ui/components/button";
```

### Environment Variables

See `.env.example` for required variables:

- `DATABASE_URL`: PostgreSQL connection via PgBouncer
- `REDIS_URL`: Redis connection for queues
- `S3_ENDPOINT`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`: MinIO configuration
- `BETTER_AUTH_SECRET`: Session encryption key
- `BETTER_AUTH_URL`: Auth callback URL

## License

MIT
