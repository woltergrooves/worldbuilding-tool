"use client";

import { useRouter } from "next/navigation";

/** A select whose options are addresses: choosing one goes there. */
export function PushSelect({ label, value, options }: {
  label: string;
  value: string;
  options: { href: string; label: string }[];
}) {
  const router = useRouter();
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => router.push(e.target.value)}>
        {options.map((o) => (
          <option key={o.href} value={o.href}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
