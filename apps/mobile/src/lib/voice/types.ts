// ---------------------------------------------------------------------------
// Voice entry domain types — pure TypeScript, shared by native / web engines.
// ---------------------------------------------------------------------------

/** A structured expense extracted from a voice (or typed) sentence. */
export interface VoiceExpenseDraft {
  /** Amount in euros, or null if it could not be determined. */
  amount: number | null;
  /** Merchant name as spoken, or null. */
  merchant: string | null;
  /** Exact name of one of the existing budget categories, or null. */
  categoryName: string | null;
  /** Proposed brand-new category name (1-3 words), or null. */
  newCategoryName: string | null;
  /** Resolved date as ISO `yyyy-mm-dd`, or null (falls back to today). */
  date: string | null;
  /** True when the sentence implies a recurring / monthly expense. */
  recurring: boolean;
  /** Any remaining useful detail, or null. */
  note: string | null;
}

/** Context for one existing budget category, given to the interpreter. */
export interface CategoryContext {
  name: string;
  /** Recent merchants paid in this category (newest first) — lets the model
   * reuse the user's own categorization habits. */
  recentMerchants?: string[];
}

export interface VoiceInterpretation {
  draft: VoiceExpenseDraft;
  /** Which method produced the draft. */
  method: "llm" | "rules";
  /** Raw transcript (or typed sentence). */
  text: string;
}

export interface DownloadableModelInfo {
  id: string;
  label: string;
  description: string;
  url: string;
  fileName: string;
  /** Approximate size in bytes (shown to the user before download). */
  sizeBytes: number;
}

export type WhisperModelInfo = DownloadableModelInfo;
export type LlmModelInfo = DownloadableModelInfo;

export type ProgressCallback = (percent: number) => void;

export interface VoiceEngine {
  /** False on web: transcription + local LLM are native-only. */
  readonly isNative: boolean;

  readonly whisperModels: WhisperModelInfo[];
  readonly llmModels: LlmModelInfo[];

  isWhisperDownloaded(id: string): Promise<boolean>;
  isLlmDownloaded(id: string): Promise<boolean>;

  /** Downloads the model if needed (no-op when already downloaded). Returns the local path. */
  ensureWhisperModel(id: string, onProgress?: ProgressCallback): Promise<string>;
  ensureLlmModel(id: string, onProgress?: ProgressCallback): Promise<string>;

  /** Transcribes a local WAV file (fr). */
  transcribe(audioUri: string, whisperModelId: string): Promise<string>;
  /** Turns a transcript into a structured draft using the local LLM. */
  interpret(
    text: string,
    categories: CategoryContext[],
    todayISO: string,
    llmModelId: string,
  ): Promise<VoiceInterpretation>;

  /**
   * Generic on-device chat completion with the default local LLM (used by the
   * coach for tone polish). Callers must check `isLlmDownloaded` first — this
   * may download the model otherwise.
   */
  chat(
    messages: { role: "system" | "user" | "assistant"; content: string }[],
    maxTokens?: number,
  ): Promise<string>;

  /** Frees model memory (unloaded contexts). Safe to call repeatedly. */
  releaseAll(): Promise<void>;
}

// ---------------------------------------------------------------------------
// Model catalog — all files verified on Hugging Face (2026-12).
// ---------------------------------------------------------------------------

const WHISPER_BASE_URL = "https://huggingface.co/ggerganov/whisper.cpp/resolve/main";

export const WHISPER_MODELS: WhisperModelInfo[] = [
  {
    id: "whisper-base-q8",
    label: "Base",
    description: "Rapide à télécharger et à exécuter, transcription correcte.",
    url: `${WHISPER_BASE_URL}/ggml-base-q8_0.bin`,
    fileName: "ggml-base-q8_0.bin",
    sizeBytes: 81_768_585,
  },
  {
    id: "whisper-small-q5",
    label: "Small (recommandé)",
    description: "Meilleure qualité en français, reste raisonnable.",
    url: `${WHISPER_BASE_URL}/ggml-small-q5_1.bin`,
    fileName: "ggml-small-q5_1.bin",
    sizeBytes: 190_085_487,
  },
  {
    id: "whisper-large-turbo-q8",
    label: "Large Turbo",
    description: "Meilleure précision, téléchargement et mémoire plus importants.",
    url: `${WHISPER_BASE_URL}/ggml-large-v3-turbo-q8_0.bin`,
    fileName: "ggml-large-v3-turbo-q8_0.bin",
    sizeBytes: 874_188_075,
  },
];

export const LLM_MODELS: LlmModelInfo[] = [
  {
    id: "llm-qwen3-0.6b",
    label: "Qwen3 0.6B",
    description: "Très léger (~0,4 Go), rapide à télécharger, idéal pour extraire les champs.",
    url: "https://huggingface.co/unsloth/Qwen3-0.6B-GGUF/resolve/main/Qwen3-0.6B-Q4_K_M.gguf",
    fileName: "Qwen3-0.6B-Q4_K_M.gguf",
    sizeBytes: 396_705_472,
  },
  {
    id: "llm-qwen3-1.7b",
    label: "Qwen3 1.7B",
    description: "Léger et rapide, idéal pour des phrases simples.",
    url: "https://huggingface.co/unsloth/Qwen3-1.7B-GGUF/resolve/main/Qwen3-1.7B-Q4_K_M.gguf",
    fileName: "Qwen3-1.7B-Q4_K_M.gguf",
    sizeBytes: 1_107_409_472,
  },
  {
    id: "llm-qwen3.5-2b",
    label: "Qwen3.5 2B (recommandé)",
    description: "Meilleure compréhension du français, ~1,4 Go.",
    url: "https://huggingface.co/bartowski/Qwen_Qwen3.5-2B-GGUF/resolve/main/Qwen_Qwen3.5-2B-Q4_K_M.gguf",
    fileName: "Qwen_Qwen3.5-2B-Q4_K_M.gguf",
    sizeBytes: 1_396_198_496,
  },
  {
    id: "llm-mistral-7b",
    label: "Mistral 7B Instruct",
    description: "Le plus capable, mais ~4,4 Go : pour téléphones récents.",
    url: "https://huggingface.co/bartowski/Mistral-7B-Instruct-v0.3-GGUF/resolve/main/Mistral-7B-Instruct-v0.3-Q4_K_M.gguf",
    fileName: "Mistral-7B-Instruct-v0.3-Q4_K_M.gguf",
    sizeBytes: 4_372_812_000,
  },
];

export const DEFAULT_WHISPER_MODEL_ID = "whisper-large-turbo-q8";
export const DEFAULT_LLM_MODEL_ID = "llm-qwen3-0.6b";

/**
 * Reference expense taxonomy given to the interpreter as "trained" context:
 * a generic catalog with example purchases. The model uses it to understand
 * an expense and map it to the user's existing category, or to propose a
 * consistent new one.
 */
export interface CategoryReference {
  name: string;
  examples: string;
}

export const CATEGORY_CATALOG: CategoryReference[] = [
  { name: "Logement", examples: "loyer, credit immobilier, electricite, eau" },
  { name: "Courses", examples: "supermarche, alimentation, epicerie" },
  { name: "Restaurants", examples: "restaurant, fast-food, livraison, cafe" },
  { name: "Transport", examples: "essence, parking, peage, bus, train, garage, mecanicien" },
  { name: "Shopping", examples: "vetements, electronique, amazon, meubles" },
  { name: "Famille", examples: "ecole, creche, activites enfants, jouets" },
  { name: "Sante", examples: "medecin, pharmacie, mutuelle, opticien" },
  { name: "Abonnements", examples: "netflix, mobile, internet, logiciels" },
  { name: "Professionnel", examples: "frais pro, saas, materiel, client" },
  { name: "Loisirs", examples: "jeux, cinema, sport, hobbies" },
  { name: "Voyage", examples: "hotel, vol, vacances, airbnb" },
  { name: "Finances", examples: "frais bancaires, impots, investissement" },
  { name: "Cadeaux", examples: "cadeaux, dons, association" },
  { name: "Autre", examples: "depenses non classees" },
];

/** Formats a byte size as a human string ("82 Mo", "1,4 Go"). */
export function formatBytes(bytes: number): string {
  if (bytes >= 1_000_000_000) {
    return `${(bytes / 1_000_000_000).toFixed(1).replace(".", ",")} Go`;
  }
  return `${Math.round(bytes / 1_000_000)} Mo`;
}

/**
 * Normalizes any thrown value into a readable string. Native bridges and GGUF
 * tooling often throw plain objects (not `Error`), which would otherwise render
 * as "[object Object]" in the UI.
 */
export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (error && typeof error === "object") {
    const e = error as { message?: unknown; error?: unknown };
    if (typeof e.message === "string") return e.message;
    if (typeof e.error === "string") return e.error;
  }
  try {
    return JSON.stringify(error) ?? String(error);
  } catch {
    return String(error);
  }
}
