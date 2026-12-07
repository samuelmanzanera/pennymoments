// ---------------------------------------------------------------------------
// Engine facade.
//
// Metro resolves `./engine` to `engine.native.ts` on iOS/Android and to
// `engine.web.ts` on web. This default file is only visible to TypeScript
// (and any non-mobile bundle): it exposes the same surface as a stub that
// fails loudly if ever executed, so callers keep a single import.
// ---------------------------------------------------------------------------

import type { VoiceEngine } from "./types";

export * from "./types";

function unsupported(method: string): never {
  throw new Error(`Voice entry: "${method}" is not available on this platform.`);
}

export const engine: VoiceEngine = {
  isNative: false,
  whisperModels: [],
  llmModels: [],
  isWhisperDownloaded: async () => false,
  isLlmDownloaded: async () => false,
  ensureWhisperModel: async () => unsupported("ensureWhisperModel"),
  ensureLlmModel: async () => unsupported("ensureLlmModel"),
  transcribe: async () => unsupported("transcribe"),
  interpret: async () => unsupported("interpret"),
  chat: async () => unsupported("chat"),
  releaseAll: async () => undefined,
};
