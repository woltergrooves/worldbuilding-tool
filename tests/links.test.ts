import { expect, test } from "vitest";
import { parseLinks, rewriteLinks, toMarkdownLinks } from "@/lib/links";

test("parseLinks finds links, de-duplicated by slug", () => {
  expect(
    parseLinks("Born in [[Ëlvenhof]], fled to [[elvenhof|the old city]] and [[Varn]]."),
  ).toEqual([
    { target: "Ëlvenhof", label: "Ëlvenhof", slug: "elvenhof" },
    { target: "Varn", label: "Varn", slug: "varn" },
  ]);
});

test("parseLinks ignores non-links", () => {
  expect(parseLinks("no links, [single] brackets, [[ ]] empty")).toEqual([]);
});

test("rewriteLinks matches by slug and keeps labels", () => {
  expect(
    rewriteLinks("See [[Old King]] and [[old king|him]].", "Old King", "Varn the Elder"),
  ).toBe("See [[Varn the Elder]] and [[Varn the Elder|him]].");
  expect(rewriteLinks("See [[Other]].", "Old King", "Varn")).toBe("See [[Other]].");
});

test("toMarkdownLinks resolves or marks missing", () => {
  expect(
    toMarkdownLinks("[[Varn|the king]] met [[Nobody]]", (s) =>
      s === "varn" ? "/w/x/e/varn" : null,
    ),
  ).toBe("[the king](/w/x/e/varn) met [Nobody](#missing:nobody)");
});
