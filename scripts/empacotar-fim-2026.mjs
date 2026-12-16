// node scripts/empacotar-fim-2026.mjs [destino.html]
// O HTML de prova leva as imagens, os estilos e o jogo, sem sessom nem servidor.
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import react from "@vitejs/plugin-react";

const root = fileURLToPath(new URL("../", import.meta.url));
const destination = resolve(process.argv[2] || "output/Logaliza-2026.html");
const [bundle] = await build({
  configFile: false,
  root,
  plugins: [react()],
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    lib: {
      entry: resolve(root, "scripts/fim-2026-prova.tsx"),
      formats: ["iife"],
      name: "Logaliza",
    },
    write: false,
    target: "es2020",
  },
});
let script = bundle.output.find((asset) => asset.type === "chunk").code;
const css = bundle.output.find((asset) =>
  asset.fileName.endsWith(".css")
).source;
const photos = new Set(
  script.match(
    /\/(?:images\/comarcas|maps|fim-2026)\/[\w./-]+\.(?:png|jpg|webp)/g
  )
);
for (const src of photos) {
  const file = resolve(root, "public" + src);
  let data = await readFile(file);
  // Opcional. Se ImageMagick nom estiver instalado, conserva os originais.
  try {
    const { stdout: small } = await promisify(execFile)(
      "convert",
      [
        file,
        "-auto-orient",
        "-resize",
        src.includes("carta-1845") ? "1500x1500>" : "1000x1000>",
        "-strip",
        "-quality",
        "82",
        "webp:-",
      ],
      { encoding: "buffer" }
    );
    if (small.length < data.length) data = small;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const type = data[0] === 255 ? "jpeg" : data[0] === 137 ? "png" : "webp";
  script = script.replaceAll(
    src,
    "data:image/" + type + ";base64," + data.toString("base64")
  );
}
const art = await readFile(resolve(root, "public/fim-2026-mapa.jpg"), "base64");
let html = await readFile(resolve(root, "fim-2026/index.html"), "utf8");
html = html
  .replace(/<meta\s+property="og:[^>]*>/g, "")
  .replace(/<link\s+rel="icon"[^>]*>/, "")
  .replace(/<link\s+rel="manifest"[^>]*>/, "")
  .replace(
    "</head>",
    () => `<style>${css}
    .prova{padding:8px;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:4px 12px;color:#fffcf4;background:#122f49;font-size:14px}
    .prova button,.prova summary{padding:7px 3px;text-decoration:underline;cursor:pointer}
    .prova input{padding:8px;max-width:60vw;color:#122f49;border-radius:6px}
    .prova form{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
    </style></head>`
  )
  .replace(
    /<script type="module".*<\/script>/,
    () => "<script>" + script.replace(/<\/script/gi, "<\\/script") + "</script>"
  )
  .replaceAll("/fim-2026-mapa.jpg", "data:image/jpeg;base64," + art);
if (photos.size !== 39) throw Error("Faltam imagens na cópia de prova");
await mkdir(dirname(destination), { recursive: true });
await writeFile(destination, html);
console.log(destination);
