import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ActionButton";
import { EraForm } from "@/components/EraForm";
import { DeleteWorldForm, WorldSettingsForm } from "@/components/WorldSettingsForm";
import { dailyLimit, usedToday } from "@/lib/ai/usage";
import { getDb } from "@/lib/db/client";
import { listEras } from "@/lib/eras";
import { getWorldBySlug } from "@/lib/worlds";
import { deleteEraAction, deleteWorldAction, moveEraAction, saveEraAction, saveWorldAction } from "../actions";

export const metadata = { title: "Settings" };

export default async function SettingsPage({ params }: { params: Promise<{ world: string }> }) {
  const db = await getDb();
  const world = await getWorldBySlug(db, (await params).world);
  if (!world) notFound();
  const [eras, used] = await Promise.all([listEras(db, world.id), usedToday(db)]);
  return (
    <main className="page">
      <h1>Settings</h1>
      <WorldSettingsForm
        action={saveWorldAction.bind(null, world.slug)}
        name={world.name}
        loreLanguage={world.loreLanguage}
      />

      <section className="panel" id="calendar">
        <h2>Calendar</h2>
        {eras.length > 0 ? (
          <ol className="eras">
            {eras.map((era, i) => (
              <li key={era.id}>
                <details>
                  <summary>
                    {era.name} <small className="muted">{era.abbreviation}{era.countsDown ? ", counts down" : ""}</small>
                  </summary>
                  <EraForm action={saveEraAction.bind(null, world.slug, era.id)} initial={era} submit="Save era" />
                  <div className="row">
                    {i > 0 ? (
                      <ActionButton action={moveEraAction.bind(null, world.slug, era.id, -1)} busy="Moving…" className="btn quiet">
                        Move earlier
                      </ActionButton>
                    ) : null}
                    {i < eras.length - 1 ? (
                      <ActionButton action={moveEraAction.bind(null, world.slug, era.id, 1)} busy="Moving…" className="btn quiet">
                        Move later
                      </ActionButton>
                    ) : null}
                    <ActionButton
                      action={deleteEraAction.bind(null, world.slug, era.id)}
                      busy="Deleting…"
                      className="btn quiet danger"
                      confirm={`Delete the era "${era.name}"?`}
                    >
                      Delete era
                    </ActionButton>
                  </div>
                </details>
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted">No eras yet. Entries can have a date once there is one.</p>
        )}
        <h3>{eras.length > 0 ? "A later era" : "The first era"}</h3>
        <EraForm action={saveEraAction.bind(null, world.slug, null)} submit="Add this era" />
      </section>

      <section className="panel">
        <h2>AI</h2>
        <p>
          {used} of {dailyLimit()} requests used today, for all your worlds together.
        </p>
      </section>

      <section className="panel">
        <h2>Backup</h2>
        <p>One zip with every entry, text, question and map of this world.</p>
        <a className="btn" href={`/api/worlds/${world.slug}/export`}>
          Download backup
        </a>
      </section>

      <section className="panel">
        <h2>Delete this world</h2>
        <p>Everything in {world.name} is gone for good. Download a backup first.</p>
        <DeleteWorldForm action={deleteWorldAction.bind(null, world.slug)} name={world.name} />
      </section>
    </main>
  );
}
