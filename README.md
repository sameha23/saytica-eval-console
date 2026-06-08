# Saytica Eval Console

A small Next.js app with two screens over our model evaluations and annotation
work. The data is served from the app's own backend (Next.js API routes), not
hard-coded into the pages.

- **Model Leaderboard** (`/leaderboard`) — a sortable, searchable table
  comparing models on accuracy, latency and cost.
- **Task Board** (`/board`) — the same annotation work seen two ways via a role
  toggle:
  - **Annotator** sees the tasks assigned to them and moves a task forward
    (`pending → in_progress → done`). The change is saved through the backend.
  - **Client** sees a read-only summary of their projects — progress and how
    many tasks sit in each status. They cannot edit anything.

## Run it on Linux

### 1. Install Node.js 18+ (developed on Node 22)

Check what you have:

```bash
node -v   # need v18 or newer
npm -v
```

If it's missing or too old, install it. Pick one:

```bash
# Debian / Ubuntu — Node 22 from NodeSource
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs

# Fedora / RHEL
sudo dnf install -y nodejs

# Arch
sudo pacman -S nodejs npm

# Or, version-manager route (no sudo) — nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
# reopen the shell, then:
nvm install 22 && nvm use 22
```

### 2. Get the code and install dependencies

```bash
git clone <repo-url> saytica-eval-console
cd saytica-eval-console
npm install
```

### 3. Run it

```bash
# development (hot reload)
npm run dev
# → open http://localhost:3000

# or a production build
npm run build
npm start
# → open http://localhost:3000
```

If port 3000 is taken, set another:

```bash
PORT=4000 npm run dev      # dev
PORT=4000 npm start        # production
```

### 4. Run the tests (optional)

```bash
npm test   # unit tests for the data-cleaning logic
```

No database or extra services to set up — the backend reads the JSON in
[`data/`](data/) and keeps task-status changes in memory while the server runs.

## Stack

- **Next.js 14** (App Router) + **React 18** + **TypeScript**
- **Tailwind CSS** for styling
- Backend = Next.js **API routes** reading from `/data/*.json`

```
src/
  app/
    leaderboard/page.tsx     Screen 1 (client component)
    board/page.tsx           Screen 2 (client component)
    api/models/route.ts      GET  /api/models
    api/tasks/route.ts       GET  /api/tasks?assignedTo=&clientId=
    api/tasks/[id]/route.ts  PATCH /api/tasks/:id   (advance status)
  lib/
    types.ts                 shared domain types
    normalize.ts             all data cleaning, in one place
    store.ts                 in-memory backend, seeded from /data
  components/
    StatusBadge.tsx
tests/
  normalize.test.ts          unit tests for the data cleaning
data/
  models.json   tasks.json   the source data
```

Tests cover the tricky part — the data cleaning: provider canonicalisation,
date conversion, null preservation, whitespace trimming, the placeholder-latency
flag, and blank-status handling. Run with `npm test` (node's built-in runner).

## API

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/models` | All models, cleaned. |
| GET | `/api/tasks?assignedTo=u_annotator` | An annotator's tasks. |
| GET | `/api/tasks?clientId=c1` | All tasks under a client's projects. |
| PATCH | `/api/tasks/:id` | Advance a task one step. Optional body `{ "status": "in_progress" }` is validated against the only legal next step. |

`PATCH` returns the updated task, or `404` (unknown id) / `409`
(`already_done`, or an illegal target status).

## Decisions and trade-offs

The brief warned the data is realistic — incomplete and inconsistent. How it's
handled, all in [`src/lib/normalize.ts`](src/lib/normalize.ts):

- **Provider casing** (`OpenForma` vs `openforma`) — canonicalised to one
  spelling per provider, picking the variant with the most uppercase letters so
  no hard-coded list is needed.
- **Stray whitespace** in model/task names is trimmed (`"  Polyglot-Pro "`).
- **Mixed date formats** — `02/05/2026` (DD/MM/YYYY) is converted to ISO
  `2026-05-02` so dates sort and read consistently.
- **Missing metrics** (`accuracy`, `costPer1k`, `evaluatedAt` = `null`) are kept
  as nulls, shown as “—”, and always **sorted to the bottom** — a model with no
  measured accuracy should never outrank one with a real number. `costPer1k` of
  `0` is shown as “Free” (it's a real value, not missing).
- **Placeholder-looking values** — `latencyMs: 9999` reads like a sentinel, not
  a measurement, so its row is flagged (⚠) rather than silently trusted.
- **Blank / null task status** (`t13` has `""`) is treated as `pending` — the
  start of the pipeline.
- **Unassigned tasks** (`t14`, `assignedTo: null`) don't appear in any
  annotator's list, but still count toward their client's project totals.

Other choices:

- **Backend is in-memory**, seeded from the JSON on first request. The brief
  asks for a backend that serves the data and persists a status change, not a
  specific database. Keeping all reads/writes behind `store.ts` means swapping
  in Mongo/Postgres later is a one-file change. Status edits live for the
  server process's lifetime.
- **The only write is "advance one step."** The annotator can't skip states or
  move backward; the server enforces the single legal transition, so the rule
  isn't trusted to the client.
- **Cleaning lives in one module**, so every consumer — both screens and every
  API route — sees identical, consistent rows.

## Known limitations

- Status changes are not durable across server restarts (in-memory store).
- No auth — the role toggle and the annotator/client selectors stand in for
  who's logged in, to make both views explorable.
- Pinned to Next `14.2.33`. Three advisories that affect all 14.x remain (they
  require the Next 16 major); they concern WebSocket-upgrade SSRF, RSC cache
  poisoning, and Pages-Router i18n middleware — none of which this app uses.
