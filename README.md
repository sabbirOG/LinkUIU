# LinkedUIU

The alumni and student network of United International University: member directory, connections, messaging, jobs, events and a feed.

**Stack:** Next.js 16 (App Router), React 19, Tailwind CSS 4, Supabase (Postgres, Auth, Storage, Realtime), hosted on Vercel.

## Run it locally

```bash
cd v2
npm ci
cp .env.example .env.local   # then fill in the Supabase values
npm run dev                  # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm test` | Runs the real database migration in memory and checks who can read and change what |
| `npm run typecheck` / `npm run lint` | Static checks |
| `npm run build` | Production build |

## Where things are

| Path | Purpose |
| --- | --- |
| `supabase/migrations/` | The database: tables, access rules, triggers, storage. The only source of truth |
| `v2/lib/api.ts` | Every database call, always paged |
| `v2/lib/mappers.ts` | Turns database rows into the models the pages use |
| `v2/lib/store.tsx` | The signed-in member, their connections and saved items |
| `v2/app/` | Pages |
| `docs/HANDOVER.md` | Going live, daily administration, capacity |

## Rules that keep it safe

1. The browser talks to Supabase directly, so **the access rules in the migration are the security boundary**. A new table is private until a migration grants access to it.
2. Never put the Supabase secret (`service_role`) key in this app or in any `NEXT_PUBLIC_` variable.
3. Never change a migration that is already live. Add a new file, and a test in `v2/tests/`.

Licensed under the MIT License. Created by Sabbir Ahmed.
