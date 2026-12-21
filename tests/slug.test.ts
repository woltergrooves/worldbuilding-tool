import { expect, test } from "vitest";
import { slugify, uniqueSlug } from "@/lib/slug";

test("slugify strips accents, punctuation and emoji", () => {
  expect(slugify("Ëlvenhof")).toBe("elvenhof");
  expect(slugify("The Sea-King's Oath")).toBe("the-sea-kings-oath");
  expect(slugify("  Dragon 🐉 Age ")).toBe("dragon-age");
});

test("slugify never returns empty", () => {
  expect(slugify("🐉")).toBe("entry");
  expect(slugify("")).toBe("entry");
});

test("uniqueSlug appends the first free number", () => {
  expect(uniqueSlug("elvenhof", new Set())).toBe("elvenhof");
  expect(uniqueSlug("elvenhof", new Set(["elvenhof"]))).toBe("elvenhof-2");
  expect(uniqueSlug("elvenhof", new Set(["elvenhof", "elvenhof-2"]))).toBe("elvenhof-3");
});
