// @vitest-environment node
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { expect, test } from "vitest";
import * as original from "../src/domain/audioSamples";
import { publicAudio } from "./publicAudio.mts";

// Evaluate the two real modules after the same filter as the production build.
function loadCatalogueModule(name: "audioSamples" | "audioReplacements") {
  const file = `src/domain/${name}.ts`;
  const filtered = publicAudio(readFileSync(file, "utf8"), file);
  const { outputText } = ts.transpileModule(filtered, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ESNext,
    },
  });
  const exports = {};
  runInNewContext(outputText, {
    exports,
    require(id: string) {
      if (id !== "./audioReplacements") throw new Error(id);
      return loadCatalogueModule("audioReplacements");
    },
  });
  return exports;
}

test("the public catalogue preserves playback, historical links and licensed credits only", () => {
  const client = loadCatalogueModule("audioSamples") as typeof original;
  const entries = (catalogue: typeof original) => [
    ...catalogue.audioSamples,
    ...catalogue.publishedAudioSamples,
    catalogue.getAudioSampleById("ago-149")!,
  ];
  expect(entries(client)).toEqual(
    entries(original).map((sample) => ({
      id: sample.id,
      comarcaCode: sample.comarcaCode,
      audioUrl: sample.audioUrl,
      recordUrl: sample.recordUrl,
      source: sample.source,
      sourceLabel: sample.sourceLabel,
      clipStart: sample.clipStart,
      clipEnd: sample.clipEnd,
      ...(sample.license && {
        license: sample.license,
        recorder: sample.recorder,
      }),
      ...(sample.editingNote && { editingNote: sample.editingNote }),
    }))
  );
});
