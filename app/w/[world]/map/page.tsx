import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ActionButton";
import { MapUpload } from "@/components/MapUpload";
import { MapViewer } from "@/components/MapViewer";
import { getDb } from "@/lib/db/client";
import { listEntries, snippet } from "@/lib/entries";
import { KIND_LABEL } from "@/lib/labels";
import { listMaps, listPins } from "@/lib/maps";
import { getWorldBySlug } from "@/lib/worlds";
import { deleteMapAction, placePinAction, removePinAction } from "../actions";

export const metadata = { title: "Map" };

export default async function MapPage({
  params,
  searchParams,
}: {
  params: Promise<{ world: string }>;
  searchParams: Promise<{ map?: string; entry?: string }>;
}) {
  const { world: worldSlug } = await params;
  const sp = await searchParams;
  const db = await getDb();
  const world = await getWorldBySlug(db, worldSlug);
  if (!world) notFound();
  const [maps, pins, entries] = await Promise.all([
    listMaps(db, world.id),
    listPins(db, world.id),
    listEntries(db, world.id),
  ]);
  const base = `/w/${world.slug}`;
  const map = maps.find((m) => m.id === sp.map) ?? maps[0];

  if (!map) {
    return (
      <main className="page">
        <h1>Map</h1>
        <p className="lede">
          Upload a map of {world.name}. A photo of a pencil sketch works too. Then pin your entries where they
          belong.
        </p>
        <MapUpload worldSlug={world.slug} />
      </main>
    );
  }

  const byId = new Map(entries.map((e) => [e.id, e]));
  const mapPins = pins
    .filter((p) => p.mapId === map.id)
    .flatMap((p) => {
      const e = byId.get(p.entryId);
      return e
        ? [{ ...p, title: e.title, detail: snippet(e.body, "", 160), href: `${base}/e/${e.slug}` }]
        : [];
    });
  const placesFirst = [...entries].sort((a, b) => Number(b.kind === "place") - Number(a.kind === "place"));

  return (
    <main className="page wide">
      <h1>{map.name}</h1>
      {maps.length > 1 ? (
        <nav className="chips" aria-label="Maps">
          {maps.map((m) => (
            <Link key={m.id} className="chip" aria-current={m.id === map.id} href={`${base}/map?map=${m.id}`}>
              {m.name}
            </Link>
          ))}
        </nav>
      ) : null}
      <MapViewer
        key={`${map.id}-${sp.entry ?? ""}`}
        map={{ id: map.id, name: map.name, width: map.width, height: map.height, src: `/api/worlds/${world.slug}/maps/${map.id}` }}
        pins={mapPins}
        entries={placesFirst.map((e) => ({ id: e.id, title: e.title, kind: KIND_LABEL[e.kind] }))}
        focusEntryId={entries.find((e) => e.slug === sp.entry)?.id}
        place={placePinAction.bind(null, world.slug)}
        remove={removePinAction.bind(null, world.slug)}
      />
      <details className="more">
        <summary>Add another map, or remove this one</summary>
        <MapUpload worldSlug={world.slug} />
        <ActionButton
          action={deleteMapAction.bind(null, world.slug, map.id)}
          className="btn danger"
          busy="Removing…"
          confirm={`Remove the map "${map.name}" and its pins? Your entries stay. This cannot be undone.`}
        >
          Remove the map {map.name}
        </ActionButton>
      </details>
    </main>
  );
}
