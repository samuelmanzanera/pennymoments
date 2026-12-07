/**
 * Budget templates — pre-defined plans proposed when the user creates a
 * budget, computed from their real monthly income and fully editable in the
 * wizard screen (apps/mobile/src/app/budget-wizard.tsx).
 *
 * A template is a list of categories with percentage shares of income.
 * Shares always sum to 100 so the wizard's "reste à répartir" starts at 0.
 */

export type CategoryRole = "essentiel" | "envie" | "avenir";

export interface TemplateCategoryDef {
  name: string;
  /** Share of the monthly income, in % (shares sum to 100 per template). */
  share: number;
  /** The 50/30/20 envelope the category belongs to. */
  role: CategoryRole;
  /** Hint shown in the wizard: this category is usually the same every month. */
  fixed?: boolean;
}

export interface BudgetTemplate {
  id: string;
  name: string;
  emoji: string;
  /** One line explaining who the template is for. */
  description: string;
  categories: TemplateCategoryDef[];
}

export const ROLE_LABELS: Record<CategoryRole, string> = {
  essentiel: "Essentiels",
  envie: "Envies",
  avenir: "Avenir",
};

export const BUDGET_TEMPLATES: BudgetTemplate[] = [
  {
    id: "equilibre",
    name: "Équilibre 50 / 30 / 20",
    emoji: "⚖️",
    description:
      "Le grand classique : la moitié des revenus pour l'essentiel, un tiers pour les envies, un cinquième pour l'avenir.",
    categories: [
      { name: "Logement", share: 20, role: "essentiel", fixed: true },
      { name: "Courses", share: 13, role: "essentiel" },
      { name: "Transport", share: 8, role: "essentiel", fixed: true },
      { name: "Énergie & télécom", share: 5, role: "essentiel", fixed: true },
      { name: "Santé", share: 4, role: "essentiel" },
      { name: "Loisirs", share: 12, role: "envie" },
      { name: "Restaurants", share: 8, role: "envie" },
      { name: "Shopping", share: 6, role: "envie" },
      { name: "Abonnements", share: 4, role: "envie", fixed: true },
      { name: "Épargne de précaution", share: 10, role: "avenir", fixed: true },
      { name: "Projets", share: 10, role: "avenir" },
    ],
  },
  {
    id: "famille",
    name: "Famille avec bébé",
    emoji: "👶",
    description:
      "Pensé pour un foyer avec un petit : les dépenses bébé et les imprévus ont leur propre enveloppe.",
    categories: [
      { name: "Logement", share: 26, role: "essentiel", fixed: true },
      { name: "Courses", share: 14, role: "essentiel" },
      { name: "Bébé", share: 10, role: "essentiel" },
      { name: "Transport", share: 10, role: "essentiel", fixed: true },
      { name: "Santé", share: 5, role: "essentiel" },
      { name: "Énergie & télécom", share: 5, role: "essentiel", fixed: true },
      { name: "Loisirs", share: 8, role: "envie" },
      { name: "Restaurants", share: 4, role: "envie" },
      { name: "Abonnements", share: 3, role: "envie", fixed: true },
      { name: "Épargne de précaution", share: 10, role: "avenir", fixed: true },
      { name: "Imprévus", share: 5, role: "avenir" },
    ],
  },
  {
    id: "serre",
    name: "Budget serré",
    emoji: "🌱",
    description:
      "Pour un revenu unique ou une période de prudence : l'essentiel d'abord, une épargne petite mais régulière.",
    categories: [
      { name: "Logement", share: 28, role: "essentiel", fixed: true },
      { name: "Courses", share: 18, role: "essentiel" },
      { name: "Transport", share: 10, role: "essentiel", fixed: true },
      { name: "Énergie & télécom", share: 6, role: "essentiel", fixed: true },
      { name: "Santé", share: 4, role: "essentiel" },
      { name: "Bébé", share: 8, role: "essentiel" },
      { name: "École & activités", share: 4, role: "essentiel" },
      { name: "Loisirs", share: 4, role: "envie" },
      { name: "Restaurants", share: 3, role: "envie" },
      { name: "Épargne de précaution", share: 10, role: "avenir", fixed: true },
      { name: "Imprévus", share: 5, role: "avenir" },
    ],
  },
];

export function getTemplate(id: string): BudgetTemplate | null {
  return BUDGET_TEMPLATES.find((t) => t.id === id) ?? null;
}

export interface TemplateCategory {
  name: string;
  amount: number;
  role: CategoryRole;
  fixed: boolean;
}

/** Rounds to the nearest 5 € so the amounts stay readable. */
function roundAmount(value: number): number {
  return Math.max(0, Math.round(value / 5) * 5);
}

/**
 * Instantiates a template for a given monthly income. Shares become amounts
 * (rounded to 5 €); the rounding difference is reported so the wizard can
 * show the exact "reste à répartir".
 */
export function buildTemplateCategories(
  template: BudgetTemplate,
  monthlyIncome: number,
): { categories: TemplateCategory[]; total: number } {
  let total = 0;
  const categories = template.categories.map((def) => {
    const amount = roundAmount((def.share / 100) * monthlyIncome);
    total += amount;
    return { name: def.name, amount, role: def.role, fixed: def.fixed ?? false };
  });
  return { categories, total };
}
