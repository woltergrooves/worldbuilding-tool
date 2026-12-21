import { expect, test } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { EntryBody } from "@/components/EntryBody";

const render = (body: string, existing: string[]) =>
  renderToStaticMarkup(
    <EntryBody body={body} worldSlug="aeloria" existingSlugs={new Set(existing)} />,
  );

test("existing links point at the entry", () => {
  const html = render("Ruled by [[Varn|the king]].", ["varn"]);
  expect(html).toContain('<a href="/w/aeloria/e/varn">the king</a>');
});

test("missing links are marked and lead to the new-entry page", () => {
  const html = render("Met [[Nobody]] and [[Sea King's Oath|an oath]].", []);
  expect(html).toContain('class="missing"');
  expect(html).toContain('href="/w/aeloria/new?title=Nobody"');
  expect(html).toContain('href="/w/aeloria/new?title=Sea%20King&#x27;s%20Oath"');
});

test("markdown is rendered and raw html is not", () => {
  const html = render("**bold** <script>alert(1)</script>", []);
  expect(html).toContain("<strong>bold</strong>");
  expect(html).not.toContain("<script>");
});
