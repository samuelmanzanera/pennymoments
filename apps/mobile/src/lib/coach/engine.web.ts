// ---------------------------------------------------------------------------
// Web coach engine: the local LLM is native-only; the deterministic heuristic
// suggestions are used as-is.
// ---------------------------------------------------------------------------

import type { CoachSuggestion } from "@pennymoments/shared";
import type { CoachEnhanceContext } from "./prompt";

export const coachEngine = {
  isNative: false,
  async enhance(
    suggestions: CoachSuggestion[],
    _context: CoachEnhanceContext,
  ): Promise<CoachSuggestion[]> {
    return suggestions;
  },
};
