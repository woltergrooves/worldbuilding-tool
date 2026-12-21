import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ActionButton";
import { AnswerForm } from "@/components/AnswerForm";
import { getDb } from "@/lib/db/client";
import { listEntries } from "@/lib/entries";
import { listQuestions } from "@/lib/questions";
import { getWorldBySlug } from "@/lib/worlds";
import { answerAction, askAction, dismissAction } from "../actions";

export const metadata = { title: "Questions" };
export const maxDuration = 120;

export default async function QuestionsPage({ params }: { params: Promise<{ world: string }> }) {
  const db = await getDb();
  const world = await getWorldBySlug(db, (await params).world);
  if (!world) notFound();
  const [questions, entries] = await Promise.all([listQuestions(db, world.id), listEntries(db, world.id)]);
  const open = questions.filter((q) => q.status === "open");
  const answered = questions.filter((q) => q.status === "answered");
  const byId = new Map(entries.map((e) => [e.id, e]));
  const options = entries.map((e) => ({ id: e.id, title: e.title }));
  const titles = entries.map((e) => e.title);
  const base = `/w/${world.slug}`;
  return (
    <main className="page">
      <h1>Questions</h1>
      {open.length === 0 ? (
        <p className="lede">
          The AI reads your canon, looks for gaps and asks about them. Your answers become drafts in the Codex.
        </p>
      ) : (
        <ul className="questions">
          {open.map((q) => {
            const about = q.entryId ? byId.get(q.entryId) : undefined;
            return (
              <li key={q.id}>
                <h2>{q.question}</h2>
                <p className="muted">
                  {q.why}
                  {about ? <> Asked about <Link href={`${base}/e/${about.slug}`}>{about.title}</Link>.</> : null}
                </p>
                <details>
                  <summary>Answer</summary>
                  <AnswerForm
                    action={answerAction.bind(null, world.slug, q.id)}
                    entries={options}
                    about={about?.id ?? null}
                    titles={titles}
                  />
                </details>
                <ActionButton action={dismissAction.bind(null, world.slug, q.id)} className="btn quiet" busy="Dismissing…">
                  Dismiss
                </ActionButton>
              </li>
            );
          })}
        </ul>
      )}
      <ActionButton
        action={askAction.bind(null, world.slug, null)}
        className={open.length === 0 ? "btn primary" : "btn"}
        busy="Thinking of questions…"
      >
        {open.length === 0 ? "Ask me five questions" : "Ask me five more"}
      </ActionButton>
      {answered.length > 0 ? (
        <section className="index-group">
          <h2>Answered</h2>
          <ul className="entry-list">
            {answered.map((q) => {
              const entry = q.answerEntryId ? byId.get(q.answerEntryId) : undefined;
              return (
                <li key={q.id}>
                  {entry ? (
                    <Link className="entry-link" href={`${base}/e/${entry.slug}`}>
                      <span>{q.question}</span>
                      <small className="muted">{entry.title}</small>
                    </Link>
                  ) : (
                    <span className="entry-link">{q.question}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
