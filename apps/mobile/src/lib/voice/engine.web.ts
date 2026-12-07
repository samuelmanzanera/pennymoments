// ---------------------------------------------------------------------------
// Web voice engine: whisper.cpp and llama.cpp native modules are unavailable
// in the browser. The typed-sentence path keeps working via the rules parser,
// so the review flow stays identical to the native one.
// ---------------------------------------------------------------------------

import type { VoiceEngine, VoiceInterpretation } from "./types";
import { parseWithRules } from "./parse";

// Keep the export surface identical to the facade (engine.ts) — Metro resolves
// this file on web, TypeScript resolves the facade.
export * from "./types";

async function unavailable(feature: string): Promise<never> {
  throw new Error(
    `Saisie vocale (${feature}) disponible uniquement dans l'application mobile iOS / Android.`,
  );
}

export const engine: VoiceEngine = {
  isNative: false,
  whisperModels: [],
  llmModels: [],
  isWhisperDownloaded: async () => false,
  isLlmDownloaded: async () => false,
  ensureWhisperModel: async () => unavailable("whisper"),
  ensureLlmModel: async () => unavailable("llm"),
  transcribe: async () => unavailable("transcription"),
  interpret: async (text, categories, todayISO): Promise<VoiceInterpretation> => ({
    draft: parseWithRules(
      text,
      categories.map((c) => c.name),
      todayISO,
    ),
    method: "rules",
    text,
  }),
  chat: async () => unavailable("IA locale (coach)"),
  releaseAll: async () => undefined,
};
