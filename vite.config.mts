import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { cpSync } from "node:fs";
import { relative, resolve } from "node:path";
import { publicAudio } from "./scripts/publicAudio.mts";

const review = process.env.VITE_FIM_2026_REVIEW === "1";
const staging = process.env.VITE_FIM_2026_STAGING === "1";
const includeAnnual =
  review ||
  staging ||
  process.env.VITE_FIM_2026_INVITE === "1" ||
  process.env.VITE_FIM_2026_RELEASE === "1";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "public-audio-catalogue",
      enforce: "pre",
      apply: "build",
      transform(code, id) {
        if (!/\/src\/domain\/audio(?:Samples|Replacements)\.ts$/.test(id))
          return;
        return { code: publicAudio(code, id), map: null };
      },
    },
    !includeAnnual && {
      name: "omit-unreleased-special",
      apply: "build",
      writeBundle({ dir }) {
        if (!dir) return;
        const root = resolve("public");
        cpSync(root, dir, {
          recursive: true,
          filter: (file) =>
            !/^fim-2026(?:$|-mapa\.jpg$)/.test(relative(root, file)),
        });
      },
    },
    review && {
      name: "fim-2026-review",
      apply: "build",
      transformIndexHtml: {
        order: "pre",
        handler: (html) =>
          html.replace(
            /\/src\/(?:index|fim-2026\/main)\.tsx/,
            "/src/fim-2026/review.tsx"
          ),
      },
      generateBundle(_, bundle) {
        for (const asset of Object.values(bundle)) {
          if (asset.type !== "chunk") continue;
          const blocked = Object.keys(asset.modules).find((file) =>
            /\/(?:audioSamples|AudioPilotPlayer|AuthContext|statsService|useTodays|supabase|i18n)\.tsx?$/.test(
              file
            )
          );
          if (blocked)
            this.error(`Unexpected module in guest review: ${blocked}`);
        }
      },
      writeBundle({ dir }) {
        if (!dir) return;
        const root = resolve("public");
        cpSync(root, dir, {
          recursive: true,
          filter(file) {
            const name = relative(root, file).replaceAll("\\", "/");
            return (
              !name ||
              /^(?:fim-2026-mapa\.jpg|favicon\.ico|manifest\.json|robots\.txt|images)$/.test(
                name
              ) ||
              /^(?:fim-2026|icons)(?:\/|$)/.test(name) ||
              /^images\/comarcas(?:\/[a-z]+(?:\/(?:[^/]+\.jpg|mapa(?:_seabra)?\.png))?)?$/.test(
                name
              )
            );
          },
        });
      },
    },
  ],
  build: {
    copyPublicDir: includeAnnual && !review,
    rollupOptions: {
      input: {
        main: "index.html",
        ...(!review && !staging
          ? {
              routes: "como-chegar/index.html",
              journeys: "por-onde-imos/index.html",
            }
          : {}),
        ...(includeAnnual ? { yearEnd: "fim-2026/index.html" } : {}),
      },
    },
  },
  envPrefix: ["VITE_", "REACT_APP_"],
  server: {
    port: 3000,
  },
  preview: {
    port: 3000,
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/setupTests.ts",
  },
});
