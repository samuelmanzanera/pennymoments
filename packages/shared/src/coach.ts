/**
 * Agentic coach — turns usage signals into gentle, prioritized suggestions.
 *
 * Design (docs/MODULES.md): the loop is observe → signal → suggest → (user
 * feedback) → adapt. Today the signal → suggestion step is fully deterministic
 * (pure functions, no randomness); the embedded local LLM will later rewrite
 * tone and wording on top of these candidates — never invent amounts.
 *
 * Feedback: every suggestion has a stable id; a dismissed suggestion is not
 * re-proposed for DISMISS_DAYS. The id is derived from kind + subject, so a
 * suggestion that becomes relevant again after the window is re-shown.
 */

import { AppData, BudgetCategory, currentMonth, eur, monthOverview } from "./index";

export type CoachSuggestionKind =
  | "overrun" // category over its monthly plan
  | "drift" // spend pace above plan for the month progress
  | "savings" // income left over, no savings line yet
  | "emergency" // no savings line at all
  | "fixed-share" // fixed expenses dominate
  | "balance" // spending above income
  | "lesson" // nudge toward the weekly lesson
  | "start"; // no budget for this month

export interface CoachSuggestion {
  /** Stable id: kind + subject, used for the dismiss feedback loop. */
  id: string;
  kind: CoachSuggestionKind;
  title: string;
  body: string;
  action?: { label: string; href: string };
  /** 1 = most urgent, 5 = nice to have. */
  priority: number;
}

/** A dismissed suggestion stays hidden for this long. */
export const DISMISS_DAYS = 14;

const LESSON_HREF = "/lessons";
const WIZARD_HREF = "/budget-wizard";

function categoryOverruns(
  data: AppData,
  categories: BudgetCategory[],
  spentByCat: Record<string, number>,
): { category: BudgetCategory; overrun: number; ratio: number }[] {
  const out: { category: BudgetCategory; overrun: number; ratio: number }[] = [];
  for (const c of categories) {
    const spent = spentByCat[c.id] ?? 0;
    if (c.planned_amount > 0 && spent > c.planned_amount) {
      out.push({ category: c, overrun: spent - c.planned_amount, ratio: spent / c.planned_amount });
    }
  }
  return out.sort((a, b) => b.overrun - a.overrun);
}

export function generateSuggestions(data: AppData, now: Date = new Date()): CoachSuggestion[] {
  const { month, year } = currentMonth(now);
  const overview = monthOverview(data, month, year);

  // No budget at all — the clearest signal.
  if (!overview.budget) {
    return [
      {
        id: "start",
        kind: "start",
        title: "Créer votre premier budget",
        body: "Un modèle pré-rempli à partir de vos revenus, ajustable en quelques taps. La base de tout le reste.",
        action: { label: "Choisir un modèle", href: WIZARD_HREF },
        priority: 1,
      },
    ];
  }

  const suggestions: CoachSuggestion[] = [];
  const budgetId = overview.budget.id;
  const savingsCategory = data.categories.find(
    (c) =>
      c.budget_id === budgetId &&
      /épargne|e'pargne|epargne/i.test(c.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "")),
  );

  // --- Balance: spending above income --------------------------------------
  if (overview.totalRevenue > 0 && overview.totalSpent > overview.totalRevenue) {
    suggestions.push({
      id: "balance",
      kind: "balance",
      title: "Ce mois déborde de " + eur(overview.totalSpent - overview.totalRevenue),
      body: "Pas de panique : regardez les enveloppes « envies » pour rattraper, et les fixes à renégocier plus tard. Les variables s'ajustent vite.",
      action: { label: "Revoir le budget", href: "/(tabs)/budget" },
      priority: 1,
    });
  }

  // --- Category overruns (same spirit as the weekly insight) ---------------
  const overruns = categoryOverruns(data, overview.categories, overview.spentByCat);
  for (const o of overruns.slice(0, 2)) {
    suggestions.push({
      id: `overrun-${o.category.name}`,
      kind: "overrun",
      title: `« ${o.category.name} » dépasse son plan`,
      body: `Vous êtes à ${eur(o.overrun)} au-dessus du montant prévu. Ajustez le plan si la réalité a changé, ou donnez-vous un petit rattrapage sur le reste du mois.`,
      action: { label: "Ajuster", href: "/(tabs)/budget" },
      priority: 2,
    });
  }

  // --- Pace drift: spending faster than the month progresses ---------------
  const dayOfMonth = now.getDate();
  const daysTotal = new Date(year, month, 0).getDate();
  const monthProgress = Math.max(dayOfMonth / daysTotal, 0.02);
  const drift = overview.categories
    .map((c) => {
      const spent = overview.spentByCat[c.id] ?? 0;
      if (c.planned_amount <= 0 || spent <= 0) return null;
      const pace = spent / (c.planned_amount * monthProgress);
      return pace > 1.3 && spent < c.planned_amount ? { c, pace, spent } : null;
    })
    .filter((x): x is { c: BudgetCategory; pace: number; spent: number } => x !== null)
    .sort((a, b) => b.pace - a.pace);
  if (drift[0]) {
    suggestions.push({
      id: `drift-${drift[0].c.name}`,
      kind: "drift",
      title: `Rythme élevé sur « ${drift[0].c.name} »`,
      body: `À ce rythme, la ligne finira autour de ${eur(Math.round(drift[0].spent / monthProgress))} pour le mois. Rien d'urgent — juste un point à garder en tête.`,
      action: { label: "Voir la ligne", href: "/(tabs)/budget" },
      priority: 3,
    });
  }

  // --- Savings / emergency fund -------------------------------------------
  if (savingsCategory && overview.totalRevenue - overview.totalSpent > 20) {
    const left = overview.totalRevenue - overview.totalSpent;
    const tip = Math.min(left, Math.max(20, Math.round((overview.totalRevenue * 0.1) / 5) * 5));
    suggestions.push({
      id: "savings",
      kind: "savings",
      title: `${eur(left)} n'ont pas trouvé preneur`,
      body: `Réservez ${eur(tip)} sur « ${savingsCategory.name} » : votre fonds d'urgence avance sans effort. Payer soi d'abord, en douceur.`,
      action: { label: "Voir l'épargne", href: "/(tabs)/budget" },
      priority: 2,
    });
  } else if (!savingsCategory && overview.totalRevenue > 0) {
    const tip = Math.max(25, Math.round((overview.totalRevenue * 0.1) / 5) * 5);
    suggestions.push({
      id: "emergency",
      kind: "emergency",
      title: "Votre fonds d'urgence n'a pas encore de place",
      body: `Ajoutez une ligne « Épargne de précaution » — ${eur(tip)} par mois (10 % des revenus) atteint 3 mois d'essentiel en environ 2 à 3 ans. Commencez petit, l'habitude compte plus que le montant.`,
      action: { label: "Ajouter la ligne", href: "/(tabs)/budget" },
      priority: 2,
    });
  }

  // --- Fixed share ---------------------------------------------------------
  if (overview.totalSpent > 300) {
    const fixed = overview.expenses.filter((e) => e.is_fixed).reduce((s, e) => s + e.amount, 0);
    const share = fixed / overview.totalSpent;
    if (share > 0.6) {
      suggestions.push({
        id: "fixed-share",
        kind: "fixed-share",
        title: "Vos dépenses fixes prennent beaucoup de place",
        body: `${Math.round(share * 100)} % de ce mois est en dépenses fixes. Pas dramatique — mais les opportunités d'ajustement sont du côté des renégociations annuelles (énergie, télécom, assurances).`,
        priority: 4,
      });
    }
  }

  // --- Weekly lesson nudge -------------------------------------------------
  suggestions.push({
    id: "lesson",
    kind: "lesson",
    title: "Leçon de la semaine disponible",
    body: "4 à 5 minutes pour un réflexe de plus. Aujourd'hui : un point de repère simple à appliquer dès ce soir.",
    action: { label: "Lire la leçon", href: LESSON_HREF },
    priority: 5,
  });

  return suggestions.sort((a, b) => a.priority - b.priority).slice(0, 4);
}

/** True when the suggestion was dismissed less than DISMISS_DAYS ago. */
export function isDismissed(
  feedback: AppData["coach_feedback"],
  id: string,
  now: Date = new Date(),
): boolean {
  const iso = feedback?.dismissed[id];
  if (!iso) return false;
  const dismissedAt = new Date(iso).getTime();
  if (Number.isNaN(dismissedAt)) return false;
  return (now.getTime() - dismissedAt) / (24 * 60 * 60 * 1000) < DISMISS_DAYS;
}

/**
 * Placeholder hook for the agentic layer: the local LLM (llama.rn, already
 * embedded for voice expenses) will rewrite the *tone* of these candidates —
 * never their numbers — based on recent usage. Heuristic output is the
 * always-valid fallback.
 */
export async function enhanceWithLLM(
  suggestions: CoachSuggestion[],
  _data: AppData,
): Promise<CoachSuggestion[]> {
  // Phase 2: load the shared local model, build a structured prompt with the
  // signals, ask for tone polish, validate strictly (amounts must match).
  return suggestions;
}
