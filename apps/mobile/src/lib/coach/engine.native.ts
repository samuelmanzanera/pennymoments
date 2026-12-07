// ---------------------------------------------------------------------------
// Native coach enhancement: rewrites the tone of the heuristic suggestions
// with the local LLM already embedded for voice expenses. Runs fully
// on-device; the model must already be downloaded (voice flow) — the coach
// never triggers a model download on its own.
// ---------------------------------------------------------------------------

import type { CoachSuggestion } from "@pennymoments/shared";
import { engine } from "@/lib/voice/engine";
import { DEFAULT_LLM_MODEL_ID } from "@/lib/voice/types";
import { extractJson } from "@/lib/voice/parse";
import { applyCoachResponse, buildCoachPrompt, type CoachEnhanceContext } from "./prompt";

export const coachEngine = {
  isNative: true,
  async enhance(
    suggestions: CoachSuggestion[],
    context: CoachEnhanceContext,
  ): Promise<CoachSuggestion[]> {
    try {
      const downloaded = await engine.isLlmDownloaded(DEFAULT_LLM_MODEL_ID);
      if (!downloaded) return suggestions; // never download just for tone
      const { system, user } = buildCoachPrompt(suggestions, context);
      const answer = await engine.chat(
        [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        512,
      );
      return applyCoachResponse(extractJson(answer), suggestions);
    } catch (error) {
      console.warn("[coach] LLM polish unavailable, using heuristics:", error);
      return suggestions;
    }
  },
};
