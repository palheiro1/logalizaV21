import React from "react";
import { AudioSample } from "../domain/audioSamples";

interface AudioSampleRevealProps {
  sample: Pick<
    AudioSample,
    "recordUrl" | "sourceLabel" | "license" | "editingNote" | "recorder"
  >;
  countryName: string;
  won: boolean;
  review?: boolean;
  heading?: React.ReactNode;
  children?: React.ReactNode;
}

export function AudioSampleReveal({
  sample,
  countryName,
  won,
  review = false,
  heading,
  children,
}: AudioSampleRevealProps) {
  return (
    <section className="mt-3 overflow-hidden rounded-xl border-2 border-gray-200 dark:border-gray-700">
      {heading ?? (
        <div
          className={`p-4 text-center text-white ${
            review ? "bg-blue-600" : won ? "bg-green-600" : "bg-red-600"
          }`}
        >
          <p className="text-sm font-bold uppercase tracking-widest">
            {review ? "Amostra de" : won ? "Acertache!" : "A voz era de"}
          </p>
          <h3 className="mt-1 text-2xl font-extrabold uppercase">
            {countryName}
          </h3>
        </div>
      )}

      <div className="space-y-3 bg-white p-4 text-sm dark:bg-slate-800">
        <p>
          Esta é umha amostra da fala de <strong>{countryName}</strong>. Umha
          voz individual nom representa toda a fala da comarca.
        </p>
        {sample.license && (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Licença:{" "}
            <a
              className="underline"
              href={sample.license.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {sample.license.label}
            </a>
            . {sample.editingNote ?? "Excerto da gravaçom original."}
          </p>
        )}
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Fonte: {sample.sourceLabel}.
          {sample.license && sample.recorder && (
            <> Créditos: {sample.recorder}.</>
          )}
        </p>
        {children ?? (
          <a
            className="inline-block font-bold text-red-700 underline dark:text-red-300"
            href={sample.recordUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Ver a ficha e os créditos da fonte ↗
          </a>
        )}
      </div>
    </section>
  );
}
