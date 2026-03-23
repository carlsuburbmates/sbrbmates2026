# Suburbmates

## Overview

**Suburbmates** is a mobile-first digital creator directory for Melbourne. Built as a pnpm monorepo with a React + Vite frontend and Express API backend, using Supabase as the database and auth provider.

Creators are browsable by 6 Melbourne metro regions and 6 umbrella categories. All outbound product links are tracked through `/api/redirect`.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **Frontend**: React 18 + Vite + TailwindCSS v4 + shadcn/ui + wouter (routing) + framer-motion
- **API framework**: Express 5
- **Database & Auth**: Supabase (PostgreSQL + Row Level Security)
- **Validation**: Zod (`zod/v4`), OpenAPI-generated schemas
- **API codegen**: Orval (from OpenAPI spec at `lib/api-spec/openapi.yaml`)

## Structure

```text
workspace/
├── artifacts/
│   ├── api-server/         # Express API — /api/redirect, /api/scrape, /api/health
│   └── web/                # React + Vite frontend (previewPath: /)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   └── api-zod/            # Generated Zod schemas (ScrapeUrlBody, etc.)
├── scripts/                # Utility scripts
└── pnpm-workspace.yaml
```

## Key Design Decisions

- **No open redirects**: `/api/redirect` looks up `external_url` by `productId` from Supabase — never accepts a raw URL param.
- **All product outbound links**: Use `href="/api/redirect?productId=<uuid>"` — never link to `external_url` directly.
- **Daily shuffle**: Non-featured creators are sorted daily using a seeded random (see `src/lib/utils.ts`).
- **No custom admin UI**: All content management via Supabase Studio.
- **Supabase lazy init**: Both frontend and backend handle missing credentials gracefully.

## Environment Variables Required

| Variable | Used By | Description |
|---|---|---|
| `SUPABASE_URL` | API server | Supabase project URL |
| `SUPABASE_ANON_KEY` | API server | Supabase anon public key |
| `VITE_SUPABASE_URL` | Frontend | Same as SUPABASE_URL |
| `VITE_SUPABASE_ANON_KEY` | Frontend | Same as SUPABASE_ANON_KEY |

## Supabase Database Schema

Run `supabase/schema.sql` in Supabase Studio → SQL Editor to create all tables and RLS policies.

### Tables

**profiles** — Creator accounts (linked to Supabase auth user)
- `id` (uuid, FK → auth.users)
- `name`, `bio`, `avatar_url`, `slug` (unique)
- `region_id` (text, matches REGIONS slug)
- `has_abn`, `is_featured` (booleans)
- `status` ('draft' | 'published')

**products** — Creator drops / products
- `id`, `profile_id` (FK → profiles)
- `title`, `description`, `image_url`, `external_url`
- `category` (slug matching CATEGORIES), `category_other`
- `published` (boolean)

**outbound_clicks** — Click tracking
- `id`, `product_id` (FK → products), `clicked_at`

## Routes

### API Server (`artifacts/api-server`)
- `GET /api/health` — Health check
- `GET /api/redirect?productId=<uuid>` — Validates product ID, logs click, 302 redirects to `external_url`
- `POST /api/scrape` with `{ url }` — Returns `{ title, description, image }` OG metadata

### Frontend (`artifacts/web`)
- `/` — Home with hero, region/category tiles, featured creators
- `/browse` — Full directory with region + category filters
- `/creator/:slug` — Creator profile with products
- `/dashboard` — Creator dashboard (requires Supabase auth)
- `/auth/login` + `/auth/signup` — Auth pages

## Development

```bash
# Start API server
pnpm --filter @workspace/api-server run dev

# Start frontend
pnpm --filter @workspace/web run dev

# Re-run OpenAPI codegen
pnpm --filter @workspace/api-spec run codegen
```
