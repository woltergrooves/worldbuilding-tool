# Worldbuilding-tool — Fase 1: Fundament — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A private, single-user web app where Sam creates worlds and writes a linked Codex (wiki-style entries with `[[links]]`, backlinks, search, canon status), stored online and exportable — usable on iPhone/iPad Safari.

**Architecture:** Next.js App Router app on Vercel. Server actions and route handlers talk to Postgres (Neon) through Drizzle ORM; a pure `lib/` layer (slugs, link parsing, data access) holds the logic and is unit-tested against an in-process Postgres (PGlite). Single-owner auth: a password from an env var, exchanged for a signed session cookie checked in middleware.

**Tech Stack:** Next.js 15 (App Router, TypeScript), Drizzle ORM, Neon Postgres (`@neondatabase/serverless`) in prod, `@electric-sql/pglite` in tests, Vitest, `jose` (session JWT), `react-markdown` + `remark-gfm`, `jszip`, Tailwind CSS.

**Spec:** Design doc "Worldbuilding-tool — ontwerp" — https://claude.ai/artifact/7PjDdMWVFZHRQfbm39GmhG (copy into `docs/superpowers/specs/2026-12-21-worldbuilding-tool-design.md` in Task 1).

**Repo:** `woltergrooves/<repo-name>` — name is Sam's call (working title "worldbuilding-tool"); ask once in Task 1.

## Global Constraints

- One user only (Sam). Every page and API route except `/login` requires a valid session.
- Statuses are exactly: `canon`, `concept`, `apocrypha` (UI label "Apocrief" is not used; UI is English: "Canon", "Draft", "Apocrypha"). Default status for a new entry: `concept`.
- Only the owner sets `canon`; there is no code path in phase 1 that sets status other than the owner's edit form.
- Entry kinds (exact enum): `people`, `place`, `faction`, `religion`, `character`, `event`, `language`, `artifact`, `concept`.
- Multiple worlds; entries, links and search are always scoped to one world.
- World has `loreLanguage`: `nl` | `en` (used by AI in later phases; stored now).
- Interface text in English.
- Must work in mobile Safari (iPhone/iPad): no hover-only controls, tap targets ≥ 44px, installable to home screen (web manifest).
- Export: per world, a `.zip` with `world.json` (all data) and one Markdown file per entry.
- Visual direction: archive / parchment feel, readable serif body text, dark mode via `prefers-color-scheme`. Keep styling light in phase 1; full polish is phase 5.

## Review Focus

1. **Titles with accents, punctuation or emoji** ("Ëlvenhof", "The Sea-King's Oath") — slug is clean ASCII (`elvenhof`, `the-sea-kings-oath`); never empty (fallback `entry`). → Task 2.
2. **Two entries with the same title in one world** — second gets slug `-2`; the same title in *another* world is fine. → Task 3.
3. **A link whose case or accents differ from the title** (`[[elvenhof]]` → "Ëlvenhof") — resolves to the same entry. → Task 2/3.
4. **Renaming an entry that others link to** — links in other entries keep working (text `[[Old Title]]` is rewritten to `[[New Title]]`, preserving `|label`). → Task 3.
5. **Requests without a session** (e.g. the export URL opened in a fresh browser) — pages redirect to `/login`, API routes return 401, no data leaks. → Task 4.

---

## File Structure

```
app/
  layout.tsx, globals.css, manifest.ts
  login/page.tsx, login/actions.ts
  page.tsx                         # world list + create form
  actions/worlds.ts                # server actions for worlds
  w/[world]/page.tsx               # Codex index (filters)
  w/[world]/new/page.tsx           # new entry
  w/[world]/e/[entry]/page.tsx     # entry view + backlinks
  w/[world]/e/[entry]/edit/page.tsx
  w/[world]/search/page.tsx
  w/[world]/actions.ts             # server actions for entries
  api/worlds/[world]/export/route.ts
components/
  EntryBody.tsx                    # markdown + wiki-link rendering
  EntryForm.tsx, StatusBadge.tsx, KindFilter.tsx
lib/
  slug.ts                          # slugify, uniqueSlug
  links.ts                         # parseLinks, rewriteLinks, toMarkdownLinks
  db/schema.ts, db/client.ts       # Drizzle schema + client factory
  worlds.ts, entries.ts            # data access
  auth.ts                          # password check + session JWT
  export.ts                        # buildExportZip
middleware.ts
tests/ (mirrors lib/), tests/helpers/db.ts (PGlite test DB)
drizzle/ (generated migrations)
```

---

### Task 1: Project scaffold, test setup, repo

**Files:**
- Create: Next.js app (`create-next-app` with TypeScript, Tailwind, App Router, no `src/`), `vitest.config.ts`, `tests/smoke.test.ts`, `docs/superpowers/specs/2026-12-21-worldbuilding-tool-design.md`, this plan under `docs/superpowers/plans/`, `.env.example`

**Interfaces:**
- Produces: `npm test` (Vitest), `npm run build`, `.env.example` keys `DATABASE_URL`, `OWNER_PASSWORD`, `SESSION_SECRET`.

- [ ] **Step 1:** Ask Sam for the repo name (default `worldbuilding-tool`). Scaffold with `npx create-next-app@latest <name> --ts --tailwind --app --eslint --no-src-dir --import-alias "@/*"`.
- [ ] **Step 2:** Install dev deps `vitest @vitejs/plugin-react vite-tsconfig-paths`; add `"test": "vitest run"`. Write `tests/smoke.test.ts` asserting `1 + 1 === 2`.
- [ ] **Step 3:** Run `npm test` → PASS; `npm run build` → succeeds.
- [ ] **Step 4:** Copy the spec (export the design doc as Markdown) and this plan into `docs/superpowers/`.
- [ ] **Step 5:** Create GitHub repo under `woltergrooves`, push, commit `chore: scaffold next app with vitest`.

---

### Task 2: Slugs and wiki-link parsing (pure)

**Files:**
- Create: `lib/slug.ts`, `lib/links.ts`
- Test: `tests/slug.test.ts`, `tests/links.test.ts`

**Interfaces:**
- Produces:
  - `slugify(title: string): string`
  - `uniqueSlug(base: string, taken: Set<string>): string`
  - `type WikiLink = { target: string; label: string; slug: string }`
  - `parseLinks(body: string): WikiLink[]` — syntax `[[Target]]` or `[[Target|label]]`; de-duplicated by slug, in order of first appearance.
  - `rewriteLinks(body: string, oldTitle: string, newTitle: string): string` — matches by slug, keeps any `|label`.
  - `toMarkdownLinks(body: string, resolve: (slug: string) => string | null): string` — replaces each wiki link with `[label](href)` when resolved, or `[label](#missing:slug)` when not.

- [ ] **Step 1: Write failing tests**

```ts
expect(slugify("Ëlvenhof")).toBe("elvenhof");
expect(slugify("The Sea-King's Oath")).toBe("the-sea-kings-oath");
expect(slugify("  Dragon 🐉 Age ")).toBe("dragon-age");
expect(slugify("🐉")).toBe("entry");
expect(uniqueSlug("elvenhof", new Set(["elvenhof", "elvenhof-2"]))).toBe("elvenhof-3");
expect(parseLinks("Born in [[Ëlvenhof]], fled to [[elvenhof|the old city]] and [[Varn]]."))
  .toEqual([
    { target: "Ëlvenhof", label: "Ëlvenhof", slug: "elvenhof" },
    { target: "Varn", label: "Varn", slug: "varn" },
  ]);
expect(parseLinks("no links, [single] brackets, [[ ]] empty")).toEqual([]);
expect(rewriteLinks("See [[Old King]] and [[old king|him]].", "Old King", "Varn the Elder"))
  .toBe("See [[Varn the Elder]] and [[Varn the Elder|him]].");
expect(toMarkdownLinks("[[Varn|the king]] met [[Nobody]]", s => s === "varn" ? "/w/x/e/varn" : null))
  .toBe("[the king](/w/x/e/varn) met [Nobody](#missing:nobody)");
```

- [ ] **Step 2:** `npm test -- links slug` → FAIL (modules missing).
- [ ] **Step 3:** Implement. `slugify`: NFD-normalize, strip combining marks, lowercase, drop `'`, non-alphanumerics → `-`, trim/collapse dashes, empty → `"entry"`. Link regex `/\[\[([^\[\]|]+?)(?:\|([^\[\]]+?))?\]\]/g`, ignore targets that are blank after trim.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: slugify and wiki-link parsing`.

---

### Task 3: Database schema and data access

**Files:**
- Create: `lib/db/schema.ts`, `lib/db/client.ts`, `lib/worlds.ts`, `lib/entries.ts`, `drizzle.config.ts`, `tests/helpers/db.ts`
- Test: `tests/worlds.test.ts`, `tests/entries.test.ts`

**Interfaces:**
- Consumes: `slugify`, `uniqueSlug`, `parseLinks`, `rewriteLinks` (Task 2).
- Produces:
  - Tables: `worlds(id uuid pk, name text, slug text unique, loreLanguage 'nl'|'en', createdAt)`; `entries(id uuid pk, worldId fk cascade, kind enum, title text, slug text, body text default '', status enum default 'concept', createdAt, updatedAt, unique(worldId, slug))`; `entry_links(fromId fk cascade, toSlug text, worldId, pk(fromId,toSlug))`.
  - `type Db` (Drizzle Postgres database); `getDb(): Db` (Neon in prod from `DATABASE_URL`); `createTestDb(): Promise<Db>` (PGlite, migrations applied).
  - `createWorld(db, { name, loreLanguage }): Promise<World>`; `listWorlds(db): Promise<World[]>`; `getWorldBySlug(db, slug): Promise<World | null>`
  - `createEntry(db, worldId, { kind, title, body?, status? }): Promise<Entry>`
  - `updateEntry(db, entryId, patch: Partial<{ kind, title, body, status }>): Promise<Entry>` — on title change: new unique slug, and `rewriteLinks` in every other entry of the world that links to the old slug (in one transaction); always recomputes `entry_links` for the entry.
  - `deleteEntry(db, entryId): Promise<void>`
  - `getEntryBySlug(db, worldId, slug): Promise<Entry | null>`
  - `listEntries(db, worldId, filter?: { kind?, status? }): Promise<Entry[]>` — sorted by title.
  - `getBacklinks(db, worldId, slug): Promise<Pick<Entry,'id'|'title'|'slug'|'kind'>[]>`
  - `resolveSlugs(db, worldId, slugs: string[]): Promise<Set<string>>` — which exist.
  - `searchEntries(db, worldId, q: string): Promise<Entry[]>` — case-insensitive match in title or body; title matches first; empty `q` → `[]`.

- [ ] **Step 1: Write failing tests** (each test gets a fresh `createTestDb()`):
  - world slugs: two worlds named "Aeloria" → slugs `aeloria`, `aeloria-2`.
  - `createEntry` defaults to status `concept`; same title twice in a world → slugs `varn`, `varn-2`; same title in another world → `varn`.
  - Entry A with body `[[Varn]]`, entry "Varn" exists → `getBacklinks(world, "varn")` returns A; after `updateEntry(A, { body: "nothing" })` → `[]`.
  - Link `[[varn]]` (lowercase) counts as a backlink to "Varn".
  - Rename "Varn" → "Varn the Elder": entry slug becomes `varn-the-elder`; A's body is now `[[Varn the Elder]]`; `getBacklinks(world, "varn-the-elder")` returns A; entries in another world containing `[[Varn]]` are untouched.
  - `deleteEntry` removes it and its outgoing links; A still contains `[[Varn]]` text and `resolveSlugs(world, ["varn"])` is empty.
  - `listEntries(world, { status: "canon" })` returns only canon; `{ kind: "place" }` only places.
  - `searchEntries(world, "DRAGON")` finds an entry titled "Dragon Age" before one with "dragon" only in its body; `searchEntries(world, "  ")` → `[]`.
- [ ] **Step 2:** `npm test -- entries worlds` → FAIL.
- [ ] **Step 3:** Install `drizzle-orm @neondatabase/serverless @electric-sql/pglite` and dev `drizzle-kit`; write schema, `npx drizzle-kit generate`, implement functions. Search via `ilike` with escaped `%`/`_`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: worlds, entries, links and search data layer`.

---

### Task 4: Owner login and route protection

**Files:**
- Create: `lib/auth.ts`, `middleware.ts`, `app/login/page.tsx`, `app/login/actions.ts`
- Test: `tests/auth.test.ts`, `tests/middleware.test.ts`

**Interfaces:**
- Produces:
  - `checkPassword(input: string): boolean` — constant-time compare against `OWNER_PASSWORD`; false when env var is unset.
  - `createSessionToken(): Promise<string>` (HS256 via `jose`, secret `SESSION_SECRET`, 30-day expiry); `verifySessionToken(token?: string): Promise<boolean>`
  - Cookie name `wb_session` (httpOnly, secure, sameSite lax).
  - Middleware matcher: everything except `/login`, `/_next/*`, `/manifest.webmanifest`, icons. No/invalid session → page requests redirect to `/login?next=<path>`, `/api/*` → `401`.
  - `login(formData)` server action: wrong password → re-render with "Wrong password"; right → set cookie, redirect to `next` (only same-origin paths starting with `/`, else `/`).

- [ ] **Step 1: Write failing tests:** right/wrong/unset password; a valid token verifies; a token signed with another secret, an expired token, and `undefined` do not; middleware returns redirect to `/login?next=%2Fw%2Fx` for `/w/x` without cookie, `401` for `/api/worlds/x/export`, passes through with a valid cookie; `next=https://evil.com` resolves to `/`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: owner login and route protection`.

---

### Task 5: Worlds screen

**Files:**
- Create: `app/page.tsx`, `app/actions/worlds.ts`, `app/layout.tsx` (modify), `app/globals.css` (modify), `app/manifest.ts`
- Test: `tests/actions-worlds.test.ts`

**Interfaces:**
- Consumes: `createWorld`, `listWorlds`, `getDb`.
- Produces: `createWorldAction(formData)` — fields `name` (required, trimmed, 1–80 chars), `loreLanguage` (`nl`|`en`, default `en`); returns `{ error: string }` on invalid input, otherwise redirects to `/w/<slug>`.

- [ ] **Step 1:** Failing tests for `createWorldAction` with a test DB injected (blank name → error "Name is required"; 81 chars → error; valid → world exists).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement page (list of worlds as large tappable cards, form below), base layout (serif body font, parchment light theme, ink dark theme), web manifest (`name`, `display: "standalone"`, theme colors, icon).
- [ ] **Step 4:** Tests PASS; `npm run dev`, check on a 390px-wide viewport that it reads well.
- [ ] **Step 5:** Commit `feat: worlds screen and app shell`.

---

### Task 6: Codex — index, entry view, create/edit

**Files:**
- Create: `app/w/[world]/page.tsx`, `app/w/[world]/new/page.tsx`, `app/w/[world]/e/[entry]/page.tsx`, `app/w/[world]/e/[entry]/edit/page.tsx`, `app/w/[world]/actions.ts`, `components/EntryBody.tsx`, `components/EntryForm.tsx`, `components/StatusBadge.tsx`, `components/KindFilter.tsx`
- Test: `tests/actions-entries.test.ts`, `tests/entry-body.test.tsx`

**Interfaces:**
- Consumes: Task 3 data functions, `toMarkdownLinks`, `parseLinks`.
- Produces:
  - `saveEntryAction(worldSlug, entryId | null, formData)` — fields `title` (required, 1–120), `kind`, `status`, `body`; redirects to the entry page by its (possibly new) slug.
  - `deleteEntryAction(worldSlug, entryId)` — redirects to the world index.
  - `<EntryBody body worldSlug existingSlugs: Set<string> />` — renders markdown; resolved links go to `/w/<world>/e/<slug>`; missing links render as a red link to `/w/<world>/new?title=<target>`.

- [ ] **Step 1:** Failing tests: save with blank title → error; new entry saved → redirects to its slug; renaming via action keeps the other entry's link working (reuse Task 3 behavior); `EntryBody` renders an existing link as `<a href="/w/aeloria/e/varn">` and a missing one with class `missing` and href `/w/aeloria/new?title=Nobody`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. Index: kind filter chips + status filter, grouped by kind. Entry page: title, kind, status badge, body, "Referenced by" list (backlinks), Edit button. Edit form: textarea body (monospace-free, comfortable on iPad), kind/status selects, Delete with `confirm()`. New-entry page pre-fills `title` from the query string.
- [ ] **Step 4:** Tests PASS; manual check in dev: create "Varn", create "Ëlvenhof" linking `[[varn]]`, see backlink on Varn, rename Varn, link still works.
- [ ] **Step 5:** Commit `feat: codex pages with wiki links and backlinks`.

---

### Task 7: Search

**Files:**
- Create: `app/w/[world]/search/page.tsx`; Modify: world index header (search field)
- Test: covered by Task 3 `searchEntries` tests; add `tests/search-page.test.tsx` for the empty state.

**Interfaces:**
- Consumes: `searchEntries`.
- Produces: `/w/<world>/search?q=` — results with title, kind, status and a ~140-char snippet around the first match; empty or no-result states say "No entries match "<q>"".

- [ ] **Step 1:** Failing test: snippet helper `snippet(body: string, q: string, len = 140): string` centers on the first case-insensitive match and adds `…` when trimmed (put it in `lib/entries.ts`).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement page + helper. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: search within a world`.

---

### Task 8: Export

**Files:**
- Create: `lib/export.ts`, `app/api/worlds/[world]/export/route.ts`; Modify: world index (Export button)
- Test: `tests/export.test.ts`

**Interfaces:**
- Consumes: `getWorldBySlug`, `listEntries`.
- Produces: `buildExportZip(world: World, entries: Entry[]): Promise<Uint8Array>` — `world.json` = `{ world, entries, exportedAt }`; `entries/<kind>/<slug>.md` each starting with YAML front matter (`title`, `kind`, `status`, `updatedAt`) then the body unchanged. Route returns it as `application/zip`, filename `<world-slug>-<YYYY-MM-DD>.zip`; unknown world → 404.

- [ ] **Step 1:** Failing tests: zip contains `world.json` with 2 entries; contains `entries/place/elvenhof.md` whose front matter has `status: concept` and whose body keeps `[[Varn]]` verbatim; a title with a colon is quoted in YAML.
- [ ] **Step 2:** FAIL. **Step 3:** Implement with `jszip`. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: world export as zip`.

---

### Task 9: Deploy to Vercel and verify on iPhone

**Files:**
- Modify: `README.md` (setup, env vars, how to run migrations)

- [ ] **Step 1:** Create the Vercel project from the GitHub repo; add Neon Postgres via the Vercel Marketplace (sets `DATABASE_URL`); add `OWNER_PASSWORD` (Sam sets it himself in the Vercel dashboard — never typed by Claude) and `SESSION_SECRET` (32+ random bytes).
- [ ] **Step 2:** Run migrations against Neon: `npx drizzle-kit migrate`.
- [ ] **Step 3:** Deploy; open the production URL without logging in → redirected to `/login`; `curl -i <url>/api/worlds/x/export` → `401`.
- [ ] **Step 4:** Sam logs in on iPhone, adds to Home Screen, creates a world and three linked entries, checks they appear on iPad, and downloads an export.
- [ ] **Step 5:** Commit README, tag `v0.1-fundament`.

---

## Next plans (not in this one)

Phase 2 Timeline & Map · Phase 3 Library (AI texts + canon flow) · Phase 4 Question-asker & Guardian · Phase 5 Polish, iPad layout, Wolter Studios portal link. Each gets its own plan once the previous phase is live.
