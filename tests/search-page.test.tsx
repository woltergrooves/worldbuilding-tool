import { expect, test } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { SearchResults } from "@/components/SearchResults";

test("no results says so, with the query", () => {
  const html = renderToStaticMarkup(<SearchResults worldSlug="aeloria" q="dragon" results={[]} />);
  expect(html).toContain("No entries match “dragon”");
});

test("results show title, kind, status and a snippet", () => {
  const html = renderToStaticMarkup(
    <SearchResults
      worldSlug="aeloria"
      q="dragon"
      results={[
        { id: "1", slug: "aaa", title: "Aaa", kind: "place", status: "canon", body: "a dragon lives here" },
      ]}
    />,
  );
  expect(html).toContain('href="/w/aeloria/e/aaa"');
  expect(html).toContain("Place");
  expect(html).toContain("Canon");
  expect(html).toContain("a dragon lives here");
});
