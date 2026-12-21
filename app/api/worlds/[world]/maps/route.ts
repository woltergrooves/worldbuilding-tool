import { getDb } from "@/lib/db/client";
import { MAX_MAP_BYTES, createMap } from "@/lib/maps";
import { hasSession } from "@/lib/session";
import { getWorldBySlug } from "@/lib/worlds";

export const dynamic = "force-dynamic";

/** Map upload. A route, because server actions stop at 1 MB. */
export async function POST(req: Request, { params }: { params: Promise<{ world: string }> }) {
  if (!(await hasSession())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (Number(req.headers.get("content-length") ?? 0) > MAX_MAP_BYTES + 100_000) {
    return Response.json({ error: "The image is too large (4 MB at most)" }, { status: 413 });
  }
  const db = await getDb();
  const world = await getWorldBySlug(db, (await params).world);
  if (!world) return Response.json({ error: "World not found" }, { status: 404 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("image");
  if (!form || !(file instanceof Blob)) {
    return Response.json({ error: "Choose an image" }, { status: 400 });
  }
  const result = await createMap(db, world.id, {
    name: String(form.get("name") ?? ""),
    image: new Uint8Array(await file.arrayBuffer()),
    width: Number(form.get("width")),
    height: Number(form.get("height")),
  });
  return "error" in result
    ? Response.json(result, { status: 400 })
    : Response.json({ id: result.map.id }, { status: 201 });
}
