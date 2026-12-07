// ---------------------------------------------------------------------------
// Coach chat — conversation prompt built on the same context facts as the
// suggestion engine. Pure TypeScript; inference runs through the voice
// engine's chat() (on-device, native only).
// ---------------------------------------------------------------------------

import type { AppData, Insight } from "@pennymoments/shared";
import { currentMonth, eur, monthOverview, monthName } from "@pennymoments/shared";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface CoachChatPrompt {
  system: string;
  history: ChatMessage[];
}

/**
 * Non-sensitive context for the conversation: aggregate figures only, plus
 * the week's summary. Never raw expense lists beyond top merchants (already
 * what the user sees in the app).
 */
export function buildCoachContext(data: AppData, insights: Insight[]): string {
  const { month, year } = currentMonth();
  const o = monthOverview(data, month, year);
  const top = Object.entries(o.spentByCat)
    .filter(([id]) => id !== "__total")
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id, v]) => {
      const c = o.categories.find((cat) => cat.id === id);
      return `${c?.name ?? "?"} ${eur(v)} (prévu ${eur(c?.planned_amount ?? 0)})`;
    })
    .join(" ; ");

  const lines = [
    `Nous sommes en ${monthName(month)} ${year}.`,
    `Revenus du mois : ${eur(o.totalRevenue)}. Dépenses : ${eur(o.totalSpent)}.`,
    o.budget
      ? `Budget total planifié : ${eur(o.categories.reduce((s, c) => s + c.planned_amount, 0))}.`
      : "Aucun budget créé pour ce mois.",
    top ? `Principaux postes dépensés : ${top}.` : null,
    insights[0] ? `Dernier bilan hebdomadaire : ${insights[0].summary}` : null,
    `Leçons d'éducation financière terminées : ${data.education_progress?.completed.length ?? 0}.`,
  ];
  return lines.filter(Boolean).join("\n");
}

export function buildChatSystem(data: AppData, insights: Insight[]): string {
  return [
    "Tu es PennyMoments, le coach budgétaire bienveillant d'une famille française.",
    "Contexte (chiffres réels de l'application) :",
    buildCoachContext(data, insights),
    "",
    "Ton : chaleureux, dédramatisant, tutoiement, français simple. Jamais culpabilisant.",
    "Règles absolues :",
    "- Tu ne donnes JAMAIS de conseil en investissement, placement ou crédit. Budget et habitudes uniquement.",
    "- Tu ne demandes jamais de connexion bancaire ni de données personnelles supplémentaires.",
    "- Tu restes concis : 2 à 5 phrases courtes maximum par réponse.",
    "- Quand c'est pertinent, tu suggères une action concrète DANS l'app : ajuster une catégorie, créer un budget avec un modèle, lire la leçon de la semaine, noter une dépense à la voix.",
    "- Si on te pose une question chiffrée, utilise UNIQUEMENT les chiffres du contexte ci-dessus. S'il manque une donnée, dis-le simplement.",
  ].join("\n");
}
