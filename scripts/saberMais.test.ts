// @vitest-environment node
import { existsSync, readdirSync } from "node:fs";
import { expect, test } from "vitest";
import { comarcasWithImage } from "../src/environment";
import { dailyImagePath, getCountryName } from "../src/domain/countries";
import { articlesFor } from "./saberMais.mts";

test("each playable photograph opens a complete page with the same image and map", () => {
  const sources = readdirSync("saber-mais/fichas").sort();
  const expectedCodes = comarcasWithImage
    .map((c) => c.code.toLowerCase())
    .sort();
  expect(expectedCodes).toHaveLength(51);
  expect(sources).toEqual(expectedCodes.map((c) => c + ".json"));
  const paths = new Set<string>();
  const titles = new Set<string>();
  for (const country of comarcasWithImage) {
    const pages = articlesFor(country.code);
    const region = getCountryName("pt", country);
    expect(pages).toHaveLength(5);
    for (const [index, { html, path, article, image }] of pages.entries()) {
      const number = index + 2;
      expect(path).toBe(
        `/saber-mais/${country.code.toLowerCase()}${number}.html`
      );
      expect(image).toBe(dailyImagePath(country, number));
      expect(html).toContain(`id="photograph" src="..${image}"`);
      expect(html).toContain(`<strong>${region}</strong>`);
      expect(html.match(/class="current"/g)).toHaveLength(1);
      expect(
        html.match(/class="current"[^>]*><title>([^<]+)<\/title>/)?.[1]
      ).toBe(region);
      for (const copy of [
        article.title,
        article.alt,
        article.heading,
        article.category,
        article.place,
        article.text,
        article.detail,
      ])
        expect(copy.trim()).not.toBe("");
      expect(article.reading?.publisher).toBeTruthy();
      expect(article.reading?.title).toBeTruthy();
      expect(article.reading?.url).toMatch(/^https:\/\//);
      expect(html).not.toContain("undefined");
      const original = dailyImagePath(country, number, "archive");
      expect(existsSync("public" + original)).toBe(true);
      expect(dailyImagePath(country, number, "audio")).toBe(original);
      if (original !== image) {
        expect(article.credit?.page).toMatch(
          /^https:\/\/commons\.wikimedia\.org\//
        );
        expect(article.credit?.author).toBeTruthy();
        if (article.credit?.license !== "Domínio público")
          expect(article.credit?.licenseUrl).toMatch(
            /^https:\/\/creativecommons\.org\//
          );
      }
      paths.add(path);
      titles.add(article.title);
    }
  }
  expect(paths.size).toBe(255);
  expect(titles.size).toBe(255);
});

test.each([
  ["LUG", 2, "A muralha romana de Lugo", "lugo2.jpg"],
  ["TCH", 6, "O Castro de Viladonga", "terracha6.jpg"],
  ["CHA", 4, "Sam Salvador de Asma", "chantada4b.jpg"],
  ["COU", 6, "Uxío Novoneyra", "courel6b.jpg"],
  ["ARC", 3, "A feira do queijo de Arçua", "arcua3b.jpg"],
])("keeps %s%s paired with its subject", (code, number, title, filename) => {
  const page = articlesFor(code)[number - 2];
  expect(page.article.title).toBe(title);
  expect(page.image).toBe(`/images/comarcas/${code.toLowerCase()}/${filename}`);
});
