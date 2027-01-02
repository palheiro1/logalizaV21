import { existsSync, readFileSync } from "node:fs";
import type { Plugin } from "vite";
import { atlas } from "../por-onde-imos/atlas.mjs";
import { galicianCountryNamesChanga } from "../src/domain/comarcas.name.co.ts";
import { comarcasCodesWithImage } from "../src/domain/comarcas.image.ts.ts";
import {
  articlePath,
  AVAILABLE_IMAGE_NUMBERS,
  photoPath,
} from "../src/domain/photoClues.ts";

interface Article {
  title: string;
  category: string;
  place: string;
  alt: string;
  heading: string;
  text: string;
  detail: string;
  caption?: string;
  credit?: {
    author: string;
    page?: string;
    license?: string;
    licenseUrl?: string;
  };
  reading?: { title: string; publisher: string; url: string };
}

function escape(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function paragraph(text: string) {
  // Allow emphasis without interpreting arbitrary HTML from editorial files.
  return escape(text).replace(/&lt;em&gt;(.+?)&lt;\/em&gt;/g, "<em>$1</em>");
}

function external(url: string) {
  if (new URL(url).protocol !== "https:")
    throw new Error(`Invalid article link ${url}`);
  return `href="${escape(url)}" target="_blank" rel="noopener noreferrer"`;
}

function creditLine({ caption, credit }: Article) {
  const parts: string[] = [];
  if (caption) parts.push(escape(caption));
  if (credit) {
    const { author, page, license, licenseUrl } = credit;
    parts.push(
      page ? `<a ${external(page)}>${escape(author)}</a>` : escape(author)
    );
    if (license)
      parts.push(
        licenseUrl
          ? `<a ${external(licenseUrl)}>${escape(license)}</a>`
          : escape(license)
      );
  }
  return parts.length ? `<figcaption>${parts.join(" · ")}</figcaption>` : "";
}

function map(code: string, region: string) {
  const paths = Object.entries(atlas).map(
    ([id, area]) =>
      `<path${id === code ? ' class="current"' : ""} d="${
        area.d
      }"><title>${escape(area.name)}</title></path>`
  );
  return `<svg id="geo" viewBox="0 0 1300 1100" role="img" aria-label="${escape(
    region
  )} no mapa do Logaliza">${paths.join("")}</svg>`;
}

function render(article: Article, region: string, photo: string, svg: string) {
  const { title, category, place, alt, heading, text, detail, reading } =
    article;
  return `<!doctype html>
<html lang="gl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <meta name="referrer" content="no-referrer">
  <title>${escape(title)} · ${escape(region)} · Logaliza</title>
  <link rel="stylesheet" href="ficha.css">
  <script defer src="ficha.js"></script>
</head>
<body>
  <header>
    <div><span class="logo">LO<b>G</b>ALI<b>Z</b>A</span><span class="section">Saber mais</span></div>
    <a class="light" href="../">Voltar ao jogo</a>
  </header>
  <main>
    <article aria-labelledby="title">
      <div class="loc">
        <div>
          <div id="cat">${escape(category)}</div>
          <h1 id="title">${escape(title)}</h1>
          <div class="place">
            ${
              place !== region
                ? `<span>${escape(
                    place
                  )}</span><span id="point" aria-hidden="true">·</span>`
                : ""
            }
            <strong>${escape(region)}</strong>
          </div>
        </div>
        ${svg}
      </div>
      <figure>
        <a class="zoom" href="${photo}" aria-label="Ampliar a imagem">
          <img id="photograph" src="${photo}" alt="${escape(alt)}">
          <span><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6M10 7v6"/></svg></span>
        </a>
        ${creditLine(article)}
      </figure>
      <div class="copy">
        <h2>${escape(heading)}</h2>
        <p>${paragraph(text)}</p>
        <p>${paragraph(detail)}</p>
        ${
          reading
            ? `<a class="source" ${external(reading.url)}>
          <div><b>${escape(reading.title)}</b><small>${escape(
                reading.publisher
              )}</small></div>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M7 17 18 6M7 6h11v11"/></svg>
        </a>`
            : ""
        }
      </div>
    </article>
  </main>
  <dialog aria-label="Imagem ampliada">
    <img alt="">
    <button class="close" type="button" aria-label="Fechar" autofocus>×</button>
  </dialog>
</body>
</html>`;
}

export function articlesFor(code: string) {
  const { nomeI18n, nomeArquivo } = galicianCountryNamesChanga[code];
  const file = `saber-mais/fichas/${code.toLowerCase()}.json`;
  const entries: Record<string, Article> = JSON.parse(
    readFileSync(file, "utf8")
  );
  const svg = map(code, nomeI18n);
  return AVAILABLE_IMAGE_NUMBERS.map((number) => {
    const article = entries[number];
    const image = `/images/comarcas/${photoPath(code, nomeArquivo, number)}`;
    if (!article || !existsSync("public" + image) || !(code in atlas))
      throw new Error(`Missing article, image or map for ${code}${number}`);
    return {
      path: articlePath(code, number),
      image,
      article,
      html: render(article, nomeI18n, ".." + image, svg),
    };
  });
}

// Render outside React. The daily page never needs to fetch the catalogue.
export function saberMais(): Plugin {
  return {
    name: "saber-mais",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = request.url?.split("?")[0];
        const code = path?.match(/^\/saber-mais\/([a-z]{3})\d\.html$/)?.[1];
        if (!code || !comarcasCodesWithImage.includes(code)) return next();
        const page = articlesFor(code.toUpperCase()).find(
          (entry) => entry.path === path
        );
        if (!page) return next();
        response.setHeader("Content-Type", "text/html; charset=utf-8");
        response.end(page.html);
      });
    },
    generateBundle() {
      for (const code of comarcasCodesWithImage) {
        for (const page of articlesFor(code.toUpperCase())) {
          this.emitFile({
            type: "asset",
            fileName: page.path.slice(1),
            source: page.html,
          });
        }
      }
    },
  };
}
