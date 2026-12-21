"use client";

import { ENTRY_KINDS, ENTRY_STATUSES, type EntryKind, type EntryStatus, type Era } from "@/lib/db/schema";
import type { Dated } from "@/lib/dates";
import { KIND_LABEL, STATUS_LABEL } from "@/lib/labels";
import { BodyField } from "./BodyField";
import { useSubmit, type ActionState } from "./useSubmit";

export type EntryFormState = ActionState;

export function EntryForm({
  action,
  cancelHref,
  initial,
  eras,
  titles,
  erasHref,
  fact,
}: {
  action: (prev: EntryFormState, formData: FormData) => Promise<EntryFormState>;
  cancelHref: string;
  initial: { title: string; kind: EntryKind; status: EntryStatus; body: string } & Partial<Dated>;
  eras: Era[];
  titles: string[];
  erasHref: string;
  /** "textId:index" of the Library fact this edit takes over. */
  fact?: string;
}) {
  const { state, onSubmit, pending } = useSubmit(action);
  const lastEra = eras[eras.length - 1]?.id ?? "";
  return (
    <form onSubmit={onSubmit} className="stack">
      {fact ? <input type="hidden" name="fact" value={fact} /> : null}
      <label className="field">
        <span>Title</span>
        <input name="title" defaultValue={initial.title} required maxLength={120} autoComplete="off" />
      </label>
      <div className="pair">
        <label className="field">
          <span>Kind</span>
          <select name="kind" defaultValue={initial.kind}>
            {ENTRY_KINDS.map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Status</span>
          <select name="status" defaultValue={initial.status}>
            {ENTRY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {eras.length > 0 ? (
        <fieldset className="dates">
          <legend>Date (optional)</legend>
          <div className="pair">
            <YearField label="Year" year="year" era="eraId" value={initial.year} eraId={initial.eraId ?? lastEra} eras={eras} />
            <YearField label="Until" year="endYear" era="endEraId" value={initial.endYear} eraId={initial.endEraId ?? initial.eraId ?? lastEra} eras={eras} />
          </div>
        </fieldset>
      ) : (
        <p className="hint">
          To date this entry, first <a href={erasHref}>name an era</a> in this world’s calendar.
        </p>
      )}
      <BodyField label="Text" initial={initial.body} titles={titles} />
      <p className="hint">
        Type [[ to link to another entry. [[Its Title|other words]] changes what the link says.
        Markdown works: **bold**, *italic*, # heading, &gt; quote.
      </p>
      {state.error ? (
        <p className="error" role="alert">
          {state.error}
        </p>
      ) : null}
      <div className="row">
        <button className="btn primary" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        <a className="btn quiet" href={cancelHref}>
          Cancel
        </a>
      </div>
    </form>
  );
}

function YearField({ label, year, era, value, eraId, eras }: {
  label: string;
  year: string;
  era: string;
  value?: number | null;
  eraId: string;
  eras: Era[];
}) {
  return (
    <div className="year-field">
      <label className="field">
        <span>{label}</span>
        <input name={year} inputMode="numeric" pattern="[0-9]*" maxLength={7} defaultValue={value ?? ""} autoComplete="off" />
      </label>
      <label className="field">
        <span>Era</span>
        <select name={era} defaultValue={eraId}>
          {eras.map((e) => (
            <option key={e.id} value={e.id}>
              {e.abbreviation}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
