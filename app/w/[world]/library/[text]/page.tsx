import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ActionButton";
import { EntryBody } from "@/components/EntryBody";
import { KeeperPanel } from "@/components/KeeperPanel";
import { StatusBadge } from "@/components/StatusBadge";
import { getCheck } from "@/lib/checks";
import { getDb } from "@/lib/db/client";
import { listEntries } from "@/lib/entries";
import { FORM_LABEL, KIND_LABEL } from "@/lib/labels";
import { slugify } from "@/lib/slug";
import { getText } from "@/lib/texts";
import { getWorldBySlug } from "@/lib/worlds";
import {
  addFactAction,
  checkTextAction,
  deleteTextAction,
  findFactsAction,
  setTextStatusAction,
} from "../../actions";

export const maxDuration = 120;

export async function generateMetadata({ params }: { params: Promise<{ world: string; text: string }> }) {
  const { world: worldSlug, text: id } = await params;
  const db = await getDb();
  const world = await getWorldBySlug(db, worldSlug);
  const text = world && (await getText(db, world.id, id));
  return { title: text?.title ?? "Not found" };
}

export default async function TextPage({ params }: { params: Promise<{ world: string; text: string }> }) {
  const { world: worldSlug, text: id } = await params;
  const db = await getDb();
  const world = await getWorldBySlug(db, worldSlug);
  if (!world) notFound();
  const text = await getText(db, world.id, id);
  if (!text) notFound();
  const [entries, check] = await Promise.all([listEntries(db, world.id), getCheck(db, text.id)]);
  const base = `/w/${world.slug}`;
  const bySlug = new Map(entries.map((e) => [e.slug, e]));

  return (
    <main className="page reading">
      <article className="book">
        <header>
          <h1>{text.title}</h1>
          <p>{[FORM_LABEL[text.form], text.author && `by ${text.author}`].filter(Boolean).join(" ")}</p>
          {text.dateLine ? <p className="date-line">{text.dateLine}</p> : null}
        </header>
        <EntryBody body={text.body} worldSlug={world.slug} existingSlugs={new Set(bySlug.keys())} />
      </article>

      <section className="panel judgement">
        <h2>Your judgement</h2>
        <p>
          <StatusBadge status={text.status} />{" "}
          {text.status === "concept"
            ? "Nothing in this text counts as true until you say so."
            : text.status === "canon"
              ? "This text is true, and the AI builds on it."
              : "This text exists in the world, but it is not to be trusted. The AI does not use it."}
        </p>
        <div className="row">
          {text.status !== "canon" ? (
            <ActionButton action={setTextStatusAction.bind(null, world.slug, text.id, "canon")} className="btn primary" busy="Saving…">
              Make canon
            </ActionButton>
          ) : null}
          {text.status !== "apocrypha" ? (
            <ActionButton action={setTextStatusAction.bind(null, world.slug, text.id, "apocrypha")} busy="Saving…">
              Make apocrypha
            </ActionButton>
          ) : null}
          <Link className="btn quiet" href={`${base}/library/${text.id}/edit`}>
            Edit
          </Link>
          <ActionButton
            action={deleteTextAction.bind(null, world.slug, text.id)}
            className="btn quiet danger"
            busy="Discarding…"
            confirm={`Discard "${text.title}"? This cannot be undone.`}
          >
            Discard
          </ActionButton>
        </div>
      </section>

      {text.status !== "concept" ? (
        <section className="panel">
          <h2>Facts for the Codex</h2>
          {text.facts === null ? (
            <p className="muted">Pick out what this text adds to the world, and keep what you like as drafts.</p>
          ) : text.facts.length === 0 ? (
            <p className="muted">This text adds nothing the Codex does not have.</p>
          ) : (
            <ul className="facts">
              {text.facts.map((f, i) => {
                const existing = bySlug.get(slugify(f.title));
                return (
                  <li key={i}>
                    <h3>
                      {f.title} <small className="muted">{KIND_LABEL[f.kind]}</small>
                    </h3>
                    <EntryBody body={f.body} worldSlug={world.slug} existingSlugs={new Set(bySlug.keys())} />
                    {f.added ? (
                      <p className="hint">
                        In the Codex{existing ? <>: <Link href={`${base}/e/${existing.slug}`}>{existing.title}</Link></> : null}
                      </p>
                    ) : existing ? (
                      <Link className="btn" href={`${base}/e/${existing.slug}/edit?text=${text.id}&fact=${i}`}>
                        Add to {existing.title}
                      </Link>
                    ) : (
                      <ActionButton action={addFactAction.bind(null, world.slug, text.id, i)} busy="Adding…">
                        Add as draft
                      </ActionButton>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <ActionButton action={findFactsAction.bind(null, world.slug, text.id)} busy="Reading the text…">
            {text.facts === null ? "Find the facts" : "Look again"}
          </ActionButton>
        </section>
      ) : null}

      <KeeperPanel
        check={check}
        updatedAt={text.updatedAt}
        action={checkTextAction.bind(null, world.slug, text.id)}
        hrefs={new Map(entries.map((e) => [e.title, `${base}/e/${e.slug}`]))}
      />
    </main>
  );
}
