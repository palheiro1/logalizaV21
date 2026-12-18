// Gera a mesma partida num único HTML para abrir sem servidor ou publicar.
// Executar com Node 24 a partir do repositório, sem tocar no dist da Logaliza.
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { recordings } from "../por-onde-imos/falas.mjs";

const src = new URL("../por-onde-imos/", import.meta.url);
const out = new URL("../output/", import.meta.url);
const html = await readFile(new URL("../desafio/index.html", import.meta.url), "utf8");
const bundle = await build({
  configFile: false,
  root: fileURLToPath(src),
  publicDir: false,
  build: {
    lib: { entry: fileURLToPath(new URL("jogo.mjs", src)), name: "Rotas", formats: ["iife"] },
    target: "es2020",
    write: false,
  },
});
// O Vite incorpora também os estilos partilhados e as suas imagens.
const script = bundle[0].output.find(asset => asset.type === "chunk").code;
const css = bundle[0].output.find(asset => asset.fileName.endsWith(".css")).source;
let standalone = html
  .replace('href="/" aria-label="Logaliza"','href="https://logaliza.vercel.app/" aria-label="Logaliza"')
  .replace('<!-- offline-css -->', () => '<style>\n'+css+'</style>')
  .replace('<script type="module" src="/src/por-onde-imos/main.tsx"></script>', () => '<script>\n'+script.replace(/<\/script/gi,'<\\/script')+'\nRotas.start();</script>');
for (const [file, type] of [
  ["desafio.svg", "image/svg+xml"],
  ["desafio-180.png", "image/png"],
  ["desafio.webp", "image/webp"],
]) {
  const path = "/jogos/" + file;
  const data = await readFile(new URL("../public" + path, src), "base64");
  const reference = standalone.match(new RegExp(path.replace(".", "\\.") + "(?:\\?v=\\d+)?"))?.[0];
  if (!reference) throw new Error("Falta a imagem " + file);
  standalone = standalone.replace(reference, "data:" + type + ";base64," + data);
}
// No servidor os áudios só se pedem ao escuitá-los. A cópia para abrir
// localmente inclui os dous excertos, sem modificar os MP3 creditados.
const webDirectory = process.argv[2];
if (webDirectory) {
  await mkdir(join(webDirectory,"audio/"), { recursive: true });
  await writeFile(join(webDirectory,"index.html"), standalone.replaceAll("../audio/","./audio/"));
  await writeFile(join(webDirectory,"capa.jpg"), await readFile(new URL("../public/por-onde-imos-capa.jpg",src)));
}
for (const {file} of Object.values(recordings)) {
  if (!standalone.includes(file)) throw new Error("Falta a gravaçom " + file);
  const audio = await readFile(new URL("../public/"+file.slice(3),import.meta.url));
  if (webDirectory) await writeFile(join(webDirectory,file.slice(3)),audio);
  standalone = standalone.replaceAll(file,"data:audio/mpeg;base64,"+audio.toString("base64"));
}
await mkdir(out, { recursive: true });
await writeFile(new URL("por-onde-imos.html", out), standalone);
