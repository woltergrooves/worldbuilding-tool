import { getDb } from "@/lib/db/client";
import { listEntries } from "@/lib/entries";
import { buildExportZip, exportFilename } from "@/lib/export";
import { hasSession } from "@/lib/session";
import { getWorldBySlug } from "@/lib/worlds";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ world: string }> }) {
  if (!(await hasSession())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = await getDb();
  const world = await getWorldBySlug(db, (await params).world);
  if (!world) return Response.json({ error: "World not found" }, { status: 404 });

  const zip = await buildExportZip(world, await listEntries(db, world.id));
  return new Response(new Blob([zip as BlobPart], { type: "application/zip" }), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${exportFilename(world.slug)}"`,
      "Cache-Control": "no-store",
    },
  });
}
