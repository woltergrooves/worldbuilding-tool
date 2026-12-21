# Codex — worldbuilding tool

A private, single-user archive for building worlds: a linked Codex of peoples, places,
factions, religions, characters, events, languages, artifacts and concepts.

This is **phase 1 (the foundation)**: sign-in, worlds, Codex entries with `[[links]]`,
backlinks, search, a status per entry (Canon / Draft / Apocrypha) and a zip export.
Design and plans live in `docs/superpowers/`.

## How it works

- **Links:** write `[[Title]]` or `[[Title|other words]]` in an entry. Case and accents
  do not matter (`[[elvenhof]]` finds "Ëlvenhof"). A link to a page that does not exist
  yet is red; tapping it starts that page.
- **Renaming** an entry rewrites the links to it in the same world.
- **Export backup** on a world's page downloads a zip with `world.json` and one Markdown
  file per entry.

## Environment variables

| Name | What |
| --- | --- |
| `DATABASE_URL` | Postgres connection string (Neon, added through the Vercel Marketplace) |
| `OWNER_PASSWORD` | Optional. The one password that opens the app. **Without it there is no login: anyone with the link can read, change and delete everything.** Set it in Vercel to switch login on. |
| `SESSION_SECRET` | Optional. Without it the session key is derived from the password and the database URL; changing the password signs every device out. |

## Deploying (Vercel)

`vercel.json` runs the database migrations before every build
(`npm run db:migrate && npm run build`), so a deploy keeps the database up to date.
After changing `lib/db/schema.ts`, run `npm run db:generate` and commit the new file
in `drizzle/`.

## Local development

No Postgres needed: the app can run on an on-disk PGlite database.

```bash
npm install
node scripts/dev-db.mjs                # create/update ./.dev-db
DATABASE_URL=pglite:./.dev-db OWNER_PASSWORD=dev SESSION_SECRET=dev-secret-dev-secret-dev-secret-12 npm run dev
npm test                               # unit tests (in-memory PGlite)
```
