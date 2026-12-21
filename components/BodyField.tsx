"use client";

import { useRef, useState } from "react";

/** The writing field. Typing [[ offers the titles that already exist. */
export function BodyField({ name = "body", label, initial, titles, short }: {
  name?: string;
  label: string;
  initial: string;
  titles: string[];
  short?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [open, setOpen] = useState<string | null>(null);

  const look = () => {
    const el = ref.current;
    if (!el) return;
    const m = /\[\[([^\[\]|\n]{0,60})$/.exec(el.value.slice(0, el.selectionStart));
    setOpen(m ? m[1] : null);
  };
  const matches =
    open === null
      ? []
      : titles.filter((t) => t.toLowerCase().includes(open.trim().toLowerCase())).slice(0, 6);

  const pick = (title: string) => {
    const el = ref.current;
    if (!el || open === null) return;
    const from = el.selectionStart - open.length;
    const closed = el.value.slice(el.selectionStart).startsWith("]]");
    el.setRangeText(closed ? title : `${title}]]`, from, el.selectionStart, "end");
    if (closed) el.setSelectionRange(el.selectionStart + 2, el.selectionStart + 2);
    el.focus();
    setOpen(null);
  };

  return (
    <div className="field body-field">
      <label className="field">
        <span>{label}</span>
        <textarea
          ref={ref}
          name={name}
          defaultValue={initial}
          className={short ? "short" : undefined}
          onInput={look}
          onClick={look}
          onKeyUp={look}
        />
      </label>
      {matches.length > 0 ? (
        <div className="suggest" role="group" aria-label="Link to">
          {matches.map((t) => (
            <button
              key={t}
              type="button"
              className="chip"
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => pick(t)}
            >
              {t}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
