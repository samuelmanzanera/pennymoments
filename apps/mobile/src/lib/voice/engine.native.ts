// ---------------------------------------------------------------------------
// Native voice engine: whisper.cpp (whisper.rn) + local GGUF LLM (llama.rn).
// Fully on-device — no network is used at inference time.
// ---------------------------------------------------------------------------

import { Directory, File, Paths } from "expo-file-system";
import { initLlama } from "llama.rn";
import type { LlamaContext } from "llama.rn";
import { requireWhisper } from "./whisperApi";
import type { WhisperContext } from "./whisperApi";
import type {
  CategoryContext,
  LlmModelInfo,
  ProgressCallback,
  VoiceEngine,
  VoiceInterpretation,
  WhisperModelInfo,
} from "./types";
import {
  DEFAULT_WHISPER_MODEL_ID,
  DEFAULT_LLM_MODEL_ID,
  LLM_MODELS,
  WHISPER_MODELS,
  errorMessage,
} from "./types";
import { buildInterpretPrompt, draftFromJson, extractJson, parseWithRules } from "./parse";

// Metro resolves `@/lib/voice/engine` to THIS file on iOS/Android, while
// TypeScript resolves it to the facade (engine.ts). Re-export the shared
// surface so the runtime bundle exposes the same exports as the facade —
// otherwise constants like `formatBytes` are `undefined` at runtime.
export * from "./types";

// --- Model files ------------------------------------------------------------

function modelsDir(): Directory {
  const dir = new Directory(Paths.document, "voice-models");
  if (!dir.exists) dir.create();
  return dir;
}

function modelFile(info: { fileName: string }): File {
  return new File(modelsDir(), info.fileName);
}

/** A tiny partial download must not be mistaken for a complete model. */
function looksComplete(file: File, expectedBytes: number): boolean {
  try {
    return file.exists && file.size > Math.max(expectedBytes * 0.9, 1_000_000);
  } catch {
    return false;
  }
}

async function ensureModel(
  info: LlmModelInfo | WhisperModelInfo,
  onProgress?: ProgressCallback,
): Promise<string> {
  const dest = modelFile(info);
  if (looksComplete(dest, info.sizeBytes)) return dest.uri;
  if (dest.exists) dest.delete(); // clean partial download

  onProgress?.(0);
  const task = File.createDownloadTask(info.url, dest, {
    onProgress: ({ bytesWritten, totalBytes }) => {
      // SDK 58 delivers these counters as BigInt at runtime (despite the
      // `number` types) — coerce explicitly, otherwise the arithmetic throws
      // "Cannot convert 100 to BigInt".
      const written = Number(bytesWritten);
      const total = Number(totalBytes);
      // -1 when the server sends no Content-Length header.
      if (total > 0) onProgress?.(Math.min(100, (written / total) * 100));
    },
  });
  try {
    const file = await task.downloadAsync();
    if (!file) throw new Error("Téléchargement interrompu");
  } catch (error) {
    throw new Error(
      `Téléchargement impossible. Vérifiez votre connexion. (${errorMessage(error)})`,
    );
  }
  onProgress?.(100);
  return dest.uri;
}

// --- whisper.cpp ------------------------------------------------------------

const whisperContexts = new Map<string, WhisperContext>();

async function getWhisperContext(modelId: string): Promise<WhisperContext> {
  const info = WHISPER_MODELS.find((m) => m.id === modelId) ?? WHISPER_MODELS[0];
  const existing = whisperContexts.get(info.id);
  if (existing) return existing;
  const path = await ensureModel(info);
  const { initWhisper } = requireWhisper();
  const context = await initWhisper({ filePath: path });
  whisperContexts.set(info.id, context);
  return context;
}

async function transcribeWithWhisper(audioUri: string, modelId: string): Promise<string> {
  try {
    const context = await getWhisperContext(modelId || DEFAULT_WHISPER_MODEL_ID);
    const { promise } = context.transcribe(audioUri.replace("file://", ""), { language: "fr" });
    const { result } = await promise;
    return result.trim();
  } catch (error) {
    throw new Error(`Transcription impossible : ${errorMessage(error)}`);
  }
}

// --- llama.rn ---------------------------------------------------------------

let llamaContext: LlamaContext | null = null;
let llamaModelId: string | null = null;

async function getLlamaContext(modelId: string): Promise<LlamaContext> {
  if (llamaContext && llamaModelId === modelId) return llamaContext;
  if (llamaContext) {
    await llamaContext.stopCompletion().catch(() => undefined);
    llamaContext = null;
  }
  const info = LLM_MODELS.find((m) => m.id === modelId) ?? LLM_MODELS[0];
  const path = await ensureModel(info);
  llamaContext = await initLlama({
    model: path,
    use_mlock: true,
    n_ctx: 2048,
    n_gpu_layers: 99,
  });
  llamaModelId = info.id;
  return llamaContext;
}

async function interpretWithLlm(
  text: string,
  categories: CategoryContext[],
  todayISO: string,
  modelId: string,
): Promise<VoiceInterpretation> {
  const categoryNames = categories.map((c) => c.name);
  const { system, user } = buildInterpretPrompt(text, categories, todayISO);
  try {
    const context = await getLlamaContext(modelId);
    let answer = "";
    const result = await context.completion(
      {
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        n_predict: 256,
        temperature: 0.1,
        top_k: 20,
        stop: ["</s>", "user", "User:", "\n\n"],
        chat_template_kwargs: { enable_thinking: false },
      },
      (data) => {
        if (typeof data?.token === "string") answer += data.token;
      },
    );
    answer = result.text || answer;
    const json = extractJson(answer);
    if (json && (json.amount != null || json.category != null || json.new_category != null)) {
      return { draft: draftFromJson(json, categoryNames, text, todayISO), method: "llm", text };
    }
  } catch (error) {
    // Any LLM failure (native module, model load, completion — native bridges
    // often throw plain objects) falls back to the rules parser so the user
    // always gets a usable draft instead of an error screen.
    console.warn("[voice] LLM unavailable, using rules parser:", errorMessage(error));
  }
  return { draft: parseWithRules(text, categoryNames, todayISO), method: "rules", text };
}

async function chatWithLlm(
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  maxTokens = 256,
): Promise<string> {
  try {
    const context = await getLlamaContext(DEFAULT_LLM_MODEL_ID);
    let answer = "";
    const result = await context.completion(
      {
        messages,
        n_predict: maxTokens,
        temperature: 0.4,
        top_k: 20,
        stop: ["</s>", "user", "User:", "\n\n\n"],
        chat_template_kwargs: { enable_thinking: false },
      },
      (data) => {
        if (typeof data?.token === "string") answer += data.token;
      },
    );
    return (result.text || answer).trim();
  } catch (error) {
    throw new Error(`Génération locale impossible : ${errorMessage(error)}`);
  }
}

// --- Engine -----------------------------------------------------------------

export const engine: VoiceEngine = {
  isNative: true,
  whisperModels: WHISPER_MODELS,
  llmModels: LLM_MODELS,

  isWhisperDownloaded: async (id) => {
    const info = WHISPER_MODELS.find((m) => m.id === id);
    return info ? looksComplete(modelFile(info), info.sizeBytes) : false;
  },

  isLlmDownloaded: async (id) => {
    const info = LLM_MODELS.find((m) => m.id === id);
    return info ? looksComplete(modelFile(info), info.sizeBytes) : false;
  },

  ensureWhisperModel: async (id, onProgress) => {
    const info = WHISPER_MODELS.find((m) => m.id === id) ?? WHISPER_MODELS[0];
    return ensureModel(info, onProgress);
  },

  ensureLlmModel: async (id, onProgress) => {
    const info = LLM_MODELS.find((m) => m.id === id) ?? LLM_MODELS[0];
    return ensureModel(info, onProgress);
  },

  transcribe: transcribeWithWhisper,

  interpret: interpretWithLlm,

  chat: chatWithLlm,

  releaseAll: async () => {
    for (const [id, context] of whisperContexts) {
      whisperContexts.delete(id);
      await context.release?.().catch(() => undefined);
    }
    if (llamaContext) {
      await llamaContext.stopCompletion().catch(() => undefined);
      await llamaContext.release().catch(() => undefined);
      llamaContext = null;
      llamaModelId = null;
    }
  },
};
