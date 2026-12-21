import { expect, test } from "vitest";
import { snippet } from "@/lib/entries";

test("short bodies are returned whole", () => {
  expect(snippet("A small town.", "town")).toBe("A small town.");
});

test("long bodies are centred on the first match, case-insensitive", () => {
  const body = "a".repeat(300) + " The DRAGON sleeps " + "b".repeat(300);
  const s = snippet(body, "dragon");
  expect(s.startsWith("…")).toBe(true);
  expect(s.endsWith("…")).toBe(true);
  expect(s).toContain("The DRAGON sleeps");
  expect(s.length).toBeLessThanOrEqual(142);
});

test("a match at the start has no leading ellipsis; no match starts at the top", () => {
  const body = "Dragon " + "x".repeat(300);
  expect(snippet(body, "dragon").startsWith("Dragon")).toBe(true);
  expect(snippet(body, "dragon").endsWith("…")).toBe(true);
  expect(snippet(body, "zzz").startsWith("Dragon")).toBe(true);
});

test("line breaks are flattened", () => {
  expect(snippet("one\n\ntwo", "two")).toBe("one two");
});

test("wiki links and markdown marks are shown as plain words", () => {
  expect(snippet("The **last king** of [[Ëlvenhof]], [[Varn|the old one]].\n\n> Quote", "king")).toBe(
    "The last king of Ëlvenhof, the old one. Quote",
  );
});
