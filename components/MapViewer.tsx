"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition, type PointerEvent } from "react";
import type { ActionState } from "./useSubmit";

export type ViewerPin = {
  id: string;
  entryId: string;
  x: number;
  y: number;
  title: string;
  detail: string;
  href: string;
};

type View = { x: number; y: number; s: number };
type Size = { w: number; h: number };

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function MapViewer({ map, pins, entries, focusEntryId, place, remove }: {
  map: { id: string; name: string; width: number; height: number; src: string };
  pins: ViewerPin[];
  /** What can be pinned: places first. */
  entries: { id: string; title: string; kind: string }[];
  focusEntryId?: string;
  place: (input: { mapId: string; entryId: string; x: number; y: number }) => Promise<ActionState>;
  remove: (pinId: string) => Promise<ActionState>;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size | null>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, s: 1 });
  const [selected, setSelected] = useState<string | null>(focusEntryId ?? null);
  const [placing, setPlacing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const fitScale = (b: Size) => Math.min(b.w / map.width, b.h / map.height);
  /** Keep the map in sight: centred when smaller than the frame, edge to edge when larger. */
  const settle = useCallback(
    (v: View, b: Size): View => {
      const min = Math.min(b.w / map.width, b.h / map.height);
      const s = clamp(v.s, min, Math.max(min * 12, 2));
      const axis = (pos: number, frame: number, full: number) =>
        full <= frame ? (frame - full) / 2 : clamp(pos, frame - full, 0);
      return { s, x: axis(v.x, b.w, map.width * s), y: axis(v.y, b.h, map.height * s) };
    },
    [map.width, map.height],
  );

  // First view: the whole map, or close to the pin we came for.
  const framed = useRef(false);
  useEffect(() => {
    const el = box.current!;
    const observer = new ResizeObserver(() => {
      const b = { w: el.clientWidth, h: el.clientHeight };
      if (!b.w || !b.h) return;
      setSize(b);
      if (framed.current) return setView((v) => settle(v, b));
      framed.current = true;
      const min = Math.min(b.w / map.width, b.h / map.height);
      const pin = pins.find((p) => p.entryId === focusEntryId);
      const s = min * 2.5;
      setView(
        settle(
          pin
            ? { s, x: b.w / 2 - pin.x * map.width * s, y: b.h / 2 - pin.y * map.height * s }
            : { s: min, x: 0, y: 0 },
          b,
        ),
      );
    });
    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only frames once per map
  }, [settle]);

  const zoomAt = useCallback(
    (cx: number, cy: number, factor: number) => {
      const el = box.current!;
      const b = { w: el.clientWidth, h: el.clientHeight };
      setView((v) => {
        const min = Math.min(b.w / map.width, b.h / map.height);
        const s = clamp(v.s * factor, min, Math.max(min * 12, 2));
        const k = s / v.s;
        return settle({ s, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k }, b);
      });
    },
    [map.width, map.height, settle],
  );

  useEffect(() => {
    const el = box.current!;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.002));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const travelled = useRef(0);

  const at = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest(".map-zoom")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (fingers.current.size === 0) travelled.current = 0;
    fingers.current.set(e.pointerId, at(e));
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const before = fingers.current.get(e.pointerId);
    if (!before || !size) return;
    const now = at(e);
    const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1];
    fingers.current.set(e.pointerId, now);
    const [dx, dy] = [now.x - before.x, now.y - before.y];
    if (other) {
      travelled.current += 100; // a pinch is never a tap
      const was = Math.hypot(before.x - other.x, before.y - other.y);
      const is = Math.hypot(now.x - other.x, now.y - other.y);
      if (was > 0) zoomAt((now.x + other.x) / 2, (now.y + other.y) / 2, is / was);
      setView((v) => settle({ ...v, x: v.x + dx / 2, y: v.y + dy / 2 }, size));
    } else {
      travelled.current += Math.hypot(dx, dy);
      setView((v) => settle({ ...v, x: v.x + dx, y: v.y + dy }, size));
    }
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!fingers.current.delete(e.pointerId) || fingers.current.size > 0) return;
    if (e.type === "pointercancel" || travelled.current > 10) return;
    if (!placing) {
      // Dragging may start on a pin, so the frame owns the gesture and finds the pin itself.
      const pin = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>(".pin");
      const id = pin?.dataset.entry ?? null;
      return setSelected((was) => (was === id ? null : id));
    }
    const p = at(e);
    const x = (p.x - view.x) / (map.width * view.s);
    const y = (p.y - view.y) / (map.height * view.s);
    if (x < 0 || x > 1 || y < 0 || y > 1) return setError("Tap a spot on the map itself");
    const entryId = placing;
    run(() => place({ mapId: map.id, entryId, x, y }), () => {
      setPlacing(null);
      setSelected(entryId);
    });
  };

  const run = (task: () => Promise<ActionState>, then: () => void) => {
    setError(null);
    start(async () => {
      const result = await task().catch(() => ({ error: "That did not get through. Try again." }));
      if (result.error) setError(result.error);
      else then();
    });
  };

  const current = pins.find((p) => p.entryId === selected);
  const placingTitle = entries.find((e) => e.id === placing)?.title;
  const pinned = new Set(pins.map((p) => p.entryId));
  const free = entries.filter((e) => !pinned.has(e.id));
  const middle = size ? [size.w / 2, size.h / 2] : [0, 0];

  return (
    <div className="map">
      <div
        ref={box}
        className={`map-frame${placing ? " placing" : ""}`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- private image, already sized */}
        <img
          src={map.src}
          alt={`Map of ${map.name}`}
          draggable={false}
          width={map.width}
          height={map.height}
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})`, opacity: size ? 1 : 0 }}
        />
        {size
          ? pins.map((p) => (
              <button
                key={p.id}
                type="button"
                className="pin"
                aria-pressed={p.entryId === selected}
                style={{
                  left: view.x + p.x * map.width * view.s,
                  top: view.y + p.y * map.height * view.s,
                }}
                data-entry={p.entryId}
                onClick={(e) => {
                  // Keyboard only; taps are handled by the frame.
                  if (e.detail === 0) setSelected(p.entryId === selected ? null : p.entryId);
                }}
              >
                <span className="pin-label">{p.title}</span>
              </button>
            ))
          : null}
        <div className="map-zoom">
          <button type="button" aria-label="Zoom in" onClick={() => zoomAt(middle[0], middle[1], 1.6)}>+</button>
          <button type="button" aria-label="Zoom out" onClick={() => zoomAt(middle[0], middle[1], 1 / 1.6)}>−</button>
          <button
            type="button"
            aria-label="Show the whole map"
            onClick={() => size && setView(settle({ x: 0, y: 0, s: fitScale(size) }, size))}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
          </button>
        </div>
      </div>

      <div className="map-tray" aria-live="polite">
        {error ? <p className="error" role="alert">{error}</p> : null}
        {placing ? (
          <div className="row between">
            <p>{pending ? "Placing the pin…" : `Tap where ${placingTitle ?? "it"} lies.`}</p>
            <button type="button" className="btn quiet" onClick={() => setPlacing(null)}>Cancel</button>
          </div>
        ) : current ? (
          <div className="map-card">
            <h2><Link href={current.href}>{current.title}</Link></h2>
            {current.detail ? <p>{current.detail}</p> : null}
            <div className="row">
              <Link className="btn" href={current.href}>Read the entry</Link>
              <button type="button" className="btn quiet" onClick={() => setPlacing(current.entryId)}>Move pin</button>
              <button
                type="button"
                className="btn quiet"
                disabled={pending}
                onClick={() => run(() => remove(current.id), () => setSelected(null))}
              >
                Remove pin
              </button>
            </div>
          </div>
        ) : entries.length === 0 ? (
          <p className="muted">Write an entry in the Codex first, then pin it here.</p>
        ) : free.length === 0 ? (
          <p className="muted">Every entry is on this map. Tap a pin to read about it.</p>
        ) : (
          <label className="field">
            <span>Put an entry on the map</span>
            <select value="" onChange={(e) => { setError(null); setPlacing(e.target.value || null); }}>
              <option value="">Choose an entry</option>
              {free.map((e) => (
                <option key={e.id} value={e.id}>{e.title} ({e.kind})</option>
              ))}
            </select>
          </label>
        )}
      </div>
    </div>
  );
}
