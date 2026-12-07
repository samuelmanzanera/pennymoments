// ---------------------------------------------------------------------------
// Coach prompt + strict response validation — pure TypeScript.
//
// Hard rule: the local LLM may rewrite TONE and reorder candidates, but it
// must never change, add or drop an amount. Everything it produces is checked
// against the heuristic original; any drift falls back to the original text.
// ---------------------------------------------------------------------------

import type { CoachSuggestion } from "@pennymoments/shared";
import { eur } from "@pennymoments/shared";

/** Compact, non-sensitive facts about the family's month, for tone context. */
export interface CoachEnhanceContext {
  profileName: string;
  monthIncome: number;
  monthSpent: number;
  /** Number of expenses logged in the current month. */
  monthExpenseCount: number;
  /** Completed lesson count (education progress). */
  completedLessons: number;
}

export interface CoachPrompt {
  system: string;
  user: string;
}

const SYSTEM = [
  "Tu es PennyMoments, une compagne budgétaire bienveillante pour des familles françaises.",
  "Tu reformules des suggestions déjà calculées pour les rendre plus chaleureuses et plus courtes.",
  "Règles absolues :",
  "1. Tu n'inventes, ne modifies, n'ajoutes ni ne supprimes AUCUN montant. Chaque montant en euros des suggestions d'origine doit rester strictement identique dans ta version.",
  "2. Tu ne donnes aucun conseil financier (investissement, placement, crédit). Tu parles budget et habitudes uniquement.",
  "3. Ton chaleureux, dédramatisant, tutoiement, français simple, jamais culpabilisant, jamais de tableau d'honneur.",
  "4. Titre : 60 caractères max. Corps : 180 caractères max.",
  "5. Tu réponds UNIQUEMENT avec un objet JSON, sans texte autour, au format :",
  '{"suggestions":[{"id":"<identique>","title":"<...>","body":"<...>"}]}',
  "Tu renvoies TOUTES les suggestions fournies, dans l'ordre du plus important au moins important si tu penses qu'un autre ordre aide mieux la personne.",
].join("\n");

function candidatesJson(suggestions: CoachSuggestion[]): string {
  return JSON.stringify(
    suggestions.map((s) => ({ id: s.id, kind: s.kind, title: s.title, body: s.body })),
  );
}

export function buildCoachPrompt(
  suggestions: CoachSuggestion[],
  context: CoachEnhanceContext,
): CoachPrompt {
  const user = [
    `Contexte : ${context.profileName || "l'utilisateur"} a saisi ${context.monthExpenseCount} dépenses ce mois ;`,
    `revenus ${eur(context.monthIncome)}, dépenses ${eur(context.monthSpent)} ;`,
    `${context.completedLessons} leçon(s) d'éducation financière terminée(s).`,
    "Suggestions d'origine (déjà calculées et validées) :",
    candidatesJson(suggestions),
    "Reformule-les. Réponds uniquement avec le JSON.",
  ].join("\n");
  return { system: SYSTEM, user };
}

/**
 * Extracts every euro amount ("1 234 €", "12,50 €") as a comparable multiset,
 * ignoring separators/thin spaces.
 */
function euroAmounts(text: string): string[] {
  return (text.replace(/[\s\u202f\u00a0]/g, "").match(/-?\d+(?:,\d+)?\u20ac/g) ?? []).sort();
}

function amountsPreserved(original: string, rewritten: string): boolean {
  const a = euroAmounts(original);
  const b = euroAmounts(rewritten);
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function cleanLine(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/\s+/g, " ").trim();
  return text && text.length <= maxLength ? text : null;
}

/**
 * Validates the model's JSON against the heuristic originals, id by id.
 * Returns the originals with rewritten title/body only where the response is
 * fully valid; the original order is kept unless every id came back (then the
 * model's order is trusted for priority display).
 */
export function applyCoachResponse(raw: unknown, originals: CoachSuggestion[]): CoachSuggestion[] {
  if (raw == null) return originals;
  let parsed: unknown = raw;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return originals;
    }
  }
  const list = (parsed as { suggestions?: unknown })?.suggestions;
  if (!Array.isArray(list) || list.length === 0) return originals;

  const byId = new Map(originals.map((s) => [s.id, s] as const));
  const seen = new Set<string>();
  const merged: CoachSuggestion[] = [];

  for (const item of list) {
    const entry = item as { id?: unknown; title?: unknown; body?: unknown };
    const id = typeof entry.id === "string" ? entry.id : null;
    if (!id || seen.has(id)) continue;
    const original = byId.get(id);
    if (!original) continue; // unknown id → ignored, never invented
    const title = cleanLine(entry.title, 60);
    const body = cleanLine(entry.body, 180);
    seen.add(id);
    merged.push({
      ...original,
      // Amounts must survive the rewrite verbatim, field by field.
      title: title && amountsPreserved(original.title, title) ? title : original.title,
      body: body && amountsPreserved(original.body, body) ? body : original.body,
    });
  }

  // Every original must be represented; otherwise trust the deterministic list.
  if (merged.length !== originals.length) return originals;
  return merged;
}
