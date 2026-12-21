# Codex — worldbuilding tool

A private, single-user archive for building worlds: a linked Codex of peoples, places,
factions, religions, characters, events, languages, artifacts and concepts.

All five phases of the design in `docs/superpowers/` are built.

## The parts

- **Codex:** entries with `[[links]]`, backlinks, search and a status: Canon, Draft or Apocrypha.
  Typing `[[` offers existing titles. A link to a page that does not exist is red; tapping it starts
  that page. Renaming an entry rewrites the links to it, also in Library texts.
- **Timeline:** the world's own calendar. Eras are ordered, and an era can count down ("212 BV").
  Any entry can have a year or a period. Filter by a place or faction.
- **Map:** upload images (scaled down in the browser, stored in the database) and pin entries on them.
- **Library:** in-world texts written by the AI from canon. They arrive as drafts. Once judged, their
  facts can be taken into the Codex, one tap each, as drafts.
- **Questions:** the AI asks about gaps in canon. An answer becomes a draft or is added to an entry.
- **Keeper:** compares an entry or text with canon and lists what clashes.
- **Settings:** name, language, calendar, AI requests used today, backup (zip), delete.

**The rule behind all of it:** only the owner makes something canon, and the AI only ever sees canon
as fact (`lib/ai/context.ts`).

## Environment variables

| Name | What |
| --- | --- |
| `DATABASE_URL` | Postgres connection string (Neon, added through the Vercel Marketplace) |
| `OWNER_PASSWORD` | Optional. The one password that opens the app. **Without it there is no login: anyone with the link can read, change and delete everything.** Set it in Vercel to switch login on. |
| `SESSION_SECRET` | Optional. Without it the session key is derived from the password and the database URL; changing the password signs every device out. |
| `AI_DAILY_LIMIT` | Optional. AI requests per day for the whole app, 40 by default. `0` switches the AI off. |
| `AI_MODEL_FAST`, `AI_MODEL_WRITER` | Optional. Model ids on the Vercel AI Gateway. Fast does questions, checks and facts; writer does Library texts. |

On Vercel the AI Gateway needs no key: the app signs in with its own deployment token. Usage is paid
from the AI Gateway credit of the Vercel team. Anywhere else, set `AI_GATEWAY_API_KEY`.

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
AI_FAKE=1                              # add this to `npm run dev` for canned AI answers
npm test                               # unit tests (in-memory PGlite)
```
