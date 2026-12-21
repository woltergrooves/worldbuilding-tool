"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const MAX_BYTES = 3_800_000;

/** Scale a photo or drawing down to something the archive can keep. */
async function prepare(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    for (const [side, quality] of [[4000, 0.88], [3200, 0.85], [2600, 0.8], [2000, 0.75], [1400, 0.7]]) {
      const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#fff"; // JPEG has no transparency
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
      if (blob && blob.size <= MAX_BYTES) return { blob, width: canvas.width, height: canvas.height };
    }
    throw new Error("too large");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function MapUpload({ worldSlug }: { worldSlug: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const file = fields.get("file");
    if (!(file instanceof File) || file.size === 0) return setError("Choose an image");
    setBusy(true);
    setError(null);
    try {
      const { blob, width, height } = await prepare(file).catch(() => {
        throw new Error("This image could not be read. Try a JPEG or PNG.");
      });
      const body = new FormData();
      body.set("name", String(fields.get("name") ?? ""));
      body.set("width", String(width));
      body.set("height", String(height));
      body.set("image", blob, "map.jpg");
      const res = await fetch(`/api/worlds/${worldSlug}/maps`, { method: "POST", body }).catch(() => {
        throw new Error("The upload did not get through. Try again.");
      });
      const data = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
      if (!data.id) throw new Error(data.error ?? "The upload did not get through. Try again.");
      router.push(`/w/${worldSlug}/map?map=${data.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The upload did not get through. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="stack" onSubmit={onSubmit}>
      <label className="field">
        <span>Name of the map</span>
        <input name="name" required maxLength={80} autoComplete="off" />
      </label>
      <label className="field">
        <span>Image, drawn by hand or made in a map maker</span>
        <input type="file" name="file" accept="image/*" required />
      </label>
      {error ? <p className="error" role="alert">{error}</p> : null}
      <div>
        <button className="btn primary" disabled={busy}>
          {busy ? "Uploading…" : "Add this map"}
        </button>
      </div>
    </form>
  );
}
