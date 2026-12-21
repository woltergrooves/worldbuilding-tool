import { getDb } from "@/lib/db/client";
import { getMapImage } from "@/lib/maps";
import { hasSession } from "@/lib/session";
import { getWorldBySlug } from "@/lib/worlds";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function GET(_req: Request, { params }: { params: Promise<{ world: string; map: string }> }) {
  if (!(await hasSession())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { world: slug, map } = await params;
  const db = await getDb();
  const world = await getWorldBySlug(db, slug);
  const row = world && UUID.test(map) ? await getMapImage(db, world.id, map) : null;
  if (!row) return Response.json({ error: "Map not found" }, { status: 404 });
  return new Response(row.image as BodyInit, {
    headers: {
      "Content-Type": row.mime,
      "X-Content-Type-Options": "nosniff",
      // An uploaded image never changes; a new one gets a new id.
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
