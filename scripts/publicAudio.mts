import ts from "typescript";

// Keep the full research catalogue out of client code, including source maps.
// Both complete samples and agoSample() metadata contain a comarcaCode.
const playback = new Set([
  "id",
  "comarcaCode",
  "audioUrl",
  "recordUrl",
  "source",
  "sourceLabel",
  "clipStart",
  "clipEnd",
  "license",
  "editingNote",
]);

export function publicAudio(code: string, id: string) {
  const file = ts.createSourceFile(id, code, ts.ScriptTarget.Latest, true);
  const result = ts.transform(file, [
    (context) => {
      const visit: ts.Visitor = (node) => {
        if (ts.isObjectLiteralExpression(node)) {
          const names = new Set(
            node.properties.map((p) => p.name?.getText(file))
          );
          if (names.has("comarcaCode") || names.has("audioUrl")) {
            const fields = node.properties.filter((p) => {
              // The helper spreads the already filtered agoSample() metadata.
              if (ts.isSpreadAssignment(p)) {
                if (p.expression.getText(file) === "metadata") return true;
                throw new Error("Unreviewed audio catalogue spread");
              }
              const key = p.name?.getText(file);
              return (
                key &&
                (playback.has(key) ||
                  (key === "recorder" && names.has("license")))
              );
            });
            return ts.factory.updateObjectLiteralExpression(node, fields);
          }
        }
        return ts.visitEachChild(node, visit, context);
      };
      return (source) => ts.visitEachChild(source, visit, context);
    },
  ]);
  try {
    return ts
      .createPrinter({ removeComments: true })
      .printFile(result.transformed[0]);
  } finally {
    result.dispose();
  }
}
