import { getDb } from "@/lib/db/client";
import { listEntries } from "@/lib/entries";
import { listEras } from "@/lib/eras";
import { buildExportZip, exportFilename } from "@/lib/export";
import { hasSession } from "@/lib/session";
import { getMapImage, listMaps, listPins } from "@/lib/maps";
import { listQuestions } from "@/lib/questions";
import { listTexts } from "@/lib/texts";
import { getWorldBySlug } from "@/lib/worlds";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ world: string }> }) {
  if (!(await hasSession())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = await getDb();
  const world = await getWorldBySlug(db, (await params).world);
  if (!world) return Response.json({ error: "World not found" }, { status: 404 });

  const [entries, eras, texts, questions, mapList, pins] = await Promise.all([
    listEntries(db, world.id),
    listEras(db, world.id),
    listTexts(db, world.id),
    listQuestions(db, world.id),
    listMaps(db, world.id),
    listPins(db, world.id),
  ]);
  const maps = [];
  for (const info of mapList) {
    const row = await getMapImage(db, world.id, info.id);
    if (row) maps.push({ info, image: row.image });
  }
  const zip = await buildExportZip(world, entries, { eras, texts, questions, maps, pins });
  return new Response(new Blob([zip as BlobPart], { type: "application/zip" }), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${exportFilename(world.slug)}"`,
      "Cache-Control": "no-store",
    },
  });
}
